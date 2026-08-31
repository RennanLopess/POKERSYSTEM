/** Contratos de transporte compartilhados entre a API e os apps. */

/** Formato unico de erro devolvido pela API (ver `AllExceptionsFilter` no backend). */
export interface ApiErrorBody {
  statusCode: number;
  /** Codigo estavel para o frontend tratar o caso (ex.: `TWO_FACTOR_REQUIRED`). */
  code: string;
  /** Mensagem pronta para exibir ao usuario, em portugues. */
  message: string;
  /** Erros de validacao por campo. */
  details?: Record<string, string[]>;
  path: string;
  timestamp: string;
  /** Identificador da requisicao, util para cruzar com o log de auditoria. */
  requestId?: string;
}

export interface PaginationQuery {
  page?: number;
  perPage?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  search?: string;
}

export interface PaginatedResult<T> {
  data: T[];
  meta: {
    page: number;
    perPage: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
  };
}

export const DEFAULT_PAGE_SIZE = 25;
export const MAX_PAGE_SIZE = 200;

/** Codigos de erro estaveis usados pelo frontend para decidir o fluxo. */
export const ApiErrorCode = {
  VALIDATION_FAILED: 'VALIDATION_FAILED',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  RATE_LIMITED: 'RATE_LIMITED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',

  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  ACCOUNT_LOCKED: 'ACCOUNT_LOCKED',
  ACCOUNT_SUSPENDED: 'ACCOUNT_SUSPENDED',
  TWO_FACTOR_REQUIRED: 'TWO_FACTOR_REQUIRED',
  TWO_FACTOR_SETUP_REQUIRED: 'TWO_FACTOR_SETUP_REQUIRED',
  TWO_FACTOR_INVALID: 'TWO_FACTOR_INVALID',
  REFRESH_TOKEN_INVALID: 'REFRESH_TOKEN_INVALID',
  PASSWORD_CHANGE_REQUIRED: 'PASSWORD_CHANGE_REQUIRED',

  INSUFFICIENT_BALANCE: 'INSUFFICIENT_BALANCE',
  CREDIT_LIMIT_EXCEEDED: 'CREDIT_LIMIT_EXCEEDED',
  CASH_REGISTER_CLOSED: 'CASH_REGISTER_CLOSED',
  LATE_REGISTRATION_CLOSED: 'LATE_REGISTRATION_CLOSED',
} as const;
export type ApiErrorCode = (typeof ApiErrorCode)[keyof typeof ApiErrorCode];
