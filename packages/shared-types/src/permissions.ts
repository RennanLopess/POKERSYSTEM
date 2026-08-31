/**
 * Catalogo unico de permissoes do StackHouse.
 *
 * Toda permissao segue o formato `modulo:acao`, onde `acao` pode ser aninhada com ponto
 * (ex.: `financeiro:caixa.abrir`). Este arquivo e a fonte de verdade: o seed do banco
 * popula a tabela `Permission` a partir daqui e o painel monta a matriz de permissoes
 * usando os mesmos metadados.
 */

export const PERMISSION_MODULES = [
  { key: 'dashboard', label: 'Painel', order: 1 },
  { key: 'jogadores', label: 'Jogadores', order: 2 },
  { key: 'torneios', label: 'Torneios', order: 3 },
  { key: 'cash_game', label: 'Cash Game', order: 4 },
  { key: 'bar', label: 'Bar / Restaurante', order: 5 },
  { key: 'financeiro', label: 'Financeiro', order: 6 },
  { key: 'ranking', label: 'Ranking', order: 7 },
  { key: 'tickets', label: 'Tickets de Satelite', order: 8 },
  { key: 'jackpot', label: 'Jackpot', order: 9 },
  { key: 'relatorios', label: 'Relatorios', order: 10 },
  { key: 'funcionarios', label: 'Funcionarios', order: 11 },
  { key: 'permissoes', label: 'Permissoes', order: 12 },
  { key: 'auditoria', label: 'Auditoria', order: 13 },
  { key: 'configuracoes', label: 'Configuracoes', order: 14 },
] as const;

export type PermissionModuleKey = (typeof PERMISSION_MODULES)[number]['key'];

export interface PermissionDefinition {
  /** Codigo completo, ex.: `financeiro:caixa.abrir`. */
  code: string;
  module: PermissionModuleKey;
  /** Parte apos os dois pontos, ex.: `caixa.abrir`. */
  action: string;
  label: string;
  description: string;
  /** Permissoes marcadas como sensiveis exigem 2FA ativo no usuario. */
  sensitive?: boolean;
}

function define(
  module: PermissionModuleKey,
  action: string,
  label: string,
  description: string,
  sensitive = false,
): PermissionDefinition {
  return { code: `${module}:${action}`, module, action, label, description, sensitive };
}

export const PERMISSIONS: readonly PermissionDefinition[] = [
  // ── Painel ────────────────────────────────────────────────────────────────
  define(
    'dashboard',
    'visualizar',
    'Ver painel',
    'Acessar o painel geral com indicadores do clube',
  ),
  define(
    'dashboard',
    'ver_financeiro',
    'Ver indicadores financeiros',
    'Ver os cartoes e graficos de receita no painel',
  ),

  // ── Jogadores ─────────────────────────────────────────────────────────────
  define('jogadores', 'visualizar', 'Ver jogadores', 'Listar e consultar a ficha dos jogadores'),
  define('jogadores', 'criar', 'Cadastrar jogador', 'Criar um novo cadastro de jogador'),
  define('jogadores', 'editar', 'Editar jogador', 'Alterar os dados cadastrais de um jogador'),
  define('jogadores', 'aprovar', 'Aprovar autocadastro', 'Aprovar cadastros enviados pelo StackID'),
  define(
    'jogadores',
    'bloquear',
    'Bloquear jogador',
    'Bloquear ou reativar o acesso de um jogador',
  ),
  define(
    'jogadores',
    'excluir',
    'Excluir jogador',
    'Anonimizar/excluir o cadastro a pedido do titular (LGPD)',
    true,
  ),
  define('jogadores', 'ver_extrato', 'Ver extrato', 'Consultar o extrato financeiro do jogador'),
  define(
    'jogadores',
    'ajustar_saldo',
    'Ajustar saldo',
    'Lancar credito ou debito manual no saldo do jogador',
    true,
  ),
  define(
    'jogadores',
    'definir_limite',
    'Definir limite de credito',
    'Alterar o limite de credito/consumo do jogador',
    true,
  ),
  define(
    'jogadores',
    'exportar_dados',
    'Exportar dados',
    'Exportar os dados pessoais do jogador (LGPD)',
    true,
  ),
  define('jogadores', 'gerenciar_grupos', 'Gerenciar grupos', 'Criar e editar grupos de jogadores'),
  define(
    'jogadores',
    'gerenciar_alertas',
    'Gerenciar alertas',
    'Criar e resolver alertas de jogador',
  ),

  // ── Torneios ──────────────────────────────────────────────────────────────
  define('torneios', 'visualizar', 'Ver torneios', 'Consultar a grade e os detalhes dos torneios'),
  define('torneios', 'criar', 'Criar torneio', 'Cadastrar um novo torneio'),
  define('torneios', 'editar', 'Editar torneio', 'Alterar a configuracao de um torneio'),
  define(
    'torneios',
    'cancelar',
    'Cancelar torneio',
    'Cancelar um torneio programado ou em andamento',
    true,
  ),
  define(
    'torneios',
    'estruturas.gerenciar',
    'Gerenciar estruturas',
    'Criar e editar estruturas de blind e de premiacao',
  ),
  define(
    'torneios',
    'inscrever',
    'Inscrever jogador',
    'Registrar a inscricao de um jogador no torneio',
  ),
  define(
    'torneios',
    'cancelar_inscricao',
    'Cancelar inscricao',
    'Cancelar a inscricao de um jogador',
    true,
  ),
  define(
    'torneios',
    'vender_item',
    'Vender rebuy/addon',
    'Vender rebuy, reentrada, addon e demais itens',
  ),
  define(
    'torneios',
    'mesas.gerenciar',
    'Gerenciar mesas',
    'Mover jogador, quebrar mesa e fazer redraw',
  ),
  define('torneios', 'eliminar', 'Eliminar jogador', 'Registrar a eliminacao de um jogador'),
  define(
    'torneios',
    'blinds.controlar',
    'Controlar blinds',
    'Iniciar, pausar, avancar e retroceder niveis',
  ),
  define(
    'torneios',
    'premiacao.gerenciar',
    'Gerenciar premiacao',
    'Ajustar a distribuicao de premios do torneio',
    true,
  ),
  define(
    'torneios',
    'chipcount.registrar',
    'Registrar chipcount',
    'Lancar o chipcount de fim de dia',
  ),

  // ── Cash Game ─────────────────────────────────────────────────────────────
  define(
    'cash_game',
    'visualizar',
    'Ver cash game',
    'Consultar sessoes, mesas e jogadores em cash game',
  ),
  define(
    'cash_game',
    'sessao.abrir',
    'Abrir sessao',
    'Abrir uma sessao de cash game com contagem inicial',
  ),
  define(
    'cash_game',
    'sessao.fechar',
    'Fechar sessao',
    'Fechar a sessao e realizar a conferencia financeira',
    true,
  ),
  define(
    'cash_game',
    'mesas.gerenciar',
    'Gerenciar mesas',
    'Abrir, editar e fechar mesas de cash game',
  ),
  define('cash_game', 'jogador.sentar', 'Sentar jogador', 'Alocar e remover jogadores das mesas'),
  define('cash_game', 'fichas.comprar', 'Vender fichas', 'Registrar compra de fichas do jogador'),
  define(
    'cash_game',
    'fichas.devolver',
    'Devolver fichas',
    'Registrar devolucao de fichas e pagamento na saida',
  ),
  define(
    'cash_game',
    'fila.gerenciar',
    'Gerenciar fila',
    'Administrar a fila de espera e reservas',
  ),

  // ── Bar / Restaurante ─────────────────────────────────────────────────────
  define('bar', 'visualizar', 'Ver bar', 'Consultar produtos, comandas e estoque'),
  define(
    'bar',
    'produtos.gerenciar',
    'Gerenciar produtos',
    'Cadastrar e editar produtos e categorias',
  ),
  define(
    'bar',
    'estoque.gerenciar',
    'Gerenciar estoque',
    'Lancar entradas, perdas e ajustes de estoque',
  ),
  define('bar', 'comanda.abrir', 'Abrir comanda', 'Abrir uma comanda para jogador ou avulsa'),
  define('bar', 'comanda.lancar', 'Lancar item', 'Adicionar itens a uma comanda aberta'),
  define(
    'bar',
    'comanda.cancelar_item',
    'Cancelar item',
    'Remover um item ja lancado na comanda',
    true,
  ),
  define('bar', 'comanda.fechar', 'Fechar comanda', 'Fechar a comanda e registrar o pagamento'),

  // ── Financeiro ────────────────────────────────────────────────────────────
  define(
    'financeiro',
    'visualizar',
    'Ver financeiro',
    'Acessar o modulo financeiro e o extrato consolidado',
  ),
  define('financeiro', 'caixa.abrir', 'Abrir caixa', 'Abrir um caixa informando o valor inicial'),
  define(
    'financeiro',
    'caixa.fechar',
    'Fechar caixa',
    'Fechar o caixa e registrar a conferencia',
    true,
  ),
  define('financeiro', 'caixa.sangria', 'Fazer sangria', 'Retirar valores do caixa', true),
  define('financeiro', 'caixa.suprimento', 'Fazer suprimento', 'Adicionar valores ao caixa'),
  define(
    'financeiro',
    'caixa.gerenciar',
    'Gerenciar caixas',
    'Criar e configurar os caixas do clube',
  ),
  define(
    'financeiro',
    'lancamento.criar',
    'Criar lancamento',
    'Registrar entradas e saidas manuais',
  ),
  define(
    'financeiro',
    'lancamento.estornar',
    'Estornar lancamento',
    'Estornar um lancamento financeiro',
    true,
  ),
  define(
    'financeiro',
    'desconto.aplicar',
    'Aplicar desconto',
    'Conceder desconto em vendas e inscricoes',
    true,
  ),
  define(
    'financeiro',
    'formas_pagamento.gerenciar',
    'Gerenciar formas de pagamento',
    'Configurar as formas de pagamento aceitas',
  ),
  define(
    'financeiro',
    'centro_custo.gerenciar',
    'Gerenciar centros de custo',
    'Criar e editar centros de custo',
  ),
  define(
    'financeiro',
    'recorrentes.gerenciar',
    'Gerenciar recorrencias',
    'Configurar lancamentos recorrentes',
  ),

  // ── Ranking ───────────────────────────────────────────────────────────────
  define('ranking', 'visualizar', 'Ver ranking', 'Consultar temporadas e classificacoes'),
  define(
    'ranking',
    'gerenciar',
    'Gerenciar ranking',
    'Criar temporadas, regras de pontuacao e premiacoes',
  ),
  define(
    'ranking',
    'ajustar_pontos',
    'Ajustar pontos',
    'Corrigir manualmente a pontuacao de um jogador',
    true,
  ),

  // ── Tickets ───────────────────────────────────────────────────────────────
  define('tickets', 'visualizar', 'Ver tickets', 'Consultar tickets emitidos e seu historico'),
  define('tickets', 'emitir', 'Emitir ticket', 'Emitir tickets de satelite para jogadores'),
  define('tickets', 'transferir', 'Transferir ticket', 'Transferir um ticket entre jogadores'),
  define('tickets', 'cancelar', 'Cancelar ticket', 'Cancelar ou invalidar um ticket', true),

  // ── Jackpot ───────────────────────────────────────────────────────────────
  define('jackpot', 'visualizar', 'Ver jackpot', 'Consultar o valor acumulado e o historico'),
  define(
    'jackpot',
    'gerenciar',
    'Gerenciar jackpot',
    'Configurar regras e contribuicoes do jackpot',
  ),
  define(
    'jackpot',
    'pagar',
    'Pagar jackpot',
    'Registrar o pagamento de um jackpot a um jogador',
    true,
  ),

  // ── Relatorios ────────────────────────────────────────────────────────────
  define('relatorios', 'visualizar', 'Ver relatorios', 'Acessar os relatorios do sistema'),
  define('relatorios', 'exportar', 'Exportar relatorios', 'Exportar relatorios em PDF e Excel/CSV'),

  // ── Funcionarios ──────────────────────────────────────────────────────────
  define(
    'funcionarios',
    'visualizar',
    'Ver funcionarios',
    'Listar e consultar os funcionarios do clube',
  ),
  define(
    'funcionarios',
    'criar',
    'Cadastrar funcionario',
    'Criar um novo usuario de sistema',
    true,
  ),
  define(
    'funcionarios',
    'editar',
    'Editar funcionario',
    'Alterar os dados de um funcionario',
    true,
  ),
  define(
    'funcionarios',
    'suspender',
    'Suspender funcionario',
    'Suspender ou reativar o acesso de um funcionario',
    true,
  ),
  define(
    'funcionarios',
    'resetar_senha',
    'Resetar senha',
    'Forcar a redefinicao de senha de um funcionario',
    true,
  ),
  define(
    'funcionarios',
    'resetar_2fa',
    'Resetar 2FA',
    'Remover o 2FA de um funcionario para novo cadastro',
    true,
  ),

  // ── Permissoes ────────────────────────────────────────────────────────────
  define(
    'permissoes',
    'visualizar',
    'Ver permissoes',
    'Consultar grupos de permissao e seus acessos',
  ),
  define(
    'permissoes',
    'gerenciar',
    'Gerenciar permissoes',
    'Criar grupos e alterar permissoes de acesso',
    true,
  ),

  // ── Auditoria ─────────────────────────────────────────────────────────────
  define('auditoria', 'visualizar', 'Ver auditoria', 'Consultar o log de auditoria do sistema'),

  // ── Configuracoes ─────────────────────────────────────────────────────────
  define('configuracoes', 'visualizar', 'Ver configuracoes', 'Consultar as configuracoes do clube'),
  define(
    'configuracoes',
    'editar',
    'Editar configuracoes',
    'Alterar dados do clube e parametros gerais',
    true,
  ),
];

/** Todos os codigos de permissao existentes. */
export const PERMISSION_CODES = PERMISSIONS.map((p) => p.code);

/**
 * Codigo de permissao. Mantido como `string` de proposito: o catalogo cresce a cada fase
 * e a validacao real acontece em `isValidPermission` / no seed do banco.
 */
export type PermissionCode = string;

const permissionByCode = new Map(PERMISSIONS.map((p) => [p.code, p]));

export function getPermission(code: string): PermissionDefinition | undefined {
  return permissionByCode.get(code);
}

export function isValidPermission(code: string): boolean {
  return permissionByCode.has(code);
}

export function permissionsOfModule(module: PermissionModuleKey): PermissionDefinition[] {
  return PERMISSIONS.filter((p) => p.module === module);
}

/** Permissoes que exigem 2FA ativo para serem exercidas. */
export const SENSITIVE_PERMISSIONS = PERMISSIONS.filter((p) => p.sensitive).map((p) => p.code);

// ── Grupos de permissao pre-configurados ────────────────────────────────────

export interface DefaultPermissionGroup {
  slug: string;
  name: string;
  description: string;
  /** `'*'` concede todas as permissoes do catalogo. */
  permissions: '*' | string[];
  /** Exige 2FA no login para os membros deste grupo. */
  requiresTwoFactor: boolean;
  /** Perfil operacional padrao dos membros (usado para roteamento dos apps). */
  staffRole: StaffRole;
}

export const STAFF_ROLES = [
  'ADMIN',
  'MANAGER',
  'CASHIER',
  'TOURNAMENT_DIRECTOR',
  'FLOOR',
  'DEALER',
  'BAR_ATTENDANT',
] as const;

export type StaffRole = (typeof STAFF_ROLES)[number];

export const STAFF_ROLE_LABELS: Record<StaffRole, string> = {
  ADMIN: 'Administrador',
  MANAGER: 'Gerente',
  CASHIER: 'Caixa',
  TOURNAMENT_DIRECTOR: 'Diretor de Torneio',
  FLOOR: 'Supervisor de Sala',
  DEALER: 'Dealer',
  BAR_ATTENDANT: 'Atendente de Bar',
};

export const DEFAULT_PERMISSION_GROUPS: readonly DefaultPermissionGroup[] = [
  {
    slug: 'administrador',
    name: 'Administrador',
    description: 'Acesso irrestrito a todos os modulos e configuracoes do sistema.',
    permissions: '*',
    requiresTwoFactor: true,
    staffRole: 'ADMIN',
  },
  {
    slug: 'gerente',
    name: 'Gerente',
    description: 'Opera todos os modulos do dia a dia, sem alterar permissoes do sistema.',
    requiresTwoFactor: true,
    staffRole: 'MANAGER',
    permissions: [
      'dashboard:visualizar',
      'dashboard:ver_financeiro',
      ...permissionsOfModule('jogadores').map((p) => p.code),
      ...permissionsOfModule('torneios').map((p) => p.code),
      ...permissionsOfModule('cash_game').map((p) => p.code),
      ...permissionsOfModule('bar').map((p) => p.code),
      ...permissionsOfModule('financeiro').map((p) => p.code),
      ...permissionsOfModule('ranking').map((p) => p.code),
      ...permissionsOfModule('tickets').map((p) => p.code),
      ...permissionsOfModule('jackpot').map((p) => p.code),
      ...permissionsOfModule('relatorios').map((p) => p.code),
      'funcionarios:visualizar',
      'auditoria:visualizar',
      'configuracoes:visualizar',
    ],
  },
  {
    slug: 'caixa',
    name: 'Caixa',
    description: 'Atende o balcao: inscricoes, compra de fichas, comandas e movimentacao de caixa.',
    requiresTwoFactor: true,
    staffRole: 'CASHIER',
    permissions: [
      'dashboard:visualizar',
      'jogadores:visualizar',
      'jogadores:criar',
      'jogadores:editar',
      'jogadores:ver_extrato',
      'torneios:visualizar',
      'torneios:inscrever',
      'torneios:vender_item',
      'cash_game:visualizar',
      'cash_game:jogador.sentar',
      'cash_game:fichas.comprar',
      'cash_game:fichas.devolver',
      'cash_game:fila.gerenciar',
      'bar:visualizar',
      'bar:comanda.abrir',
      'bar:comanda.lancar',
      'bar:comanda.fechar',
      'financeiro:visualizar',
      'financeiro:caixa.abrir',
      'financeiro:caixa.fechar',
      'financeiro:caixa.suprimento',
      'financeiro:lancamento.criar',
      'tickets:visualizar',
      'tickets:emitir',
    ],
  },
  {
    slug: 'diretor-de-torneio',
    name: 'Diretor de Torneio',
    description: 'Comanda a operacao dos torneios: mesas, blinds, eliminacoes e premiacao.',
    requiresTwoFactor: true,
    staffRole: 'TOURNAMENT_DIRECTOR',
    permissions: [
      'dashboard:visualizar',
      'jogadores:visualizar',
      ...permissionsOfModule('torneios').map((p) => p.code),
      'cash_game:visualizar',
      'ranking:visualizar',
      'tickets:visualizar',
      'tickets:emitir',
      'jackpot:visualizar',
      'relatorios:visualizar',
    ],
  },
  {
    slug: 'dealer',
    name: 'Dealer',
    description: 'Acesso operacional na mesa: consulta e registro de eliminacoes.',
    requiresTwoFactor: false,
    staffRole: 'DEALER',
    permissions: [
      'torneios:visualizar',
      'torneios:eliminar',
      'cash_game:visualizar',
      'jogadores:visualizar',
      'jackpot:visualizar',
    ],
  },
  {
    slug: 'atendente-de-bar',
    name: 'Atendente de Bar',
    description: 'Lanca pedidos e fecha comandas do bar/restaurante.',
    requiresTwoFactor: false,
    staffRole: 'BAR_ATTENDANT',
    permissions: [
      'jogadores:visualizar',
      'bar:visualizar',
      'bar:comanda.abrir',
      'bar:comanda.lancar',
      'bar:comanda.fechar',
      'bar:estoque.gerenciar',
    ],
  },
];

/**
 * Resolve as permissoes efetivas de um usuario.
 *
 * Ordem de precedencia (da menor para a maior):
 *  1. uniao das permissoes de todos os grupos do usuario;
 *  2. overrides individuais com efeito ALLOW;
 *  3. overrides individuais com efeito DENY (sempre vencem).
 *
 * Um super administrador recebe todo o catalogo, sem excecao.
 */
export function resolveEffectivePermissions(input: {
  isSuperAdmin?: boolean;
  groupPermissions: string[][];
  allowOverrides?: string[];
  denyOverrides?: string[];
}): Set<string> {
  if (input.isSuperAdmin) {
    return new Set(PERMISSION_CODES);
  }

  const effective = new Set<string>();
  for (const group of input.groupPermissions) {
    for (const code of group) effective.add(code);
  }
  for (const code of input.allowOverrides ?? []) effective.add(code);
  for (const code of input.denyOverrides ?? []) effective.delete(code);

  return effective;
}

/** Verifica se o conjunto de permissoes atende ao requisito informado. */
export function hasPermission(
  granted: Set<string> | string[],
  required: string | string[],
  mode: 'all' | 'any' = 'all',
): boolean {
  const set = granted instanceof Set ? granted : new Set(granted);
  const list = Array.isArray(required) ? required : [required];
  if (list.length === 0) return true;
  return mode === 'any' ? list.some((c) => set.has(c)) : list.every((c) => set.has(c));
}
