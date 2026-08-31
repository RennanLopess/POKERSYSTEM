# ─────────────────────────────────────────────────────────────────────────────
#  StackHouse — Painel administrativo (React + Vite servido pelo Nginx)
# ─────────────────────────────────────────────────────────────────────────────

FROM node:22-alpine AS builder
RUN corepack enable && corepack prepare pnpm@9.15.4 --activate
WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc turbo.json ./
COPY packages/tsconfig/package.json ./packages/tsconfig/
COPY packages/eslint-config/package.json ./packages/eslint-config/
COPY packages/shared-types/package.json ./packages/shared-types/
COPY apps/web/package.json ./apps/web/
RUN pnpm install --frozen-lockfile --filter @stackhouse/web... --filter @stackhouse/shared-types...

COPY packages/ ./packages/
COPY apps/web/ ./apps/web/

# O Vite embute as variaveis VITE_* no bundle, entao elas precisam existir aqui.
ARG VITE_API_URL=/api/v1
ARG VITE_APP_NAME=StackHouse
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_APP_NAME=$VITE_APP_NAME

RUN pnpm --filter @stackhouse/shared-types build \
  && pnpm --filter @stackhouse/web build

# ── Runtime ──────────────────────────────────────────────────────────────────
FROM nginx:1.27-alpine AS runner

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/apps/web/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget -q --spider http://127.0.0.1/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
