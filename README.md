# Consultório Talis — sistema de atendimento online acessível

Sistema do psicólogo **Talis** (atendimento social), com:

- **Área admin (CRM):** painel, agenda semanal, pacientes, anotações sigilosas, financeiro, recibos e configurações.
- **Área do paciente:** consultas, desmarcar/reagendar (com a regra das 24h), recibos em PDF e preferências de acessibilidade.
- **Sala de vídeo própria:** chamada direto entre os navegadores, com **legenda ao vivo**, chat por texto, leitura em voz alta e aviso visual de quem está falando.
- **Google Agenda:** as consultas aparecem na agenda do Talis, e os compromissos dele bloqueiam horários para os pacientes.
- **Acessibilidade em todo o site:** VLibras (Libras), alto contraste, tamanho do texto, espaçamento, leitura da página em voz alta, navegação por teclado, leitor de tela e fonte Atkinson Hyperlegible (feita para baixa visão).

Custo: **R$ 0/mês** nos planos gratuitos da Netlify e do Supabase, que permitem uso comercial. O vídeo não passa por servidor pago.

---

## Regras do consultório (já programadas)

| Situação | O que acontece |
|---|---|
| Paciente desmarca com **24h ou mais** de antecedência | Consulta desmarcada, **sem cobrança** |
| Paciente tenta desmarcar/reagendar com **menos de 24h** | **Bloqueado** (a regra fica no banco de dados, não dá para burlar) |
| Paciente **não entra** na sala até o fim do horário | Vira **falta não justificada** e fica **a pagar** |
| Paciente entrou na sala | Vira **realizada** e fica **a pagar** |
| Valor da sessão = R$ 0 | Fica como “sem cobrança” |
| Talis registra o pagamento | O recibo numerado aparece para o paciente |

O Talis pode corrigir qualquer situação manualmente (falta justificada, dispensar cobrança, mudar data a qualquer momento).

---

## Passo a passo para colocar no ar

### 1. Supabase (banco de dados e login): grátis
1. Crie uma conta em https://supabase.com e um projeto novo (região **South America (São Paulo)**).
2. Vá em **Database → Extensions** e ative **pg_cron**.
3. Abra o **SQL Editor**, cole todo o arquivo [`supabase/schema.sql`](supabase/schema.sql) e clique em **Run**.
4. Em **Authentication → Sign In / Providers**, **desligue “Allow new users to sign up”**. Só o Talis cria logins de pacientes.
5. Em **Authentication → Users → Add user → Create new user**, crie o login do Talis (e-mail e senha, marque *Auto Confirm User*).
   **O primeiro usuário criado vira o administrador automaticamente.**
6. Em **Project Settings → API**, copie a *Project URL*, a chave *anon/publishable* e a chave *service_role/secret*.

### 2. Netlify (hospedagem): grátis
Usamos a Netlify porque o plano grátis dela permite uso comercial. O plano grátis da Vercel é só para uso pessoal.
1. Em https://app.netlify.com, clique em **Add new project → Import an existing project → GitHub** e escolha o repositório `Psicologo-Talis`.
   As configurações de build já vêm do arquivo [`netlify.toml`](netlify.toml). Não precisa mudar nada.
2. Antes de publicar, em **Environment variables**, cadastre as variáveis do arquivo [`.env.example`](.env.example).
3. Clique em **Deploy**. Depois, coloque o endereço final (ex.: `https://psicologo-talis.netlify.app`) em `NEXT_PUBLIC_SITE_URL` e publique de novo em **Deploys → Trigger deploy**.
4. Cada push no GitHub publica o site de novo automaticamente.

### 3. Google Agenda (opcional): grátis
1. Em https://console.cloud.google.com crie um projeto e ative a **Google Calendar API**.
2. Em **APIs e serviços → Tela de consentimento OAuth**: tipo *Externo*, preencha o nome do app e o e-mail.
   Depois clique em **Publicar app** (status “Em produção”). Se ficar em “Teste”, a conexão expira a cada 7 dias.
   O Google vai mostrar o aviso “app não verificado” no momento de conectar. Isso é normal: clique em *Avançado → Acessar*. Só o Talis passa por essa tela.
3. Em **Credenciais → Criar credenciais → ID do cliente OAuth** (*Aplicativo da Web*), em *URIs de redirecionamento autorizados*, adicione:
   `https://SEU-SITE.netlify.app/api/google/retorno` (e `http://localhost:3000/api/google/retorno` para testes).
4. Copie o *ID do cliente* e a *Chave secreta* para `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` na Netlify e publique de novo.
5. No site, entre como Talis → **Configurações → Conectar Google Agenda**.

### 4. Primeiro uso (Talis)
1. **Configurações:** preencha CRP, CPF, cidade e os **horários de atendimento**.
2. **Pacientes → Novo paciente:** cadastre nome social, pronomes, acessibilidade e o **valor da sessão daquele paciente**. Não existe valor fixo: cada caso tem o seu, e 0 é atendimento gratuito.
3. Na ficha do paciente, clique em **Criar acesso do paciente**. O sistema gera uma senha provisória e já monta a mensagem para mandar pelo WhatsApp.
4. **Agenda → Agendar consulta** (dá para repetir toda semana).

---

## Como funciona a sala de vídeo
- A sala abre **15 minutos antes** e fecha no fim do horário.
- O vídeo vai **direto entre os dois navegadores** (WebRTC). O Supabase só ajuda os dois a se encontrarem. **Nada é gravado.**
- **Legenda ao vivo:** o navegador de quem fala transforma a voz em texto e envia para a outra pessoa. Se o paciente marcou “precisa de legenda”, a legenda da fala do Talis **liga sozinha**.
  Funciona no **Chrome e no Edge** (computador e Android) e no Safari mais recente. O reconhecimento de voz do Chrome usa o serviço do Google. O texto não fica salvo em lugar nenhum.
- **Chat por texto**, que pode ler as mensagens em voz alta (útil para quem não fala ou tem dificuldade de leitura).
- **Aviso visual “está falando”**, para pessoas surdas saberem quando a outra pessoa fala.
- Dá para entrar **sem câmera e microfone** e conversar só pelo chat.
- Se algum paciente não conseguir conectar (algumas redes de empresa ou 4G), cadastre um servidor TURN gratuito em `NEXT_PUBLIC_ICE_SERVERS` (veja o `.env.example`).

## Prévia no computador (Supabase no Docker, com dados de exemplo)
Precisa do Docker Desktop ligado. Os logins de teste estão no topo de [`scripts/seed-local.mjs`](scripts/seed-local.mjs).
```powershell
npx supabase start
Get-Content supabase\schema.sql -Raw | docker exec -i supabase_db_consultorio-psicologia psql -U postgres -d postgres -q
npm run dados-exemplo
$env:NODE_OPTIONS="--experimental-websocket"; npm run dev
```
Abra http://localhost:3000. O `.env.local` aponta para o Supabase local (endereço e chaves aparecem em `npx supabase status`).
`npm run dados-exemplo` recria os dados e uma consulta "acontecendo agora" para testar a sala.
Para testar a chamada de vídeo, abra o Chrome normal (Talis) e uma janela anônima (paciente).
O `NODE_OPTIONS` só é necessário com Node 20; no Node 22 ou mais novo (o da Netlify) não precisa.

**Quando o Talis criar a conta no Supabase:** rode o `supabase/schema.sql` no projeto dele (passo 1 acima) e troque as três chaves do `.env.local`. Os dados de exemplo **não** vão para a conta dele.

## Backup (cópia semanal grátis)
O plano grátis do Supabase não faz cópia de segurança. Toda segunda às 03:00, o GitHub copia os dados do consultório (pacientes, consultas, recibos, anotações e logins) num arquivo `.7z` **protegido por senha** (AES-256). A cópia fica guardada por 90 dias.

**Configurar (uma vez):**
1. No Supabase: **Connect** → **Session pooler** → copie a conexão (`postgresql://postgres.xxxx:[SENHA]@...pooler.supabase.com:5432/postgres`) e troque `[SENHA]` pela senha do banco. Use o *Session pooler*: a conexão "Direct" não funciona no GitHub.
2. Crie uma senha forte para os arquivos de backup e guarde num lugar seguro (com o Talis). **Sem ela, não dá para abrir as cópias.**
3. No GitHub: **Settings → Secrets and variables → Actions → New repository secret**. Crie `BANCO_URL` com a conexão do passo 1 e `BACKUP_SENHA` com a senha do passo 2.
4. Em **Actions → Backup semanal → Run workflow**, faça a primeira cópia e confira se ela termina em verde.

**Baixar uma cópia:** em **Actions → Backup semanal**, abra uma execução e baixe o arquivo em **Artifacts**. Abra com o [7-Zip](https://www.7-zip.org) (grátis) usando a senha.

**Restaurar** (por exemplo, num projeto Supabase novo):
1. Rode o `supabase/schema.sql` no projeto novo. **Não crie nenhum login antes.**
2. Extraia o `dados.sql` do `.7z` e rode, com a conexão do projeto novo:
   ```powershell
   docker run --rm -v "${PWD}:/w" -w /w postgres:18 psql "CONEXAO" -1 -v ON_ERROR_STOP=1 -f scripts/restaurar-preparar.sql -f dados.sql
   ```
   O `dados.sql` precisa estar na pasta do projeto. Rode o comando ali e apague o arquivo depois. Os logins e senhas voltam como eram.
3. Se o Google Agenda estava conectado, conecte de novo em Configurações.

**Cuidados:**
- O arquivo `dados.sql` aberto tem dados de saúde. Não deixe ele solto no computador nem mande por WhatsApp ou e-mail.
- O GitHub desliga rotinas agendadas de repositórios públicos que ficam 60 dias sem nenhuma alteração, e avisa por e-mail. Basta religar em Actions.

## Estrutura
- `supabase/schema.sql`: tabelas, regra das 24h, faltas automáticas, segurança (cada paciente só vê o que é dele).
- `app/admin`: área do Talis. `app/paciente`: área do paciente. `app/sala/[id]`: chamada de vídeo.
- `app/recibo/[id]`: recibo para imprimir/PDF. `lib/google.ts`: Google Agenda.
- `lib/site.ts`: textos da página inicial (nome, Instagram, WhatsApp).

## Sigilo e LGPD
- As anotações clínicas só são vistas pelo Talis (regra de segurança no banco).
- Não há gravação de vídeo, áudio, legenda nem chat.
- Recomenda-se o Talis informar no contrato terapêutico a regra das 24h e a cobrança de faltas, e seguir a Resolução CFP nº 09/2024 sobre atendimento online.
