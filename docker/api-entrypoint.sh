#!/bin/sh
# Sobe a API aplicando as migrations pendentes.
#
# `migrate deploy` e a variante segura para producao: aplica apenas o que ja
# existe em prisma/migrations, sem gerar nem apagar nada.
set -e

cd /app/apps/api

echo "▸ Aplicando migrations..."
pnpm exec prisma migrate deploy

if [ "${RUN_SEED_ON_START}" = "true" ]; then
  echo "▸ Executando seed..."
  pnpm exec tsx prisma/seed.ts
fi

echo "▸ Iniciando a API StackHouse..."
exec node dist/main.js
