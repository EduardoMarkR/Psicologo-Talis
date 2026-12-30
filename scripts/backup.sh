#!/usr/bin/env bash
# Cópia dos DADOS do consultório (pacientes, consultas, recibos, logins...).
# A estrutura do banco não vai na cópia: ela é recriada com supabase/schema.sql.
#
# Uso: BANCO_URL="postgresql://..." bash scripts/backup.sh arquivo-de-saida.sql
# Precisa do pg_dump 17 ou mais novo.
set -euo pipefail

saida="${1:?informe o arquivo de saída}"
: "${BANCO_URL:?defina BANCO_URL com a conexão do Supabase (Session pooler)}"

pg_dump "$BANCO_URL" \
  --data-only \
  --no-owner \
  --no-privileges \
  --table='public.*' \
  --table=auth.users \
  --table=auth.identities \
  --file="$saida"

# Confere se a cópia tem o essencial antes de considerar que deu certo
for tabela in "public.pacientes" "public.consultas" "auth.users"; do
  if ! grep -q "COPY ${tabela} " "$saida"; then
    echo "ERRO: a cópia não tem a tabela ${tabela}" >&2
    exit 1
  fi
done
echo "Cópia criada: $saida ($(wc -c < "$saida") bytes)"
