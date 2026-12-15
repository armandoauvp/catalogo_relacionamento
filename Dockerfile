# Imagem de produção do Catálogo de Presentes.
#
# Três estágios para que a imagem final não carregue o toolchain de build nem
# as dependências de desenvolvimento.

# --- dependências -----------------------------------------------------------
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# --- build ------------------------------------------------------------------
FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# O build não recebe credenciais: `env.ts` só exige as variáveis de produção no
# processo que serve a aplicação. O placeholder abaixo satisfaz a validação de
# formato do Prisma sem apontar para banco nenhum.
ENV DATABASE_URL="postgresql://build:build@localhost:5432/build"
ENV NEXT_TELEMETRY_DISABLED=1

RUN npx prisma generate && npm run build

# --- CLI do Prisma ----------------------------------------------------------
# Instalado à parte, na versão do lockfile, para vir com as dependências dele:
# copiar só `node_modules/prisma` deixa o `migrate deploy` sem o `effect`.
FROM node:22-alpine AS prisma-cli
WORKDIR /cli
COPY package-lock.json ./lock.json
RUN npm install --no-package-lock "prisma@$(node -p "require('./lock.json').packages['node_modules/prisma'].version")"

# --- runtime ----------------------------------------------------------------
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000

RUN addgroup -g 1001 -S nodejs && adduser -S nextjs -u 1001

# Servidor autocontido gerado pelo output standalone.
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

# Schema, migrations e o CLI do Prisma: as migrations são aplicadas na subida,
# então o container precisa deles em runtime.
COPY --from=builder --chown=nextjs:nodejs /app/prisma ./prisma
COPY --from=prisma-cli --chown=nextjs:nodejs /cli/node_modules ./node_modules
COPY --from=builder --chown=nextjs:nodejs /app/node_modules/@prisma ./node_modules/@prisma
COPY --from=builder --chown=nextjs:nodejs /app/node_modules/.prisma ./node_modules/.prisma

COPY --chown=nextjs:nodejs docker-entrypoint.sh ./
RUN chmod +x docker-entrypoint.sh

USER nextjs
EXPOSE 3000

ENTRYPOINT ["./docker-entrypoint.sh"]
