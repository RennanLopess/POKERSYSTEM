# ─────────────────────────────────────────────────────────────────────────────
#  StackHouse — API (NestJS)
#
#  Build em dois estagios. O estagio final mantem o workspace inteiro (incluindo
#  o CLI do Prisma) porque o container aplica as migrations no proprio start —
#  o ganho de alguns MB nao compensaria ter que orquestrar isso por fora.
# ─────────────────────────────────────────────────────────────────────────────

FROM node:22-alpine AS base
# `openssl` e exigido pelos engines do Prisma; `libc6-compat` cobre os binarios
# nativos (argon2) compilados para glibc.
RUN apk add --no-cache openssl libc6-compat \
  && corepack enable \
  && corepack prepare pnpm@9.15.4 --activate
WORKDIR /app

# ── Dependencias ─────────────────────────────────────────────────────────────
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc turbo.json ./
COPY packages/tsconfig/package.json ./packages/tsconfig/
COPY packages/eslint-config/package.json ./packages/eslint-config/
COPY packages/shared-types/package.json ./packages/shared-types/
COPY apps/api/package.json ./apps/api/
RUN pnpm install --frozen-lockfile --filter @stackhouse/api... --filter @stackhouse/shared-types...

# ── Build ────────────────────────────────────────────────────────────────────
FROM deps AS builder
COPY packages/ ./packages/
COPY apps/api/ ./apps/api/
RUN pnpm --filter @stackhouse/shared-types build \
  && pnpm --filter @stackhouse/api exec prisma generate \
  && pnpm --filter @stackhouse/api build

# ── Runtime ──────────────────────────────────────────────────────────────────
FROM base AS runner
ENV NODE_ENV=production

COPY --from=builder /app /app
COPY docker/api-entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh \
  && addgroup -S stackhouse && adduser -S stackhouse -G stackhouse \
  && chown -R stackhouse:stackhouse /app
USER stackhouse

EXPOSE 3333

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3333/api/v1/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
