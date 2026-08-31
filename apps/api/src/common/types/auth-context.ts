import type { StaffRole } from '@stackhouse/shared-types';

/** Identidade do funcionario autenticado, anexada a requisicao pelo guard. */
export interface AuthContext {
  userId: string;
  clubId: string;
  username: string;
  staffRole: StaffRole;
  isSuperAdmin: boolean;
  twoFactorEnabled: boolean;
  /** Permissoes efetivas ja resolvidas (grupos + overrides). */
  permissions: string[];
}

/** Dados da requisicao usados no registro de auditoria. */
export interface RequestMetadata {
  ipAddress: string | null;
  userAgent: string | null;
  requestId: string | null;
}
