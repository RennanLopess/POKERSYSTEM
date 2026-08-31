/**
 * Enums do dominio espelhados do schema Prisma.
 *
 * Sao declarados aqui como objetos `as const` (e nao importados de `@prisma/client`)
 * para que os apps de frontend possam usa-los sem carregar o cliente do banco.
 * O schema Prisma e a fonte de verdade; qualquer mudanca la deve refletir aqui.
 */

function labels<T extends Record<string, string>>(map: T): T {
  return map;
}

// ── Usuarios e seguranca ────────────────────────────────────────────────────

export const UserStatus = {
  ACTIVE: 'ACTIVE',
  SUSPENDED: 'SUSPENDED',
  DISABLED: 'DISABLED',
} as const;
export type UserStatus = (typeof UserStatus)[keyof typeof UserStatus];

export const USER_STATUS_LABELS = labels({
  ACTIVE: 'Ativo',
  SUSPENDED: 'Suspenso',
  DISABLED: 'Desativado',
});

export const PermissionEffect = { ALLOW: 'ALLOW', DENY: 'DENY' } as const;
export type PermissionEffect = (typeof PermissionEffect)[keyof typeof PermissionEffect];

// ── Jogadores ───────────────────────────────────────────────────────────────

export const PlayerStatus = {
  PENDING_APPROVAL: 'PENDING_APPROVAL',
  ACTIVE: 'ACTIVE',
  BLOCKED: 'BLOCKED',
  INACTIVE: 'INACTIVE',
  ANONYMIZED: 'ANONYMIZED',
} as const;
export type PlayerStatus = (typeof PlayerStatus)[keyof typeof PlayerStatus];

export const PLAYER_STATUS_LABELS = labels({
  PENDING_APPROVAL: 'Aguardando aprovacao',
  ACTIVE: 'Ativo',
  BLOCKED: 'Bloqueado',
  INACTIVE: 'Inativo',
  ANONYMIZED: 'Anonimizado',
});

export const RegistrationSource = { STAFF: 'STAFF', STACKID: 'STACKID', IMPORT: 'IMPORT' } as const;
export type RegistrationSource = (typeof RegistrationSource)[keyof typeof RegistrationSource];

export const AlertSeverity = { INFO: 'INFO', WARNING: 'WARNING', CRITICAL: 'CRITICAL' } as const;
export type AlertSeverity = (typeof AlertSeverity)[keyof typeof AlertSeverity];

export const LedgerEntryType = {
  DEPOSIT: 'DEPOSIT',
  WITHDRAWAL: 'WITHDRAWAL',
  TOURNAMENT_BUYIN: 'TOURNAMENT_BUYIN',
  TOURNAMENT_PRIZE: 'TOURNAMENT_PRIZE',
  TOURNAMENT_REFUND: 'TOURNAMENT_REFUND',
  CASH_GAME_BUYIN: 'CASH_GAME_BUYIN',
  CASH_GAME_CASHOUT: 'CASH_GAME_CASHOUT',
  BAR_CONSUMPTION: 'BAR_CONSUMPTION',
  TICKET_ISSUE: 'TICKET_ISSUE',
  TICKET_USE: 'TICKET_USE',
  JACKPOT_PRIZE: 'JACKPOT_PRIZE',
  RANKING_PRIZE: 'RANKING_PRIZE',
  MANUAL_ADJUSTMENT: 'MANUAL_ADJUSTMENT',
  REVERSAL: 'REVERSAL',
} as const;
export type LedgerEntryType = (typeof LedgerEntryType)[keyof typeof LedgerEntryType];

export const LedgerDirection = { CREDIT: 'CREDIT', DEBIT: 'DEBIT' } as const;
export type LedgerDirection = (typeof LedgerDirection)[keyof typeof LedgerDirection];

// ── Financeiro ──────────────────────────────────────────────────────────────

export const CashRegisterType = {
  TOURNAMENT: 'TOURNAMENT',
  CASH_GAME: 'CASH_GAME',
  BAR: 'BAR',
  GENERAL: 'GENERAL',
  MOBILE: 'MOBILE',
} as const;
export type CashRegisterType = (typeof CashRegisterType)[keyof typeof CashRegisterType];

export const CashRegisterSessionStatus = { OPEN: 'OPEN', CLOSED: 'CLOSED' } as const;
export type CashRegisterSessionStatus =
  (typeof CashRegisterSessionStatus)[keyof typeof CashRegisterSessionStatus];

export const PaymentMethodKind = {
  CASH: 'CASH',
  DEBIT_CARD: 'DEBIT_CARD',
  CREDIT_CARD: 'CREDIT_CARD',
  PIX: 'PIX',
  BANK_TRANSFER: 'BANK_TRANSFER',
  INTERNAL_CREDIT: 'INTERNAL_CREDIT',
  TICKET: 'TICKET',
  COURTESY: 'COURTESY',
} as const;
export type PaymentMethodKind = (typeof PaymentMethodKind)[keyof typeof PaymentMethodKind];

export const PAYMENT_METHOD_KIND_LABELS = labels({
  CASH: 'Dinheiro',
  DEBIT_CARD: 'Cartao de debito',
  CREDIT_CARD: 'Cartao de credito',
  PIX: 'Pix',
  BANK_TRANSFER: 'Transferencia',
  INTERNAL_CREDIT: 'Credito interno',
  TICKET: 'Ticket',
  COURTESY: 'Cortesia',
});

export const CostCenterKind = {
  TOURNAMENT: 'TOURNAMENT',
  CASH_GAME: 'CASH_GAME',
  BAR: 'BAR',
  ADMIN: 'ADMIN',
  MARKETING: 'MARKETING',
  OTHER: 'OTHER',
} as const;
export type CostCenterKind = (typeof CostCenterKind)[keyof typeof CostCenterKind];

export const TransactionDirection = { IN: 'IN', OUT: 'OUT' } as const;
export type TransactionDirection = (typeof TransactionDirection)[keyof typeof TransactionDirection];

export const TransactionStatus = {
  PENDING: 'PENDING',
  CONFIRMED: 'CONFIRMED',
  CANCELLED: 'CANCELLED',
  REVERSED: 'REVERSED',
} as const;
export type TransactionStatus = (typeof TransactionStatus)[keyof typeof TransactionStatus];

export const TransactionCategory = {
  TOURNAMENT_ENTRY: 'TOURNAMENT_ENTRY',
  TOURNAMENT_PRIZE: 'TOURNAMENT_PRIZE',
  CASH_GAME_BUYIN: 'CASH_GAME_BUYIN',
  CASH_GAME_CASHOUT: 'CASH_GAME_CASHOUT',
  BAR_SALE: 'BAR_SALE',
  PLAYER_DEPOSIT: 'PLAYER_DEPOSIT',
  PLAYER_WITHDRAWAL: 'PLAYER_WITHDRAWAL',
  RAKE: 'RAKE',
  JACKPOT: 'JACKPOT',
  CASH_IN: 'CASH_IN',
  CASH_OUT: 'CASH_OUT',
  EXPENSE: 'EXPENSE',
  REVENUE: 'REVENUE',
  OTHER: 'OTHER',
} as const;
export type TransactionCategory = (typeof TransactionCategory)[keyof typeof TransactionCategory];

export const RecurrenceFrequency = {
  DAILY: 'DAILY',
  WEEKLY: 'WEEKLY',
  MONTHLY: 'MONTHLY',
  YEARLY: 'YEARLY',
} as const;
export type RecurrenceFrequency = (typeof RecurrenceFrequency)[keyof typeof RecurrenceFrequency];

export const PaymentIntentStatus = {
  PENDING: 'PENDING',
  PAID: 'PAID',
  EXPIRED: 'EXPIRED',
  CANCELLED: 'CANCELLED',
  FAILED: 'FAILED',
} as const;
export type PaymentIntentStatus = (typeof PaymentIntentStatus)[keyof typeof PaymentIntentStatus];

// ── Torneios ────────────────────────────────────────────────────────────────

export const TournamentType = {
  SINGLE: 'SINGLE',
  MULTI_DAY: 'MULTI_DAY',
  SATELLITE: 'SATELLITE',
  FREEROLL: 'FREEROLL',
} as const;
export type TournamentType = (typeof TournamentType)[keyof typeof TournamentType];

export const TournamentStatus = {
  DRAFT: 'DRAFT',
  SCHEDULED: 'SCHEDULED',
  REGISTERING: 'REGISTERING',
  RUNNING: 'RUNNING',
  PAUSED: 'PAUSED',
  FINAL_TABLE: 'FINAL_TABLE',
  FINISHED: 'FINISHED',
  CANCELLED: 'CANCELLED',
} as const;
export type TournamentStatus = (typeof TournamentStatus)[keyof typeof TournamentStatus];

export const TOURNAMENT_STATUS_LABELS = labels({
  DRAFT: 'Rascunho',
  SCHEDULED: 'Programado',
  REGISTERING: 'Inscricoes abertas',
  RUNNING: 'Em andamento',
  PAUSED: 'Pausado',
  FINAL_TABLE: 'Mesa final',
  FINISHED: 'Encerrado',
  CANCELLED: 'Cancelado',
});

export const TournamentItemKind = {
  BUYIN: 'BUYIN',
  REBUY: 'REBUY',
  REENTRY: 'REENTRY',
  ADDON: 'ADDON',
  BOUNTY: 'BOUNTY',
  STAFF_FEE: 'STAFF_FEE',
} as const;
export type TournamentItemKind = (typeof TournamentItemKind)[keyof typeof TournamentItemKind];

export const TOURNAMENT_ITEM_KIND_LABELS = labels({
  BUYIN: 'Buy-in',
  REBUY: 'Rebuy',
  REENTRY: 'Reentrada',
  ADDON: 'Add-on',
  BOUNTY: 'Bounty',
  STAFF_FEE: 'Taxa de staff',
});

export const EntryStatus = {
  REGISTERED: 'REGISTERED',
  ACTIVE: 'ACTIVE',
  ELIMINATED: 'ELIMINATED',
  ADVANCED: 'ADVANCED',
  CANCELLED: 'CANCELLED',
} as const;
export type EntryStatus = (typeof EntryStatus)[keyof typeof EntryStatus];

export const TableStatus = { OPEN: 'OPEN', BROKEN: 'BROKEN', FINAL: 'FINAL' } as const;
export type TableStatus = (typeof TableStatus)[keyof typeof TableStatus];

export const ClockAction = {
  START: 'START',
  PAUSE: 'PAUSE',
  RESUME: 'RESUME',
  NEXT_LEVEL: 'NEXT_LEVEL',
  PREVIOUS_LEVEL: 'PREVIOUS_LEVEL',
  GOTO_LEVEL: 'GOTO_LEVEL',
  ADD_TIME: 'ADD_TIME',
} as const;
export type ClockAction = (typeof ClockAction)[keyof typeof ClockAction];

// ── Cash game ───────────────────────────────────────────────────────────────

export const CashGameType = {
  NLHE: 'NLHE',
  PLO4: 'PLO4',
  PLO5: 'PLO5',
  PLO6: 'PLO6',
  LHE: 'LHE',
  DEALERS_CHOICE: 'DEALERS_CHOICE',
  MIXED: 'MIXED',
} as const;
export type CashGameType = (typeof CashGameType)[keyof typeof CashGameType];

export const CASH_GAME_TYPE_LABELS = labels({
  NLHE: "Texas Hold'em (NL)",
  PLO4: 'Omaha 4 (PL)',
  PLO5: 'Omaha 5 (PL)',
  PLO6: 'Omaha 6 (PL)',
  LHE: "Texas Hold'em (Limit)",
  DEALERS_CHOICE: "Dealer's Choice",
  MIXED: 'Mixed Games',
});

export const SessionStatus = { OPEN: 'OPEN', CLOSED: 'CLOSED' } as const;
export type SessionStatus = (typeof SessionStatus)[keyof typeof SessionStatus];

export const PlayerSessionStatus = {
  SEATED: 'SEATED',
  AWAY: 'AWAY',
  LEFT: 'LEFT',
} as const;
export type PlayerSessionStatus = (typeof PlayerSessionStatus)[keyof typeof PlayerSessionStatus];

export const ChipTransactionKind = {
  BUY_IN: 'BUY_IN',
  REBUY: 'REBUY',
  CASH_OUT: 'CASH_OUT',
  TABLE_TRANSFER: 'TABLE_TRANSFER',
  ADJUSTMENT: 'ADJUSTMENT',
} as const;
export type ChipTransactionKind = (typeof ChipTransactionKind)[keyof typeof ChipTransactionKind];

export const WaitlistStatus = {
  WAITING: 'WAITING',
  CALLED: 'CALLED',
  SEATED: 'SEATED',
  CANCELLED: 'CANCELLED',
  NO_SHOW: 'NO_SHOW',
} as const;
export type WaitlistStatus = (typeof WaitlistStatus)[keyof typeof WaitlistStatus];

export const RakeType = { PERCENT: 'PERCENT', TIME: 'TIME', NONE: 'NONE' } as const;
export type RakeType = (typeof RakeType)[keyof typeof RakeType];

// ── Bar ─────────────────────────────────────────────────────────────────────

export const StockMovementKind = {
  IN: 'IN',
  OUT: 'OUT',
  ADJUSTMENT: 'ADJUSTMENT',
  LOSS: 'LOSS',
  RETURN: 'RETURN',
} as const;
export type StockMovementKind = (typeof StockMovementKind)[keyof typeof StockMovementKind];

export const OrderStatus = {
  OPEN: 'OPEN',
  CLOSED: 'CLOSED',
  CANCELLED: 'CANCELLED',
} as const;
export type OrderStatus = (typeof OrderStatus)[keyof typeof OrderStatus];

// ── Ranking ─────────────────────────────────────────────────────────────────

export const RankingRuleKind = {
  FIXED_TABLE: 'FIXED_TABLE',
  DEFAULT_FORMULA: 'DEFAULT_FORMULA',
  CUSTOM_FORMULA: 'CUSTOM_FORMULA',
} as const;
export type RankingRuleKind = (typeof RankingRuleKind)[keyof typeof RankingRuleKind];

export const SeasonStatus = {
  DRAFT: 'DRAFT',
  ACTIVE: 'ACTIVE',
  FINISHED: 'FINISHED',
} as const;
export type SeasonStatus = (typeof SeasonStatus)[keyof typeof SeasonStatus];

// ── Tickets ─────────────────────────────────────────────────────────────────

export const TicketStatus = {
  AVAILABLE: 'AVAILABLE',
  USED: 'USED',
  EXPIRED: 'EXPIRED',
  CANCELLED: 'CANCELLED',
} as const;
export type TicketStatus = (typeof TicketStatus)[keyof typeof TicketStatus];

// ── Jackpot ─────────────────────────────────────────────────────────────────

export const JackpotScope = {
  TOURNAMENT: 'TOURNAMENT',
  CASH_GAME: 'CASH_GAME',
  BOTH: 'BOTH',
} as const;
export type JackpotScope = (typeof JackpotScope)[keyof typeof JackpotScope];
