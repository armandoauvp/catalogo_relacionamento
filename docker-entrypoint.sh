#!/bin/sh
# Aplica as migrations pendentes antes de aceitar tráfego.
#
# `migrate deploy` só executa o que ainda não rodou e nunca gera migration
# nova, então é seguro em toda subida e em múltiplas réplicas.
set -e

# Migration precisa da conexão direta: atrás de um pooler (o endereço que a
# aplicação usa na Neon), o Prisma não segura a trava que impede duas ao mesmo
# tempo. Sem DATABASE_URL_UNPOOLED, vale a DATABASE_URL.
echo "Aplicando migrations..."
DATABASE_URL="${DATABASE_URL_UNPOOLED:-$DATABASE_URL}" ./node_modules/.bin/prisma migrate deploy

echo "Iniciando o servidor na porta ${PORT:-3000}..."
exec node server.js
