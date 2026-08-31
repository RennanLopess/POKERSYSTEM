# PLANO DE IMPLEMENTAÇÃO — StackHouse

Sistema de gestão para clube de pôquer presencial.
Este documento é o **contrato de execução** do projeto: cada fase tem escopo fechado,
checklist de tarefas e critérios de conclusão. Ao final de cada fase o build e os testes
são executados e o trabalho para para validação do cliente antes de seguir.

- **Sistema:** StackHouse
- **App do jogador:** StackID
- **App da operação:** StackHouse Operacional
- **Escopo:** clube único, arquitetura modular preparada para múltiplas unidades
- **Não é:** motor de pôquer online (sem RNG, sem mesa virtual jogável)

---

## Legenda de status

- `[ ]` pendente
- `[x]` concluído
- `[~]` parcial / preparado para fase futura

---

## Fase 0 — Fundação (monorepo, banco, autenticação, RBAC)

**Objetivo:** ter um esqueleto executável, com banco modelado, login com 2FA e sistema de
permissões funcionando ponta a ponta.

### 0.1 Monorepo e DX

- [x] Estrutura pnpm workspaces (`apps/*`, `packages/*`)
- [x] Turborepo com pipeline `build`, `lint`, `test`, `typecheck`, `dev`
- [x] TypeScript base compartilhado (`packages/tsconfig`)
- [x] ESLint + Prettier compartilhados (`packages/eslint-config`)
- [x] `.gitignore`, `.editorconfig`, `.npmrc`
- [x] `.env.example` com todas as variáveis
- [x] `docker-compose.yml` (Postgres 16, Redis 7, API, Web) + Dockerfiles
- [x] CI GitHub Actions (lint + typecheck + test + build)

### 0.2 Modelo de dados (Prisma)

- [x] Schema completo do domínio, organizado por bloco funcional
- [x] Núcleo: `Club`, `AppSetting`, `AuditLog`
- [x] Auth/RBAC: `User`, `PermissionGroup`, `Permission`, `UserPermissionOverride`,
      `RefreshToken`
- [x] Jogadores: `Player`, `PlayerGroup`, `PlayerAlert`, `PlayerLedgerEntry`
- [x] Financeiro: `CashRegister`, `CashRegisterSession`, `PaymentMethod`, `CostCenter`,
      `FinancialTransaction`, `RecurringEntry`, `PaymentIntent`
- [x] Torneios: `BlindStructure`, `BlindLevel`, `Tournament`, `TournamentItem`,
      `TournamentEntry`, `TournamentPurchase`, `TournamentTable`, `TournamentSeat`,
      `Elimination`, `PayoutStructure`, `PayoutTier`, `TournamentPayout`, `ChipCountEntry`
- [x] Cash game: `CashGameSession`, `CashGameTable`, `CashGameSeat`,
      `CashGamePlayerSession`, `ChipTransaction`, `PlayerTimeLog`, `CashGameWaitlistEntry`
- [x] Bar: `BarCategory`, `BarProduct`, `StockMovement`, `Order`, `OrderItem`,
      `OrderPayment`
- [x] Ranking: `RankingRule`, `RankingSeason`, `RankingSeasonTournament`, `RankingEntry`
- [x] Tickets: `SatelliteTicket`, `TicketTransferLog`
- [x] Jackpot: `Jackpot`, `JackpotContribution`, `JackpotPayout`
- [x] Migration inicial gerada
- [x] Seed de fundação (clube, catálogo de permissões, grupos padrão, usuário admin)

### 0.3 Backend — esqueleto NestJS

- [x] Bootstrap com Helmet, CORS, compressão, `ValidationPipe` global, prefixo `/api/v1`
- [x] Validação de ambiente com Zod (falha rápido se faltar variável)
- [x] `PrismaModule` com serviço tipado e desligamento gracioso
- [x] `RedisModule` (ioredis) com health check
- [x] `CryptoModule`: AES-256-GCM para campos sensíveis (CPF) + índice cego HMAC
- [x] Documentação OpenAPI/Swagger em `/api/docs`
- [x] Endpoint de saúde `/api/v1/health` (banco + Redis)
- [x] Filtro global de exceções com formato de erro padronizado

### 0.4 Autenticação e RBAC

- [x] Hash de senha com Argon2id
- [x] Login e-mail/usuário + senha com rate limiting e bloqueio progressivo
- [x] JWT access token (curto) + refresh token rotativo persistido com hash
- [x] Logout individual e revogação de todas as sessões
- [x] 2FA TOTP: setup (QR Code), confirmação, desativação, login em 2 etapas
- [x] Obrigatoriedade de 2FA configurável por grupo de permissão
- [x] Catálogo de permissões `modulo:acao` compartilhado (`packages/shared-types`)
- [x] Guard de permissões (`@RequirePermissions`) com cache em Redis e invalidação
- [x] Overrides de permissão por usuário (ALLOW / DENY)
- [x] `AuditLog` de login, falha de login, refresh, alterações de segurança
- [x] Testes unitários: resolução de permissões, cripto, dinheiro, TOTP

### 0.5 Frontend — esqueleto do painel

- [x] Vite + React 18 + TypeScript + Tailwind + shadcn/ui
- [x] Tema escuro padrão com alternância clara (feltro/dourado, identidade original)
- [x] Cliente HTTP com refresh automático e fila de requisições
- [x] Store de sessão (Zustand) + React Query configurado
- [x] Tela de login em 2 etapas (senha → código 2FA)
- [x] Fluxo de primeiro acesso: cadastro obrigatório de 2FA
- [x] Rotas protegidas por permissão
- [x] Shell autenticado mínimo + página inicial vazia funcional

**Critério de conclusão da Fase 0:** `pnpm build`, `pnpm lint`, `pnpm typecheck` e
`pnpm test` passam; é possível logar com o usuário do seed, configurar 2FA e acessar o
painel; permissões negam acesso corretamente.

---

## Fase 1 — Funcionários, permissões e painel base

- [ ] CRUD de funcionários (criar, editar, suspender, resetar senha, forçar novo 2FA)
- [ ] CRUD de grupos de permissão com matriz visual de permissões por módulo/ação
- [ ] Grupos pré-configurados: Administrador, Gerente, Caixa, Diretor de Torneio, Dealer,
      Atendente de Bar
- [ ] Overrides individuais de permissão na tela do funcionário
- [ ] Tela de log de auditoria com filtros (usuário, ação, entidade, período)
- [ ] Layout definitivo do painel: sidebar por módulo, topbar, breadcrumb, tema, perfil
- [ ] Componentes base: DataTable com paginação/ordenação/filtros server-side, formulários
      com React Hook Form + Zod, modais, toasts, estados de vazio/erro/carregando
- [ ] Dashboard vazio funcional (esqueleto de cards e gráficos, sem dados reais ainda)
- [ ] Testes: guard de permissão em rotas, CRUD de usuário, matriz de permissões

---

## Fase 2 — Jogadores (CRM) e Financeiro Geral

### Jogadores

- [ ] CRUD completo com foto, documento e campos obrigatórios configuráveis pelo clube
- [ ] Criptografia de CPF + índice cego para busca e unicidade
- [ ] Grupos de jogadores (VIP, sócio, visitante) e alertas individuais
- [ ] Limite de crédito/consumo por jogador com bloqueio automático ao estourar
- [ ] Extrato financeiro individual (razão única de saldo)
- [ ] Estatísticas de frequência, presença e ROI aproximado
- [ ] Aniversariantes do período
- [ ] Busca e listagem com filtros avançados
- [ ] Consentimento LGPD, exportação e exclusão/anonimização de dados

### Financeiro

- [ ] Caixas múltiplos com abertura, sangria, suprimento, fechamento e conferência cega
- [ ] Formas de pagamento configuráveis
- [ ] Centro de custos hierárquico
- [ ] Lançamentos manuais de entrada/saída com anexo de observação
- [ ] Estorno/cancelamento com trilha de auditoria (nunca deleta lançamento)
- [ ] Extrato consolidado com filtros por período, categoria, forma, caixa, centro de custo
- [ ] Interface `PaymentProvider` + provedor `Mock` (Pix simulado com confirmação)
- [ ] Lançamentos recorrentes agendados via BullMQ
- [ ] Testes: razão do jogador nunca inconsistente, fechamento de caixa, estorno

---

## Fase 3 — Torneios

- [ ] Estruturas de blind reutilizáveis (níveis, tempos, intervalos, clonagem)
- [ ] Estruturas de itens (buy-in, rebuy, reentrada, addon) com taxa, fichas e limites
- [ ] Criação de torneio: único ou multi-dia (Dia 1 → Dia 2 → Final)
- [ ] Grade/calendário de torneios (dia/semana/mês)
- [ ] Inscrição pelo caixa com forma de pagamento e uso de ticket/saldo
- [ ] Distribuição automática de mesa e assento no ato da inscrição
- [ ] Balanceamento de mesas, mover jogador, quebrar mesa, redraw completo
- [ ] Motor de blinds: iniciar, pausar, retomar, avançar, retroceder (estado no Redis)
- [ ] Fechamento automático de late registration / rebuy / addon por nível
- [ ] Telão público em tela cheia sincronizado por WebSocket
- [ ] Cálculo de premiação (ITM configurável, % ou fixo, prêmios extras) recalculado a cada
      eliminação
- [ ] Eliminações com posição, premiação e knockout
- [ ] Chipcount de fim de dia com transporte automático para o dia seguinte
- [ ] Financeiro do torneio (arrecadação, rake, taxas, prize pool, jackpot)
- [ ] Testes: premiação, late reg, chipcount Dia 1 → Dia 2, balanceamento

---

## Fase 4 — Cash Game

- [ ] Abertura de sessão com contagem inicial de fichário
- [ ] Mesas com modalidade, blinds, rake e limite de assentos
- [ ] Sentar jogador, comprar fichas, rebuy, devolução e pagamento na saída
- [ ] Controle de tempo de jogador na mesa (ausência/retorno)
- [ ] Fila de espera e reservas
- [ ] Painel ao vivo de mesas via WebSocket
- [ ] Fechamento de sessão com conferência fichas em circulação × caixa
- [ ] Testes: conferência financeira da sessão, tempo de mesa, devolução de fichas

---

## Fase 5 — Bar / Restaurante

- [ ] Categorias e produtos com preço, custo e estoque
- [ ] Movimentações de estoque (entrada, saída, perda, ajuste) e baixa automática na venda
- [ ] Comandas vinculadas a jogador ou avulsas, com respeito ao limite de crédito
- [ ] Fechamento de comanda com pagamento dividido em várias formas
- [ ] Integração automática com financeiro e com o extrato do jogador
- [ ] Relatório de venda, custo e margem
- [ ] Testes: baixa de estoque, limite de crédito, integração com extrato

---

## Fase 6 — Ranking, Tickets e Jackpot

- [ ] Regras de pontuação: tabela fixa, fórmula padrão e fórmula customizada (parser seguro)
- [ ] Temporadas, torneios vinculados e multiplicadores
- [ ] Atribuição automática de pontos ao encerrar torneio
- [ ] Standings públicos
- [ ] Emissão, transferência, uso, validade e rastreabilidade de tickets de satélite
- [ ] Jackpot com regras configuráveis, arrecadação automática e histórico de pagamentos
- [ ] Exibição de jackpot em tempo real no telão
- [ ] Testes: cálculo de pontos, ciclo de vida do ticket, arrecadação de jackpot

---

## Fase 7 — Relatórios e Dashboard avançado

- [ ] Relatórios de torneio, cash game, jogador, frequência e consumo
- [ ] Relatórios financeiros por período, caixa, forma de pagamento e centro de custo
- [ ] Exportação em PDF e Excel/CSV
- [ ] Dashboard em tempo real (torneios, mesas, caixa do dia, jogadores ativos)
- [ ] Gráficos de receita por módulo, jogadores ativos e evolução mensal

---

## Fase 8 — StackID e App Operacional

### StackID (jogador)

- [ ] PWA instalável com manifest, service worker e cache offline da grade
- [ ] Autocadastro com aprovação pelo clube
- [ ] Inscrição antecipada e reentrada com pagamento Pix (camada abstrata)
- [ ] Grade de torneios, mesas de cash game e rankings em tempo real
- [ ] Extrato, saldo e tickets

### Operacional (equipe)

- [ ] PWA com perfis por função (dealer, atendente, supervisor)
- [ ] Venda de buy-in/rebuy/reentrada/addon na mesa com QR Code
- [ ] Gestão de mesas (mover, quebrar, eliminar, redraw)
- [ ] Controle de blinds e do telão
- [ ] Pedidos de bar na mesa do jogador

---

## Fase 9 — Fechamento

- [ ] Testes E2E Playwright dos fluxos críticos
- [ ] Revisão de auditoria e obrigatoriedade de 2FA
- [ ] Seed de demonstração completo (10 funcionários, 30 jogadores, torneio em andamento,
      mesas de cash game ativas, produtos de bar)
- [ ] Polimento visual e acessibilidade
- [ ] `README.md` e `ARCHITECTURE.md` finais
- [ ] Verificação dos critérios de aceite da seção 12 do briefing

---

## Convenções adotadas

| Assunto            | Decisão                                                                                   |
| ------------------ | ----------------------------------------------------------------------------------------- |
| Valores monetários | `Decimal(14,2)` no banco, `decimal.js` na aplicação. Nunca `float`.                       |
| Datas              | `timestamptz` no banco, UTC na API, fuso do clube só na apresentação.                     |
| Permissões         | String `modulo:acao` (ex.: `financeiro:caixa.abrir`).                                     |
| Saldo do jogador   | Razão append-only (`PlayerLedgerEntry`) + saldo materializado, sempre na mesma transação. |
| Exclusões          | Soft delete em cadastros, estorno em financeiro. Nada some da auditoria.                  |
| Commits            | Conventional Commits em português, pequenos e por assunto.                                |
