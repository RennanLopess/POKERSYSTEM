# Arquitetura — StackHouse

Este documento registra **as decisões técnicas e o motivo de cada uma**. A intenção é que,
meses depois, seja possível entender por que algo foi feito de determinado jeito antes de
mudar — e não descobrir o motivo quebrando o sistema.

---

## 1. Visão geral

O StackHouse gerencia a operação de um clube de pôquer **presencial**. Ele não é um motor
de jogo: não existe embaralhamento, RNG de cartas nem mesa virtual jogável. O que o
sistema controla é tudo que acontece em volta do jogo — dinheiro, fichas, jogadores,
mesas, cronômetro de blinds e consumo.

```
┌─────────────┐  ┌─────────────┐  ┌──────────────┐
│  Painel     │  │  StackID    │  │ Operacional  │
│  (staff)    │  │  (jogador)  │  │  (equipe)    │
└──────┬──────┘  └──────┬──────┘  └──────┬───────┘
       │  HTTP/REST + WebSocket          │
       └───────────────┬─────────────────┘
                       │
              ┌────────▼────────┐
              │   API NestJS    │
              │  módulos por    │
              │    domínio      │
              └───┬────────┬────┘
                  │        │
        ┌─────────▼──┐  ┌──▼──────────────────────┐
        │ PostgreSQL │  │ Redis                   │
        │ verdade    │  │ cache, relógio de       │
        │ persistida │  │ blinds, filas, pub/sub  │
        └────────────┘  └─────────────────────────┘
```

---

## 2. Por que monorepo

O sistema tem quatro frontends que consomem a mesma API e precisam concordar sobre
contratos: o formato de um torneio, o catálogo de permissões, o que é um "ticket".

Em repositórios separados, cada mudança de contrato viraria um ciclo de publicar pacote,
atualizar versão e sincronizar. No monorepo, `packages/shared-types` é importado
diretamente e uma quebra de contrato aparece **como erro de compilação**, na hora.

**pnpm workspaces** pela instalação eficiente e pelo isolamento real de dependências
(um app não enxerga o que não declarou). **Turborepo** para o cache de tarefas: rodar
`pnpm build` sem mudanças leva milissegundos.

---

## 3. Backend

### 3.1 NestJS

A escolha central. O sistema tem doze módulos de negócio que precisam conversar sem virar
um novelo — o módulo de torneios credita no extrato do jogador, que credita no financeiro,
que registra na auditoria.

NestJS impõe fronteiras explícitas (cada domínio é um módulo, dependências são declaradas)
e traz injeção de dependência de fábrica, o que torna as regras críticas — premiação,
ranking, fechamento de caixa — testáveis sem subir banco.

### 3.2 Prisma

Schema único e legível como fonte de verdade do modelo, migrations versionadas e cliente
totalmente tipado. Em um sistema financeiro, o tipo derivado direto do banco elimina uma
classe inteira de erro: campo renomeado quebra a compilação, não a produção.

**Convenção de nomes:** mantivemos o padrão do Prisma (tabelas em PascalCase, colunas em
camelCase) em vez de mapear para snake_case. Uma convenção só, do código ao banco, evita a
tradução mental constante ao ler uma query no log.

### 3.3 Dinheiro: `Decimal`, nunca `Float`

Toda coluna monetária é `Decimal(14, 2)`; na aplicação, `decimal.js`; na API, string
decimal (`"150.00"`).

O motivo é direto: em ponto flutuante, `0.1 + 0.2 !== 0.3`. Um clube processa milhares de
lançamentos por noite e o fechamento de caixa precisa bater no centavo. `Float` produziria
diferenças inexplicáveis que ninguém consegue auditar.

Consequência prática: `distributeByPercent` (em `packages/shared-types/src/money.ts`)
garante que a soma dos prêmios seja **exatamente** o prize pool, jogando a sobra de
arredondamento para o primeiro colocado — convenção usual de premiação.

### 3.4 Extrato do jogador: razão append-only

`PlayerLedgerEntry` é um livro-razão que só cresce. Correções entram como novo lançamento
do tipo `REVERSAL`; nada é editado nem apagado.

O saldo fica **materializado** em `Player.balance` — porque a tela de atendimento não pode
somar dez mil linhas a cada consulta — mas é sempre gravado na **mesma transação** do
lançamento. Ou os dois mudam, ou nenhum muda. É isso que garante o requisito de nunca
haver saldo inconsistente entre torneio, cash game e bar.

O mesmo princípio vale no financeiro: `FinancialTransaction` nunca é deletada. Um estorno
marca a original como `REVERSED` e cria um lançamento espelho de sinal contrário.

### 3.5 Redis

Três papéis distintos:

1. **Cache de permissões** — resolver as permissões efetivas envolve três tabelas e roda em
   toda requisição autenticada. O resultado fica cacheado com invalidação explícita.
2. **Estado do relógio de blinds** — o cronômetro precisa de leitura e escrita em
   milissegundos, com várias TVs sincronizadas. O Postgres guarda apenas o ponto de
   recuperação, para o caso de o Redis reiniciar no meio de um torneio.
3. **Filas (BullMQ) e pub/sub do Socket.IO** — lançamentos recorrentes, notificações e a
   distribuição de eventos entre instâncias da API.

O container Redis roda com `appendonly yes`: um restart no meio do Dia 1 não pode zerar o
nível de blind corrente.

### 3.6 Tempo real por WebSocket, não polling

Telão de blinds, painel ao vivo, mesas de cash game e valor do jackpot usam Socket.IO. Com
polling, um telão de TV a cada segundo significaria milhares de requisições por noite para
mostrar um número que muda de 20 em 20 minutos. Com WebSocket, o servidor avisa quando
muda.

---

## 4. Autenticação e autorização

### 4.1 Senhas: Argon2id

Vencedor do Password Hashing Competition e recomendação atual do OWASP: 19 MiB de memória,
2 iterações, paralelismo 1.

Usamos `@node-rs/argon2` (binários pré-compilados) em vez do pacote `argon2` clássico —
que exige toolchain C++ para instalar e transforma "clonar e rodar" em uma tarde perdida,
especialmente no Windows.

### 4.2 Tokens

| Token     | Validade | Onde vive                       | Para quê                                |
| --------- | -------- | ------------------------------- | --------------------------------------- |
| Access    | 15 min   | Memória/localStorage do cliente | Autorizar requisições                   |
| Refresh   | 7 dias   | Cliente + **hash** no banco     | Renovar o access token                  |
| Challenge | 5 min    | Cliente, durante o login        | Ponte entre a etapa de senha e a de 2FA |

Cada finalidade usa um **segredo diferente**. Um token de desafio vazado não vira access
token, e o campo `typ` é conferido na verificação para impedir confusão de tipos.

**Rotação com detecção de reuso:** cada refresh emite um token novo e revoga o anterior. Se
um token já rotacionado aparecer de novo, isso indica que alguém copiou o token — e o
sistema revoga **todas** as sessões daquele usuário e registra o evento na auditoria.

### 4.3 Revogação imediata de permissões

Cada usuário tem um `permissionsVersion`, gravado dentro do access token. Quando alguém
perde uma permissão ou é suspenso, a versão é incrementada e o cache é limpo.

Sem isso, remover o acesso de um funcionário só teria efeito quando o token dele expirasse
— até 15 minutos operando com permissões que já foram retiradas. Em um sistema que mexe com
o caixa, isso não é aceitável.

### 4.4 Modelo de permissões

Permissões são strings `modulo:acao` (`financeiro:caixa.abrir`), declaradas em
`packages/shared-types/src/permissions.ts`. Esse arquivo é a fonte de verdade: o seed
popula a tabela `Permission` a partir dele e o painel monta a matriz de acesso com os
mesmos metadados. Não existe permissão que exista só no backend ou só no frontend.

Resolução em três camadas, com precedência crescente:

1. união das permissões de todos os grupos do usuário;
2. overrides individuais `ALLOW`;
3. overrides individuais `DENY` — **sempre vencem**.

O `DENY` explícito existe para o caso real de "esse funcionário é caixa, mas não pode
aplicar desconto": resolve-se sem criar um grupo novo para uma exceção.

**Permissões sensíveis** (marcadas no catálogo) exigem 2FA ativo além do acesso. Fechar
caixa, estornar lançamento, ajustar saldo de jogador e alterar premiação entram aí.

> A verificação de permissão no frontend é conveniência de interface. Quem autoriza de
> verdade é o `PermissionsGuard` da API, em toda requisição.

---

## 5. Dados sensíveis e LGPD

**CPF e segredo TOTP** são cifrados com AES-256-GCM antes de tocar o banco. O GCM é
autenticado: alterar o dado cifrado diretamente no banco faz a decifragem falhar em vez de
devolver lixo silenciosamente.

O formato gravado é `v1:<iv>:<authTag>:<ciphertext>`. O prefixo de versão permite trocar de
algoritmo ou rotacionar chave no futuro sem ambiguidade sobre como ler registros antigos.

**Índice cego:** um campo cifrado não pode ser pesquisado nem ter restrição de unicidade.
Guardamos, ao lado, um HMAC-SHA256 determinístico do CPF normalizado — o que permite buscar
o jogador pelo CPF e impedir cadastro duplicado, sem nunca decifrar a base inteira. Como a
chave HMAC é específica da instalação, o índice não vale nada fora dela.

Exclusão a pedido do titular é **anonimização**, não `DELETE`: os lançamentos financeiros
precisam continuar existindo por obrigação contábil, mas deixam de apontar para uma pessoa
identificável.

---

## 6. Frontend

### 6.1 React + Vite + TypeScript

Vite pelo servidor de desenvolvimento instantâneo. TypeScript com o mesmo
`packages/shared-types` do backend: mudar um contrato na API quebra a compilação do painel,
não a tela do caixa às onze da noite.

### 6.2 TanStack Query e Zustand, cada um no seu lugar

- **TanStack Query** cuida de tudo que vem do servidor: cache, revalidação, estados de
  carregamento e erro. É a maior parte do estado de um sistema de gestão.
- **Zustand** cuida apenas do estado local: sessão, tema, preferências de tela.

A separação evita o erro clássico de tratar dado do servidor como estado global e ter que
sincronizar tudo na mão.

### 6.3 TailwindCSS + shadcn/ui

shadcn/ui **não é uma biblioteca de dependência**: os componentes são copiados para dentro
do projeto. Isso importa aqui porque um sistema de clube tem componentes muito específicos
(telão de blinds, mapa de mesas, comanda) que precisam nascer da mesma base visual sem
lutar contra o design system de terceiros.

### 6.4 Identidade visual

Verde-feltro profundo como base, dourado como cor de ação. Tema escuro é o padrão — o clube
opera à noite, e uma tela branca no salão incomoda quem está jogando. O tema claro existe
para uso administrativo durante o dia.

Números usam `font-variant-numeric: tabular-nums`. Sem isso, o cronômetro do telão
"dança" a cada segundo, porque o `1` é mais estreito que o `8`.

### 6.5 Renovação de token com fila

Quando o access token expira, várias requisições falham ao mesmo tempo. O interceptor do
axios faz **um** refresh e coloca as demais numa fila, repetindo todas depois com o token
novo. Sem isso, cinco requisições simultâneas dispariam cinco refreshes — e a rotação de
token invalidaria quatro deles, derrubando a sessão do usuário sem motivo.

---

## 7. Erros

Toda resposta de erro tem o mesmo formato, com um `code` estável e uma mensagem já em
português, pronta para exibir:

```json
{
  "statusCode": 403,
  "code": "TWO_FACTOR_REQUIRED",
  "message": "Codigo de verificacao invalido ou expirado.",
  "path": "/api/v1/auth/login",
  "timestamp": "2026-08-30T21:14:02.412Z",
  "requestId": "b3f1…"
}
```

O `code` é o que o frontend usa para decidir o fluxo — `TWO_FACTOR_REQUIRED` abre a tela de
código, não uma mensagem de erro. A `message` é o que o usuário lê. Nunca dependemos de
comparar texto de mensagem para tomar decisão de código.

O `requestId` aparece no erro, no header `X-Request-Id` e na auditoria: um usuário relatando
um problema traz o código e a linha de log é encontrada direto.

---

## 8. Auditoria

`AuditLog` é append-only e registra quem fez o quê, quando, de onde, com o estado anterior e
posterior.

Duas decisões deliberadas:

1. **Falha ao gravar auditoria não derruba a operação.** Registramos o erro no log da
   aplicação e seguimos. O contrário significaria impedir um jogador de se inscrever porque
   a tabela de auditoria está indisponível.
2. **Campos sensíveis são removidos antes de gravar.** Senha, hash, segredo e token viram
   `[REDACTED]`. Um log de auditoria não pode virar o ponto mais fraco do sistema.

---

## 9. Pagamentos

`PaymentProvider` é uma interface com um provedor `mock` funcional, que simula Pix
confirmado. Toda a lógica de negócio (inscrição, compra de fichas, comanda) fala com a
interface, nunca com o gateway.

Trocar para Mercado Pago, Efí, Asaas ou Pagar.me será escrever uma implementação e mudar
uma variável de ambiente. **Nenhuma credencial de gateway foi inventada** — o mock existe
justamente para não fingir uma integração que não está feita.

---

## 10. Multi-clube no futuro

O sistema é de clube único, mas toda entidade de negócio carrega `clubId` e todas as chaves
únicas são escopadas por ele (`@@unique([clubId, code])`).

Isso significa que a evolução para múltiplas unidades será adicionar o filtro por clube na
camada de acesso — e não uma migração de dados com reescrita de queries. É barato agora e
caríssimo depois.

---

## 11. O que ficou de fora, e por quê

| Decisão                     | Motivo                                                                                                     |
| --------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Sem GraphQL                 | REST + tipos compartilhados já resolve; GraphQL adicionaria complexidade sem ganho aqui                    |
| Sem microsserviços          | Um clube, um banco. Módulos NestJS dão a separação necessária sem custo de rede                            |
| Sem event sourcing completo | A razão append-only do jogador e o log de auditoria cobrem a necessidade de rastreabilidade                |
| Sem Passport.js             | A autenticação é JWT direto; o `JwtAuthGuard` próprio é menor e mais explícito que a camada de estratégias |
| Sem `@map` no Prisma        | Uma convenção de nomes só, do código ao banco                                                              |

---

## 12. Fases seguintes

O roteiro completo está em [PLANO.md](PLANO.md). Os pontos de extensão já preparados:

- **Novos módulos de negócio** entram como módulos NestJS em `apps/api/src/modules/` e são
  importados no `AppModule` — a base de autenticação, permissões e auditoria já os atende.
- **Novas permissões** são adicionadas ao catálogo em `shared-types` e sincronizadas pelo
  seed; o painel passa a exibi-las na matriz automaticamente.
- **Novos apps** (StackID, Operacional) entram em `apps/` reaproveitando `shared-types` e a
  mesma API.
