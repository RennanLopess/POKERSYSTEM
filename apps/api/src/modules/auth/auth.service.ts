import { Injectable, Logger } from '@nestjs/common';
import { UserStatus, type User } from '@prisma/client';
import {
  ApiErrorCode,
  validatePasswordStrength,
  type AuthTokens,
  type AuthenticatedUser,
  type LoginResponse,
  type TwoFactorEnableResponse,
  type TwoFactorSetupResponse,
} from '@stackhouse/shared-types';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { FieldCryptoService } from '../../infra/crypto/field-crypto.service';
import { PasswordService } from '../../infra/crypto/password.service';
import { AppConfigService } from '../../config/app-config.service';
import { BusinessException } from '../../common/exceptions/business.exception';
import type { RequestMetadata } from '../../common/types/auth-context';
import { AuditAction, AuditService } from '../audit/audit.service';
import { PermissionsService, type UserSnapshot } from '../permissions/permissions.service';
import { TokenService } from './token.service';
import { TwoFactorService } from './two-factor.service';

type RequestCtx = Partial<RequestMetadata>;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  /**
   * Hash descartavel usado quando o usuario informado nao existe.
   *
   * Sem ele, um login com usuario inexistente responderia bem mais rapido que um
   * com senha errada — o que permitiria descobrir quais contas existem apenas
   * medindo o tempo de resposta. Gerado sob demanda e reaproveitado.
   */
  private decoyHash: Promise<string> | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordService,
    private readonly crypto: FieldCryptoService,
    private readonly tokens: TokenService,
    private readonly twoFactor: TwoFactorService,
    private readonly permissions: PermissionsService,
    private readonly audit: AuditService,
    private readonly config: AppConfigService,
  ) {}

  // ── Login ─────────────────────────────────────────────────────────────────

  /**
   * Autentica um funcionario.
   *
   * O fluxo tem ate duas etapas. A primeira valida senha; se o perfil exigir 2FA,
   * devolve um `challengeToken` de vida curta em vez dos tokens de sessao. A
   * segunda etapa (`verifyTwoFactor`) troca esse desafio pelos tokens definitivos.
   *
   * Mensagens de erro sao propositalmente genericas: nao revelamos se o problema
   * foi o usuario inexistente ou a senha errada.
   */
  async login(
    identifier: string,
    password: string,
    twoFactorCode: string | undefined,
    ctx: RequestCtx,
  ): Promise<LoginResponse> {
    const user = await this.findByIdentifier(identifier);

    if (!user) {
      await this.burnTime(password);
      throw this.invalidCredentials();
    }

    this.assertNotLocked(user, ctx);
    this.assertUsable(user);

    const passwordValid = await this.passwords.verify(user.passwordHash, password);
    if (!passwordValid) {
      await this.registerFailedAttempt(user, ctx);
      throw this.invalidCredentials();
    }

    const snapshot = await this.permissions.buildSnapshot(user.id);
    if (!snapshot) throw this.invalidCredentials();

    // 2FA obrigatorio mas ainda nao cadastrado: manda para o setup.
    if (snapshot.requiresTwoFactor && !user.twoFactorEnabled) {
      await this.clearFailedAttempts(user.id);
      return {
        status: 'TWO_FACTOR_SETUP_REQUIRED',
        challengeToken: await this.tokens.signChallengeToken(user.id, 'TWO_FACTOR_SETUP'),
      };
    }

    if (user.twoFactorEnabled) {
      if (!twoFactorCode) {
        await this.clearFailedAttempts(user.id);
        return {
          status: 'TWO_FACTOR_REQUIRED',
          challengeToken: await this.tokens.signChallengeToken(user.id, 'TWO_FACTOR_VERIFY'),
        };
      }

      await this.consumeTwoFactorCode(user, twoFactorCode, ctx);
    }

    return this.completeLogin(user, snapshot, ctx);
  }

  /** Segunda etapa do login: troca o desafio pelos tokens de sessao. */
  async verifyTwoFactor(
    challengeToken: string,
    code: string,
    ctx: RequestCtx,
  ): Promise<LoginResponse> {
    const payload = await this.tokens.verifyChallengeToken(challengeToken);
    if (payload.purpose !== 'TWO_FACTOR_VERIFY') {
      throw BusinessException.unauthorized(
        ApiErrorCode.UNAUTHORIZED,
        'Este token nao serve para verificacao de codigo. Refaca o login.',
      );
    }

    const user = await this.prisma.user.findFirst({
      where: { id: payload.sub, deletedAt: null },
    });
    if (!user || !user.twoFactorEnabled) throw this.invalidCredentials();

    this.assertNotLocked(user, ctx);
    this.assertUsable(user);

    await this.consumeTwoFactorCode(user, code, ctx);

    const snapshot = await this.permissions.buildSnapshot(user.id);
    if (!snapshot) throw this.invalidCredentials();

    return this.completeLogin(user, snapshot, ctx);
  }

  private async completeLogin(
    user: User,
    snapshot: UserSnapshot,
    ctx: RequestCtx,
  ): Promise<LoginResponse> {
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        lastLoginAt: new Date(),
        lastLoginIp: ctx.ipAddress ?? null,
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    });

    await this.permissions.invalidate(user.id);
    const fresh = (await this.permissions.getSnapshot(user.id)) ?? snapshot;

    const tokens = await this.issueTokens(fresh, ctx);

    await this.audit.record({
      clubId: user.clubId,
      userId: user.id,
      action: AuditAction.LOGIN_SUCCESS,
      entity: 'User',
      entityId: user.id,
      metadata: { twoFactorUsed: user.twoFactorEnabled },
      request: ctx,
    });

    return {
      status: 'AUTHENTICATED',
      user: this.toAuthenticatedUser(user, fresh),
      ...tokens,
    };
  }

  // ── Tokens ────────────────────────────────────────────────────────────────

  private async issueTokens(snapshot: UserSnapshot, ctx: RequestCtx): Promise<AuthTokens> {
    const accessToken = await this.tokens.signAccessToken(snapshot);

    const record = await this.prisma.refreshToken.create({
      data: {
        userId: snapshot.userId,
        // Substituido logo abaixo pelo hash do token real; o valor precisa ser
        // unico ja na criacao porque a coluna tem restricao de unicidade.
        tokenHash: `pending:${this.crypto.randomToken(16)}`,
        expiresAt: new Date(Date.now() + this.tokens.refreshTokenTtlSeconds * 1000),
        ipAddress: ctx.ipAddress ?? null,
        userAgent: ctx.userAgent ?? null,
      },
    });

    const refreshToken = await this.tokens.signRefreshToken(snapshot.userId, record.id);

    await this.prisma.refreshToken.update({
      where: { id: record.id },
      data: { tokenHash: this.crypto.hashToken(refreshToken) },
    });

    return {
      accessToken,
      refreshToken,
      expiresIn: this.tokens.accessTokenTtlSeconds,
      tokenType: 'Bearer',
    };
  }

  /**
   * Rotaciona o refresh token.
   *
   * Cada refresh gera um token novo e revoga o anterior. Se um token ja
   * rotacionado for apresentado de novo, tratamos como indicio de roubo e
   * revogamos TODAS as sessoes do usuario.
   */
  async refresh(refreshToken: string, ctx: RequestCtx): Promise<AuthTokens> {
    const payload = await this.tokens.verifyRefreshToken(refreshToken);
    const tokenHash = this.crypto.hashToken(refreshToken);

    const stored = await this.prisma.refreshToken.findUnique({ where: { id: payload.jti } });

    if (!stored || stored.userId !== payload.sub) {
      throw BusinessException.unauthorized(
        ApiErrorCode.REFRESH_TOKEN_INVALID,
        'Sessao invalida. Faca login novamente.',
      );
    }

    if (stored.revokedAt || !this.crypto.safeCompare(stored.tokenHash, tokenHash)) {
      await this.revokeAllSessions(payload.sub, 'Reuso de refresh token detectado');

      const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
      if (user) {
        await this.audit.record({
          clubId: user.clubId,
          userId: user.id,
          action: AuditAction.TOKEN_REUSE_DETECTED,
          entity: 'RefreshToken',
          entityId: stored.id,
          request: ctx,
        });
      }
      this.logger.warn(`Reuso de refresh token detectado para o usuario ${payload.sub}`);

      throw BusinessException.unauthorized(
        ApiErrorCode.REFRESH_TOKEN_INVALID,
        'Sua sessao foi encerrada por seguranca. Faca login novamente.',
      );
    }

    if (stored.expiresAt.getTime() <= Date.now()) {
      throw BusinessException.unauthorized(
        ApiErrorCode.REFRESH_TOKEN_INVALID,
        'Sua sessao expirou. Faca login novamente.',
      );
    }

    const snapshot = await this.permissions.getSnapshot(payload.sub);
    if (!snapshot || snapshot.status !== UserStatus.ACTIVE) {
      throw BusinessException.unauthorized(
        ApiErrorCode.ACCOUNT_SUSPENDED,
        'Este acesso nao esta mais ativo. Procure um administrador.',
      );
    }

    const tokens = await this.issueTokens(snapshot, ctx);
    const newTokenId = (await this.tokens.verifyRefreshToken(tokens.refreshToken)).jti;

    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date(), revokedReason: 'Rotacionado', replacedById: newTokenId },
    });

    await this.audit.record({
      clubId: snapshot.clubId,
      userId: snapshot.userId,
      action: AuditAction.TOKEN_REFRESH,
      entity: 'RefreshToken',
      entityId: newTokenId,
      request: ctx,
    });

    return tokens;
  }

  async logout(refreshToken: string, ctx: RequestCtx): Promise<void> {
    let payload;
    try {
      payload = await this.tokens.verifyRefreshToken(refreshToken);
    } catch {
      // Logout e idempotente: token invalido ou expirado nao e erro para o usuario.
      return;
    }

    await this.prisma.refreshToken.updateMany({
      where: { id: payload.jti, userId: payload.sub, revokedAt: null },
      data: { revokedAt: new Date(), revokedReason: 'Logout' },
    });

    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (user) {
      await this.audit.record({
        clubId: user.clubId,
        userId: user.id,
        action: AuditAction.LOGOUT,
        request: ctx,
      });
    }
  }

  async revokeAllSessions(userId: string, reason: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date(), revokedReason: reason },
    });
  }

  async logoutAll(userId: string, clubId: string, ctx: RequestCtx): Promise<void> {
    await this.revokeAllSessions(userId, 'Encerramento de todas as sessoes pelo usuario');
    await this.audit.record({
      clubId,
      userId,
      action: AuditAction.LOGOUT_ALL,
      request: ctx,
    });
  }

  // ── 2FA ───────────────────────────────────────────────────────────────────

  /**
   * Gera um segredo TOTP e o QR Code correspondente.
   *
   * O segredo ja e gravado (cifrado) mas com `twoFactorEnabled = false`: so passa
   * a valer depois que o usuario confirma um codigo em `enableTwoFactor`. Isso
   * evita travar a conta de quem fecha a tela antes de escanear o QR.
   */
  async setupTwoFactor(userId: string): Promise<TwoFactorSetupResponse> {
    const user = await this.prisma.user.findFirst({ where: { id: userId, deletedAt: null } });
    if (!user) throw BusinessException.notFound('Funcionario');

    if (user.twoFactorEnabled) {
      throw BusinessException.conflict(
        'O segundo fator ja esta ativo nesta conta. Desative antes de cadastrar outro dispositivo.',
      );
    }

    const secret = this.twoFactor.generateSecret();
    const otpauthUrl = this.twoFactor.buildOtpauthUrl(secret, user.email);
    const qrCodeDataUrl = await this.twoFactor.buildQrCodeDataUrl(otpauthUrl);

    await this.prisma.user.update({
      where: { id: user.id },
      data: { twoFactorSecret: this.twoFactor.encryptSecret(secret) },
    });

    await this.audit.record({
      clubId: user.clubId,
      userId: user.id,
      action: AuditAction.TWO_FACTOR_SETUP_STARTED,
      entity: 'User',
      entityId: user.id,
    });

    return { secret, otpauthUrl, qrCodeDataUrl };
  }

  async enableTwoFactor(
    userId: string,
    code: string,
    ctx: RequestCtx,
  ): Promise<TwoFactorEnableResponse> {
    const user = await this.prisma.user.findFirst({ where: { id: userId, deletedAt: null } });
    if (!user) throw BusinessException.notFound('Funcionario');

    if (!user.twoFactorSecret) {
      throw BusinessException.validation(
        'Nenhum segundo fator pendente. Gere o QR Code novamente.',
      );
    }

    if (!this.twoFactor.verifyCode(user.twoFactorSecret, code)) {
      await this.audit.record({
        clubId: user.clubId,
        userId: user.id,
        action: AuditAction.TWO_FACTOR_FAILED,
        request: ctx,
      });
      throw new BusinessException(
        ApiErrorCode.TWO_FACTOR_INVALID,
        'Codigo invalido. Confira o horario do seu celular e tente novamente.',
        400,
      );
    }

    const recovery = this.twoFactor.generateRecoveryCodes();

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        twoFactorEnabled: true,
        twoFactorConfirmedAt: new Date(),
        twoFactorRecoveryCodes: recovery.hashed,
      },
    });
    await this.permissions.invalidate(user.id);

    await this.audit.record({
      clubId: user.clubId,
      userId: user.id,
      action: AuditAction.TWO_FACTOR_ENABLED,
      entity: 'User',
      entityId: user.id,
      request: ctx,
    });

    return { recoveryCodes: recovery.plain };
  }

  async disableTwoFactor(
    userId: string,
    password: string,
    code: string,
    ctx: RequestCtx,
  ): Promise<void> {
    const user = await this.prisma.user.findFirst({ where: { id: userId, deletedAt: null } });
    if (!user) throw BusinessException.notFound('Funcionario');

    if (!(await this.passwords.verify(user.passwordHash, password))) {
      throw this.invalidCredentials();
    }

    const snapshot = await this.permissions.getSnapshot(userId);
    if (snapshot?.requiresTwoFactor) {
      throw BusinessException.forbidden(
        'Seu perfil de acesso exige segundo fator. Peca a um administrador para trocar o dispositivo.',
      );
    }

    if (!user.twoFactorSecret || !this.twoFactor.verifyCode(user.twoFactorSecret, code)) {
      throw new BusinessException(ApiErrorCode.TWO_FACTOR_INVALID, 'Codigo invalido.', 400);
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        twoFactorEnabled: false,
        twoFactorSecret: null,
        twoFactorConfirmedAt: null,
        twoFactorRecoveryCodes: [],
      },
    });
    await this.permissions.invalidate(user.id);

    await this.audit.record({
      clubId: user.clubId,
      userId: user.id,
      action: AuditAction.TWO_FACTOR_DISABLED,
      entity: 'User',
      entityId: user.id,
      request: ctx,
    });
  }

  /** Valida um codigo TOTP ou de recuperacao, consumindo-o quando aplicavel. */
  private async consumeTwoFactorCode(user: User, code: string, ctx: RequestCtx): Promise<void> {
    if (user.twoFactorSecret && this.twoFactor.verifyCode(user.twoFactorSecret, code)) {
      return;
    }

    const remaining = this.twoFactor.consumeRecoveryCode(user.twoFactorRecoveryCodes, code);
    if (remaining) {
      await this.prisma.user.update({
        where: { id: user.id },
        data: { twoFactorRecoveryCodes: remaining },
      });
      await this.audit.record({
        clubId: user.clubId,
        userId: user.id,
        action: AuditAction.TWO_FACTOR_RECOVERY_USED,
        metadata: { codigosRestantes: remaining.length },
        request: ctx,
      });
      return;
    }

    await this.registerFailedAttempt(user, ctx);
    await this.audit.record({
      clubId: user.clubId,
      userId: user.id,
      action: AuditAction.TWO_FACTOR_FAILED,
      request: ctx,
    });

    throw new BusinessException(
      ApiErrorCode.TWO_FACTOR_INVALID,
      'Codigo de verificacao invalido ou expirado.',
      401,
    );
  }

  // ── Senha ─────────────────────────────────────────────────────────────────

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
    ctx: RequestCtx,
  ): Promise<void> {
    const user = await this.prisma.user.findFirst({ where: { id: userId, deletedAt: null } });
    if (!user) throw BusinessException.notFound('Funcionario');

    if (!(await this.passwords.verify(user.passwordHash, currentPassword))) {
      throw new BusinessException(
        ApiErrorCode.INVALID_CREDENTIALS,
        'A senha atual esta incorreta.',
        400,
      );
    }

    const problems = validatePasswordStrength(newPassword);
    if (problems.length > 0) {
      throw BusinessException.validation('A nova senha nao atende a politica de seguranca.', {
        newPassword: problems,
      });
    }

    if (await this.passwords.verify(user.passwordHash, newPassword)) {
      throw BusinessException.validation('A nova senha deve ser diferente da atual.', {
        newPassword: ['Escolha uma senha diferente da anterior.'],
      });
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: await this.passwords.hash(newPassword),
        passwordChangedAt: new Date(),
        mustChangePassword: false,
      },
    });

    // Trocar a senha derruba as outras sessoes; a atual continua ate expirar.
    await this.revokeAllSessions(user.id, 'Senha alterada');
    await this.permissions.invalidate(user.id);

    await this.audit.record({
      clubId: user.clubId,
      userId: user.id,
      action: AuditAction.PASSWORD_CHANGED,
      entity: 'User',
      entityId: user.id,
      request: ctx,
    });
  }

  // ── Consulta ──────────────────────────────────────────────────────────────

  async getProfile(userId: string): Promise<AuthenticatedUser> {
    const user = await this.prisma.user.findFirst({ where: { id: userId, deletedAt: null } });
    const snapshot = await this.permissions.getSnapshot(userId);

    if (!user || !snapshot) throw BusinessException.notFound('Funcionario');
    return this.toAuthenticatedUser(user, snapshot);
  }

  // ── Apoio ─────────────────────────────────────────────────────────────────

  private toAuthenticatedUser(user: User, snapshot: UserSnapshot): AuthenticatedUser {
    return {
      id: user.id,
      clubId: user.clubId,
      name: user.name,
      email: user.email,
      username: user.username,
      staffRole: snapshot.staffRole,
      status: user.status,
      avatarUrl: user.avatarUrl,
      isSuperAdmin: user.isSuperAdmin,
      twoFactorEnabled: user.twoFactorEnabled,
      mustChangePassword: user.mustChangePassword,
      permissions: snapshot.permissions,
      groups: snapshot.groups,
      lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
    };
  }

  private findByIdentifier(identifier: string): Promise<User | null> {
    const normalized = identifier.trim().toLowerCase();
    return this.prisma.user.findFirst({
      where: {
        deletedAt: null,
        OR: [{ email: normalized }, { username: normalized }],
      },
    });
  }

  /** Consome o mesmo tempo de uma verificacao real de senha. */
  private async burnTime(password: string): Promise<void> {
    this.decoyHash ??= this.passwords.hash(this.crypto.randomToken(24));
    await this.passwords.verify(await this.decoyHash, password);
  }

  private invalidCredentials(): BusinessException {
    return new BusinessException(
      ApiErrorCode.INVALID_CREDENTIALS,
      'Usuario ou senha invalidos.',
      401,
    );
  }

  private assertUsable(user: User): void {
    if (user.status !== UserStatus.ACTIVE) {
      throw new BusinessException(
        ApiErrorCode.ACCOUNT_SUSPENDED,
        user.status === UserStatus.SUSPENDED
          ? 'Este acesso esta suspenso. Procure um administrador.'
          : 'Este acesso foi desativado.',
        403,
      );
    }
  }

  private assertNotLocked(user: User, _ctx: RequestCtx): void {
    if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
      const minutes = Math.max(1, Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000));
      throw new BusinessException(
        ApiErrorCode.ACCOUNT_LOCKED,
        `Muitas tentativas incorretas. Tente novamente em ${minutes} minuto(s).`,
        429,
      );
    }
  }

  /**
   * Conta a tentativa incorreta e bloqueia a conta ao atingir o limite.
   * O bloqueio e temporario e por usuario — complementa o rate limit por IP.
   */
  private async registerFailedAttempt(user: User, ctx: RequestCtx): Promise<void> {
    const { maxAttempts, lockMinutes } = this.config.loginPolicy;
    const attempts = user.failedLoginAttempts + 1;
    const shouldLock = attempts >= maxAttempts;

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: shouldLock ? 0 : attempts,
        lockedUntil: shouldLock ? new Date(Date.now() + lockMinutes * 60_000) : user.lockedUntil,
      },
    });

    await this.audit.record({
      clubId: user.clubId,
      userId: user.id,
      action: shouldLock ? AuditAction.LOGIN_LOCKED : AuditAction.LOGIN_FAILED,
      entity: 'User',
      entityId: user.id,
      metadata: { tentativas: attempts, bloqueado: shouldLock },
      request: ctx,
    });
  }

  private async clearFailedAttempts(userId: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { failedLoginAttempts: 0 },
    });
  }
}
