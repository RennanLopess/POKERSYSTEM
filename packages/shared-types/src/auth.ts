import type { StaffRole } from './permissions.js';
import type { UserStatus } from './enums.js';

/** Contratos do fluxo de autenticacao, compartilhados entre API e painel. */

export interface LoginRequest {
  /** E-mail ou nome de usuario. */
  identifier: string;
  password: string;
  /** Codigo TOTP de 6 digitos, quando o usuario ja tem 2FA ativo. */
  twoFactorCode?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  /** Segundos ate a expiracao do access token. */
  expiresIn: number;
  tokenType: 'Bearer';
}

export interface AuthenticatedUser {
  id: string;
  clubId: string;
  name: string;
  email: string;
  username: string;
  staffRole: StaffRole;
  status: UserStatus;
  avatarUrl: string | null;
  isSuperAdmin: boolean;
  twoFactorEnabled: boolean;
  mustChangePassword: boolean;
  permissions: string[];
  groups: Array<{ id: string; name: string; slug: string }>;
  lastLoginAt: string | null;
}

export type LoginResponse =
  | ({ status: 'AUTHENTICATED'; user: AuthenticatedUser } & AuthTokens)
  /** Senha correta, mas falta o codigo TOTP. Reenviar o login com `twoFactorCode`. */
  | { status: 'TWO_FACTOR_REQUIRED'; challengeToken: string }
  /** Grupo exige 2FA e o usuario ainda nao cadastrou: seguir para o setup. */
  | { status: 'TWO_FACTOR_SETUP_REQUIRED'; challengeToken: string };

export interface TwoFactorChallengeRequest {
  challengeToken: string;
  code: string;
}

export interface TwoFactorSetupResponse {
  /** Segredo base32 - exibido apenas uma vez, para entrada manual no autenticador. */
  secret: string;
  /** URI `otpauth://` para gerar o QR Code. */
  otpauthUrl: string;
  /** QR Code ja renderizado como data URL PNG. */
  qrCodeDataUrl: string;
}

export interface TwoFactorEnableRequest {
  code: string;
}

export interface TwoFactorEnableResponse {
  /** Codigos de recuperacao de uso unico. Exibidos somente nesta resposta. */
  recoveryCodes: string[];
}

export interface RefreshRequest {
  refreshToken: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

/** Payload do access token JWT. */
export interface AccessTokenPayload {
  sub: string;
  clubId: string;
  username: string;
  staffRole: StaffRole;
  /**
   * Versao das permissoes do usuario no momento da emissao. Se o valor no banco mudar,
   * o token perde validade para acoes protegidas - e como revogamos acesso na hora.
   */
  pv: number;
  typ: 'access';
}

export interface RefreshTokenPayload {
  sub: string;
  /** Identificador do registro `RefreshToken`, usado para rotacao. */
  jti: string;
  typ: 'refresh';
}

/** Payload do token temporario emitido entre a etapa de senha e a de 2FA. */
export interface ChallengeTokenPayload {
  sub: string;
  typ: 'challenge';
  purpose: 'TWO_FACTOR_VERIFY' | 'TWO_FACTOR_SETUP';
}

export const PASSWORD_MIN_LENGTH = 10;

/**
 * Politica de senha do sistema. Retorna a lista de problemas encontrados
 * (vazia quando a senha e valida). Usada na API e replicada no formulario do painel.
 */
export function validatePasswordStrength(password: string): string[] {
  const problems: string[] = [];
  if (password.length < PASSWORD_MIN_LENGTH) {
    problems.push(`A senha deve ter no minimo ${PASSWORD_MIN_LENGTH} caracteres.`);
  }
  if (!/[a-z]/.test(password)) problems.push('A senha deve conter ao menos uma letra minuscula.');
  if (!/[A-Z]/.test(password)) problems.push('A senha deve conter ao menos uma letra maiuscula.');
  if (!/[0-9]/.test(password)) problems.push('A senha deve conter ao menos um numero.');
  if (!/[^a-zA-Z0-9]/.test(password)) {
    problems.push('A senha deve conter ao menos um caractere especial.');
  }
  return problems;
}
