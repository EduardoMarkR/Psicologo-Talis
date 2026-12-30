-- =====================================================================
-- Consultório Talis — banco de dados (Supabase / PostgreSQL)
-- Cole este arquivo inteiro no "SQL Editor" do Supabase e clique em Run.
-- Pode rodar de novo sem perder dados (usa "if not exists" / "or replace").
-- Fuso horário do consultório: America/Sao_Paulo.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------

-- Dados do profissional e regras do consultório (uma linha só)
create table if not exists public.profissional (
  id int primary key default 1 check (id = 1),
  nome text not null default 'Talis',
  crp text default '',
  cpf text default '',
  telefone text default '',
  email text default '',
  cidade text default '',
  endereco text default '',
  duracao_min int not null default 50 check (duracao_min between 15 and 180),
  intervalo_min int not null default 10 check (intervalo_min between 0 and 120),
  antecedencia_horas int not null default 24 check (antecedencia_horas >= 0),
  atualizado_em timestamptz not null default now()
);
insert into public.profissional (id) values (1) on conflict (id) do nothing;
-- Não existe valor fixo de sessão: cada paciente tem o seu (pacientes.valor_sessao)
alter table public.profissional drop column if exists valor_padrao;
-- Seção "Sobre" da página inicial (o Talis edita em Configurações)
alter table public.profissional add column if not exists foto_url text;
alter table public.profissional add column if not exists foto_descricao text default '';
alter table public.profissional add column if not exists sobre text default '';
alter table public.profissional add column if not exists metodologia text default '';

-- Fotos públicas do site (só o servidor envia, com a chave de serviço)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site', 'site', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Perfil de cada login (admin = Talis, paciente = pacientes)
create table if not exists public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  papel text not null default 'paciente' check (papel in ('admin', 'paciente')),
  trocar_senha boolean not null default false,
  criado_em timestamptz not null default now()
);

-- Pacientes (o "CRM")
create table if not exists public.pacientes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users (id) on delete set null,
  nome text not null,
  nome_social text default '',
  pronomes text default '',
  email text default '',
  telefone text default '',
  cpf text default '',
  data_nascimento date,
  contato_emergencia text default '',
  valor_sessao numeric(10,2),             -- valor deste paciente (0 = gratuito); o sistema exige preencher
  ativo boolean not null default true,
  -- Acessibilidade
  precisa_legenda boolean not null default false,
  prefere_chat boolean not null default false,
  usa_libras boolean not null default false,
  baixa_visao boolean not null default false,
  ler_mensagens_em_voz boolean not null default false,
  outras_necessidades text default '',
  criado_em timestamptz not null default now()
);

-- Anotações clínicas: só o profissional vê (sigilo — CFP)
create table if not exists public.anotacoes (
  id uuid primary key default gen_random_uuid(),
  paciente_id uuid not null references public.pacientes (id) on delete cascade,
  texto text not null,
  criado_em timestamptz not null default now()
);

-- Horários de atendimento da semana (0 = domingo ... 6 = sábado)
create table if not exists public.disponibilidade (
  id uuid primary key default gen_random_uuid(),
  dia_semana int not null check (dia_semana between 0 and 6),
  hora_inicio time not null,
  hora_fim time not null,
  check (hora_fim > hora_inicio)
);

-- Folgas, férias e feriados
create table if not exists public.bloqueios (
  id uuid primary key default gen_random_uuid(),
  inicio timestamptz not null,
  fim timestamptz not null,
  motivo text default '',
  check (fim > inicio)
);

-- Consultas
create table if not exists public.consultas (
  id uuid primary key default gen_random_uuid(),
  paciente_id uuid not null references public.pacientes (id) on delete restrict,
  inicio timestamptz not null,
  fim timestamptz not null,
  status text not null default 'agendada' check (status in (
    'agendada', 'realizada', 'falta', 'falta_justificada',
    'cancelada_paciente', 'cancelada_profissional')),
  valor numeric(10,2) not null default 0,
  pagamento_status text not null default 'pendente' check (pagamento_status in (
    'pendente', 'pago', 'isento', 'nao_cobrado')),
  forma_pagamento text default '',
  pago_em timestamptz,
  recibo_numero int unique,
  paciente_entrou_em timestamptz,
  profissional_entrou_em timestamptz,
  cancelada_em timestamptz,
  motivo_cancelamento text default '',
  vezes_reagendada int not null default 0,
  observacao text default '',
  criado_em timestamptz not null default now(),
  check (fim > inicio)
);
create index if not exists consultas_inicio_idx on public.consultas (inicio);
create index if not exists consultas_paciente_idx on public.consultas (paciente_id);

-- Duas consultas ativas nunca ocupam o mesmo horário
do $$ begin
  alter table public.consultas add constraint consultas_sem_conflito
    exclude using gist (tstzrange(inicio, fim) with &&)
    where (status in ('agendada', 'realizada', 'falta'));
exception when duplicate_object or duplicate_table then null; end $$;

-- Histórico de tudo que acontece com cada consulta (útil em caso de contestação de cobrança)
create table if not exists public.eventos_consulta (
  id bigserial primary key,
  consulta_id uuid not null references public.consultas (id) on delete cascade,
  tipo text not null,
  detalhes text default '',
  autor uuid,
  em timestamptz not null default now()
);

create sequence if not exists public.recibo_seq start 1;

-- Google Agenda: id do evento criado na agenda do profissional
alter table public.consultas add column if not exists google_event_id text;

-- Conexão com o Google Agenda (token guardado só no servidor: sem nenhuma policy,
-- ninguém lê esta tabela pelo navegador, só a chave secreta do servidor)
create table if not exists public.integracao_google (
  id int primary key default 1 check (id = 1),
  refresh_token text not null,
  email text default '',
  calendario_id text not null default 'primary',
  conectado_em timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Funções auxiliares
-- ---------------------------------------------------------------------

create or replace function public.eh_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfis where id = auth.uid() and papel = 'admin');
$$;

create or replace function public.meu_paciente_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from pacientes where user_id = auth.uid() limit 1;
$$;

create or replace function public.registrar_evento(p_consulta uuid, p_tipo text, p_detalhes text default '')
returns void language sql security definer set search_path = public as $$
  insert into eventos_consulta (consulta_id, tipo, detalhes, autor) values (p_consulta, p_tipo, p_detalhes, auth.uid());
$$;

-- Novo login: o primeiro usuário vira admin; os demais, pacientes
create or replace function public.ao_criar_usuario()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into perfis (id, papel)
  values (new.id, case when exists (select 1 from perfis where papel = 'admin') then 'paciente' else 'admin' end)
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario after insert on auth.users
  for each row execute function public.ao_criar_usuario();

-- Numeração automática de recibo quando a consulta é marcada como paga
create or replace function public.ao_mudar_pagamento()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.pagamento_status = 'pago' and (old.pagamento_status is distinct from 'pago') then
    new.pago_em := coalesce(new.pago_em, now());
    if new.recibo_numero is null then
      new.recibo_numero := nextval('recibo_seq');
    end if;
  elsif new.pagamento_status <> 'pago' then
    new.pago_em := null;  -- o número do recibo é mantido para não reaproveitar numeração
  end if;
  return new;
end $$;

drop trigger if exists ao_mudar_pagamento on public.consultas;
create trigger ao_mudar_pagamento before update of pagamento_status on public.consultas
  for each row execute function public.ao_mudar_pagamento();

-- ---------------------------------------------------------------------
-- Regra das faltas: consulta que terminou e ficou "agendada"
--   * paciente entrou na sala  -> realizada
--   * paciente NÃO entrou      -> falta (não justificada, cobrada)
-- Roda sozinha a cada 10 minutos (pg_cron) e também quando as telas abrem.
-- ---------------------------------------------------------------------
create or replace function public.finalizar_consultas()
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  with alteradas as (
    update consultas
       set status = case when paciente_entrou_em is not null then 'realizada' else 'falta' end,
           pagamento_status = case
             when pagamento_status in ('pago', 'isento') then pagamento_status
             when valor = 0 then 'isento'
             else 'pendente' end
     where status = 'agendada' and fim < now()
    returning id, status
  )
  insert into eventos_consulta (consulta_id, tipo, detalhes)
  select id, status, case when status = 'falta'
    then 'Falta não justificada: paciente não entrou na sessão.'
    else 'Sessão realizada.' end
  from alteradas;
  get diagnostics n = row_count;
  return n;
end $$;

-- ---------------------------------------------------------------------
-- Horários livres para o paciente reagendar (não mostra dados de outros pacientes)
-- ---------------------------------------------------------------------
create or replace function public.horarios_livres(p_de date, p_ate date)
returns table (inicio timestamptz, fim timestamptz)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
declare
  cfg profissional;
begin
  if auth.uid() is null then raise exception 'Faça login.'; end if;
  select * into cfg from profissional where id = 1;
  if p_ate - p_de > 62 then p_ate := p_de + 62; end if;

  return query
  with dias as (
    select d::date as dia from generate_series(p_de, p_ate, interval '1 day') d
  ),
  slots as (
    select (s.ts at time zone 'America/Sao_Paulo') as ini
      from dias
      join disponibilidade disp on disp.dia_semana = extract(dow from dia)::int
      cross join lateral generate_series(
        dia + disp.hora_inicio,
        dia + disp.hora_fim - make_interval(mins => cfg.duracao_min),
        make_interval(mins => cfg.duracao_min + cfg.intervalo_min)) as s(ts)
  )
  select s.ini, s.ini + make_interval(mins => cfg.duracao_min)
    from slots s
   where s.ini >= now() + make_interval(hours => cfg.antecedencia_horas)
     and not exists (
       select 1 from consultas c
        where c.status in ('agendada', 'realizada', 'falta')
          and tstzrange(c.inicio, c.fim) && tstzrange(s.ini, s.ini + make_interval(mins => cfg.duracao_min)))
     and not exists (
       select 1 from bloqueios b
        where tstzrange(b.inicio, b.fim) && tstzrange(s.ini, s.ini + make_interval(mins => cfg.duracao_min)))
   order by 1;
end $$;

-- ---------------------------------------------------------------------
-- Ações do paciente (a regra das 24h é garantida AQUI, no banco)
-- ---------------------------------------------------------------------
create or replace function public.paciente_cancelar(p_consulta uuid, p_motivo text default '')
returns void language plpgsql security definer set search_path = public as $$
declare c consultas; cfg profissional;
begin
  select * into cfg from profissional where id = 1;
  select * into c from consultas where id = p_consulta for update;
  if c.id is null or c.paciente_id is distinct from meu_paciente_id() then
    raise exception 'Consulta não encontrada.';
  end if;
  if c.status <> 'agendada' then
    raise exception 'Esta consulta não pode mais ser desmarcada.';
  end if;
  if c.inicio - now() < make_interval(hours => cfg.antecedencia_horas) then
    raise exception 'Não é possível desmarcar com menos de % horas de antecedência. Se você não entrar, a sessão conta como falta e será cobrada.', cfg.antecedencia_horas;
  end if;

  update consultas
     set status = 'cancelada_paciente', pagamento_status = 'nao_cobrado',
         cancelada_em = now(), motivo_cancelamento = coalesce(p_motivo, '')
   where id = p_consulta;
  perform registrar_evento(p_consulta, 'cancelada_paciente', coalesce(p_motivo, ''));
end $$;

create or replace function public.paciente_reagendar(p_consulta uuid, p_novo_inicio timestamptz)
returns void language plpgsql security definer set search_path = public as $$
declare c consultas; cfg profissional; antigo timestamptz;
begin
  select * into cfg from profissional where id = 1;
  select * into c from consultas where id = p_consulta for update;
  if c.id is null or c.paciente_id is distinct from meu_paciente_id() then
    raise exception 'Consulta não encontrada.';
  end if;
  if c.status <> 'agendada' then
    raise exception 'Esta consulta não pode mais ser reagendada.';
  end if;
  if c.inicio - now() < make_interval(hours => cfg.antecedencia_horas) then
    raise exception 'Não é possível reagendar com menos de % horas de antecedência.', cfg.antecedencia_horas;
  end if;
  if not exists (
    select 1 from horarios_livres((p_novo_inicio at time zone 'America/Sao_Paulo')::date,
                                  (p_novo_inicio at time zone 'America/Sao_Paulo')::date) h
     where h.inicio = p_novo_inicio) then
    raise exception 'Este horário não está mais disponível. Escolha outro.';
  end if;

  antigo := c.inicio;
  update consultas
     set inicio = p_novo_inicio,
         fim = p_novo_inicio + make_interval(mins => cfg.duracao_min),
         vezes_reagendada = vezes_reagendada + 1
   where id = p_consulta;
  perform registrar_evento(p_consulta, 'reagendada_paciente',
    'De ' || to_char(antigo at time zone 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI') ||
    ' para ' || to_char(p_novo_inicio at time zone 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI'));
end $$;

-- Paciente atualiza as próprias preferências de acessibilidade e contato
create or replace function public.paciente_atualizar_preferencias(
  p_telefone text, p_pronomes text, p_nome_social text,
  p_precisa_legenda boolean, p_prefere_chat boolean, p_usa_libras boolean,
  p_baixa_visao boolean, p_ler_mensagens_em_voz boolean, p_outras text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update pacientes set
    telefone = coalesce(p_telefone, telefone),
    pronomes = coalesce(p_pronomes, pronomes),
    nome_social = coalesce(p_nome_social, nome_social),
    precisa_legenda = p_precisa_legenda,
    prefere_chat = p_prefere_chat,
    usa_libras = p_usa_libras,
    baixa_visao = p_baixa_visao,
    ler_mensagens_em_voz = p_ler_mensagens_em_voz,
    outras_necessidades = coalesce(p_outras, '')
  where id = meu_paciente_id();
  if not found then raise exception 'Paciente não encontrado.'; end if;
end $$;

-- Quem entrou na sala (é isso que define presença x falta)
create or replace function public.registrar_entrada(p_consulta uuid)
returns void language plpgsql security definer set search_path = public as $$
declare c consultas;
begin
  select * into c from consultas where id = p_consulta;
  if c.id is null then raise exception 'Consulta não encontrada.'; end if;
  if c.status <> 'agendada' then raise exception 'Esta sessão não está mais disponível.'; end if;
  if now() < c.inicio - interval '15 minutes' or now() > c.fim then
    raise exception 'A sala abre 15 minutos antes do horário e fecha no fim da sessão.';
  end if;

  if eh_admin() then
    update consultas set profissional_entrou_em = coalesce(profissional_entrou_em, now()) where id = p_consulta;
  elsif c.paciente_id = meu_paciente_id() then
    if c.paciente_entrou_em is null then
      update consultas set paciente_entrou_em = now() where id = p_consulta;
      perform registrar_evento(p_consulta, 'paciente_entrou');
    end if;
  else
    raise exception 'Você não tem acesso a esta sala.';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- Segurança (Row Level Security): cada paciente só vê o que é dele
-- ---------------------------------------------------------------------
alter table public.profissional     enable row level security;
alter table public.perfis           enable row level security;
alter table public.pacientes        enable row level security;
alter table public.anotacoes        enable row level security;
alter table public.disponibilidade  enable row level security;
alter table public.bloqueios        enable row level security;
alter table public.consultas        enable row level security;
alter table public.eventos_consulta enable row level security;
alter table public.integracao_google enable row level security;  -- sem policies de propósito

drop policy if exists profissional_ler on public.profissional;
create policy profissional_ler on public.profissional for select to authenticated using (true);
drop policy if exists profissional_admin on public.profissional;
create policy profissional_admin on public.profissional for update to authenticated using (eh_admin()) with check (eh_admin());

-- Página inicial (pública): só os campos de apresentação, nunca CPF, telefone etc.
create or replace function public.pagina_inicial()
returns table (nome text, crp text, foto_url text, foto_descricao text, sobre text, metodologia text)
language sql stable security definer set search_path = public as $$
  select nome, crp, foto_url, foto_descricao, sobre, metodologia from profissional where id = 1;
$$;
revoke all on function public.pagina_inicial() from public;
grant execute on function public.pagina_inicial() to anon, authenticated;

drop policy if exists perfis_ler on public.perfis;
create policy perfis_ler on public.perfis for select to authenticated using (id = auth.uid() or eh_admin());
drop policy if exists perfis_admin on public.perfis;
create policy perfis_admin on public.perfis for update to authenticated using (eh_admin()) with check (eh_admin());

drop policy if exists pacientes_admin on public.pacientes;
create policy pacientes_admin on public.pacientes for all to authenticated using (eh_admin()) with check (eh_admin());
drop policy if exists pacientes_proprio on public.pacientes;
create policy pacientes_proprio on public.pacientes for select to authenticated using (user_id = auth.uid());

drop policy if exists anotacoes_admin on public.anotacoes;
create policy anotacoes_admin on public.anotacoes for all to authenticated using (eh_admin()) with check (eh_admin());

drop policy if exists disponibilidade_admin on public.disponibilidade;
create policy disponibilidade_admin on public.disponibilidade for all to authenticated using (eh_admin()) with check (eh_admin());

drop policy if exists bloqueios_admin on public.bloqueios;
create policy bloqueios_admin on public.bloqueios for all to authenticated using (eh_admin()) with check (eh_admin());

drop policy if exists consultas_admin on public.consultas;
create policy consultas_admin on public.consultas for all to authenticated using (eh_admin()) with check (eh_admin());
drop policy if exists consultas_proprias on public.consultas;
create policy consultas_proprias on public.consultas for select to authenticated using (paciente_id = meu_paciente_id());

drop policy if exists eventos_admin on public.eventos_consulta;
create policy eventos_admin on public.eventos_consulta for all to authenticated using (eh_admin()) with check (eh_admin());

-- Funções que o navegador pode chamar
revoke all on function public.finalizar_consultas() from public, anon;
revoke all on function public.horarios_livres(date, date) from public, anon;
revoke all on function public.paciente_cancelar(uuid, text) from public, anon;
revoke all on function public.paciente_reagendar(uuid, timestamptz) from public, anon;
revoke all on function public.paciente_atualizar_preferencias(text, text, text, boolean, boolean, boolean, boolean, boolean, text) from public, anon;
revoke all on function public.registrar_entrada(uuid) from public, anon;
revoke all on function public.registrar_evento(uuid, text, text) from public, anon, authenticated;
grant execute on function public.finalizar_consultas() to authenticated;
grant execute on function public.horarios_livres(date, date) to authenticated;
grant execute on function public.paciente_cancelar(uuid, text) to authenticated;
grant execute on function public.paciente_reagendar(uuid, timestamptz) to authenticated;
grant execute on function public.paciente_atualizar_preferencias(text, text, text, boolean, boolean, boolean, boolean, boolean, text) to authenticated;
grant execute on function public.registrar_entrada(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- Sala de vídeo: canal privado do Realtime "sala:<id da consulta>"
-- Só o profissional e o paciente daquela consulta conseguem entrar.
-- (O Realtime só repassa os sinais de conexão; nada é gravado.)
-- ---------------------------------------------------------------------
drop policy if exists sala_ler on realtime.messages;
create policy sala_ler on realtime.messages for select to authenticated using (
  realtime.topic() like 'sala:%' and exists (
    select 1 from public.consultas c
     where c.id::text = substr(realtime.topic(), 6)
       and (public.eh_admin() or c.paciente_id = public.meu_paciente_id())));

drop policy if exists sala_enviar on realtime.messages;
create policy sala_enviar on realtime.messages for insert to authenticated with check (
  realtime.topic() like 'sala:%' and exists (
    select 1 from public.consultas c
     where c.id::text = substr(realtime.topic(), 6)
       and (public.eh_admin() or c.paciente_id = public.meu_paciente_id())));

-- ---------------------------------------------------------------------
-- Agendamento automático das faltas (a cada 10 minutos)
-- Se der erro aqui, ative a extensão "pg_cron" em Database > Extensions e rode de novo.
-- ---------------------------------------------------------------------
create extension if not exists pg_cron;
select cron.unschedule('finalizar-consultas')
  where exists (select 1 from cron.job where jobname = 'finalizar-consultas');
select cron.schedule('finalizar-consultas', '*/10 * * * *', 'select public.finalizar_consultas()');
