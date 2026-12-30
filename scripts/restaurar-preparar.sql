-- Prepara um banco NOVO (já com supabase/schema.sql aplicado) para receber uma cópia de dados.
-- Use junto com a cópia, numa transação só:
--   psql "CONEXAO" -1 -v ON_ERROR_STOP=1 -f scripts/restaurar-preparar.sql -f dados.sql
--
-- ATENÇÃO: apaga os dados atuais do consultório nesse banco antes de colocar os da cópia.

truncate table
  public.eventos_consulta,
  public.consultas,
  public.anotacoes,
  public.pacientes,
  public.perfis,
  public.disponibilidade,
  public.bloqueios,
  public.integracao_google,
  public.profissional
  restart identity cascade;

delete from auth.identities;
delete from auth.users;

-- Desliga gatilhos enquanto os dados entram (senão, por exemplo, cada login restaurado
-- criaria um perfil novo e o primeiro viraria administrador de novo).
set session_replication_role = replica;
