# StackHouse

Sistema de gestão para clube de pôquer presencial. Centraliza torneios, cash game,
bar/restaurante, financeiro, cadastro de jogadores, ranking, tickets e jackpot em um
único lugar — substituindo planilhas e controles manuais.

> **Estado atual: Fase 0 concluída.** Monorepo, banco modelado, autenticação com 2FA e
> sistema de permissões funcionando ponta a ponta. Os módulos de negócio entram nas fases
> seguintes — o roteiro completo está em [PLANO.md](PLANO.md).

| Aplicação                            | O que é                              | Fase  |
| ------------------------------------ | ------------------------------------ | ----- |
| **StackHouse** (`apps/web`)          | Painel administrativo, uso da equipe | 0 → 7 |
| **StackID** (`apps/stackid`)         | App do jogador (PWA)                 | 8     |
| **Operacional** (`apps/operacional`) | App da equipe em campo (PWA)         | 8     |

---

## Requisitos

- **Node.js 20+** (recomendado 22)
- **pnpm 9+** — `npm install -g pnpm@9.15.4`
- **Docker + Docker Compose** — ou, alternativamente, PostgreSQL 16 e Redis 7 instalados
  localmente (veja [Rodando sem Docker](#rodando-sem-docker))

---

## Subindo o sistema com Docker

```bash
# 1. Copie o arquivo de ambiente
cp .env.example .env          # Windows: Copy-Item .env.example .env

# 2. Gere os segredos marcados com <GERAR> no .env
#    (rode uma vez para cada uma das 5 chaves)
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"

# 3. Suba tudo
docker compose up -d

# 4. Popule o banco com o clube, as permissões e o usuário administrador
docker compose exec api pnpm exec tsx prisma/seed.ts
```

| Serviço                       | Endereço                            |
| ----------------------------- | ----------------------------------- |
| Painel administrativo         | http://localhost:5173               |
| API                           | http://localhost:3333/api/v1        |
| Documentação da API (Swagger) | http://localhost:3333/api/docs      |
| Verificação de saúde          | http://localhost:3333/api/v1/health |

Para semear o banco automaticamente no primeiro boot, defina `RUN_SEED_ON_START=true`
no `.env` antes do `docker compose up`.

### Comandos úteis

```bash
docker compose logs -f api     # acompanha os logs da API
docker compose down            # para tudo (mantém os dados)
docker compose down -v         # para tudo e APAGA o banco
```

---

## Rodando sem Docker

Útil quando você já tem Postgres e Redis na máquina, ou não pode instalar o Docker.

```bash
# 1. Ambiente
cp .env.example .env
# Gere os segredos e ajuste DATABASE_URL / REDIS_URL para os seus serviços locais.

# 2. Dependências
pnpm install

# 3. Banco de dados
pnpm db:deploy     # aplica as migrations
pnpm db:seed       # cria clube, permissões, grupos e usuário admin

# 4. Suba API e painel juntos
pnpm dev
```

O painel sobe em http://localhost:5173 e já encaminha `/api` para a API na porta 3333 —
sem necessidade de configurar CORS no navegador.

---

## Primeiro acesso

O seed cria a conta administrativa com as credenciais definidas no `.env`
(`SEED_ADMIN_USERNAME` e `SEED_ADMIN_PASSWORD`; por padrão `admin` / `StackHouse@2026`).

No primeiro login o sistema vai, nesta ordem:

1. pedir o **cadastro do segundo fator** — o perfil Administrador exige 2FA;
2. exibir o **QR Code** para escanear no Google Authenticator, Authy, 1Password ou similar;
3. entregar **10 códigos de recuperação**, exibidos uma única vez;
4. voltar ao login, agora pedindo senha + código de 6 dígitos.

> Troque a senha do administrador logo após entrar: a senha padrão está no
> `.env.example`, que é público no repositório.

---

## Estrutura do repositório

```
stackhouse/
├── apps/
│   ├── api/                    # Backend NestJS
│   │   ├── prisma/             # Schema, migrations e seed
│   │   └── src/
│   │       ├── config/         # Validação de ambiente (Zod)
│   │       ├── common/         # Filtros, guards, decorators, DTOs base
│   │       ├── infra/          # Prisma, Redis, criptografia
│   │       └── modules/        # Módulos de negócio (auth, permissions, audit…)
│   └── web/                    # Painel administrativo (React + Vite)
│       └── src/
│           ├── components/     # UI e layout
│           ├── features/       # Telas por domínio
│           ├── lib/            # Cliente HTTP e utilitários
│           └── stores/         # Estado global (Zustand)
├── packages/
│   ├── shared-types/           # Tipos, enums, catálogo de permissões, dinheiro
│   ├── tsconfig/               # Configurações TypeScript compartilhadas
│   └── eslint-config/          # Regras de lint compartilhadas
├── docker/                     # Dockerfiles e configuração do Nginx
├── docker-compose.yml
├── PLANO.md                    # Roteiro de implementação por fase
└── ARCHITECTURE.md             # Decisões técnicas e o porquê de cada uma
```

---

## Comandos

Todos rodam a partir da raiz do repositório.

| Comando           | O que faz                                               |
| ----------------- | ------------------------------------------------------- |
| `pnpm dev`        | Sobe API e painel em modo desenvolvimento               |
| `pnpm build`      | Compila todos os pacotes                                |
| `pnpm lint`       | Verifica o código com ESLint                            |
| `pnpm typecheck`  | Verifica os tipos sem gerar arquivos                    |
| `pnpm test`       | Roda os testes unitários                                |
| `pnpm format`     | Formata tudo com Prettier                               |
| `pnpm db:migrate` | Cria e aplica uma migration (desenvolvimento)           |
| `pnpm db:deploy`  | Aplica as migrations existentes (produção)              |
| `pnpm db:seed`    | Popula o banco com os dados de fundação                 |
| `pnpm db:reset`   | **Apaga** o banco, reaplica as migrations e roda o seed |
| `pnpm db:studio`  | Abre o Prisma Studio para inspecionar os dados          |

---

## Segurança e LGPD

- Senhas com **Argon2id** (parâmetros recomendados pelo OWASP)
- **2FA obrigatório** para perfis administrativos; ações sensíveis exigem 2FA ativo
- Access token curto + **refresh token rotativo** com detecção de reuso
- **CPF e segredo TOTP cifrados** em repouso (AES-256-GCM), com índice cego HMAC que
  permite busca sem decifrar a base
- **Trilha de auditoria** de login, alterações de segurança e movimentações
- Rate limiting global e bloqueio progressivo por tentativas de login

---

## Aviso sobre pagamentos

O sistema traz apenas o **provedor `mock`**, que simula um Pix confirmado — suficiente
para desenvolvimento e testes. A arquitetura está pronta para receber um gateway real
(Mercado Pago, Efí, Asaas, Pagar.me) quando as credenciais forem fornecidas. Nenhuma
credencial de gateway foi inventada ou embutida no código.

---

## Documentação

- **[PLANO.md](PLANO.md)** — o que já foi entregue e o que vem em cada fase
- **[ARCHITECTURE.md](ARCHITECTURE.md)** — decisões técnicas, com a justificativa de cada uma
