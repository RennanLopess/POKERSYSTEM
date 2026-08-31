import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ApiErrorCode } from '@stackhouse/shared-types';
import type {
  AccessTokenPayload,
  ChallengeTokenPayload,
  RefreshTokenPayload,
} from '@stackhouse/shared-types';
import { AppConfigService } from '../../config/app-config.service';
import { BusinessException } from '../../common/exceptions/business.exception';
import { durationToSeconds } from '../../common/utils/duration';
import type { UserSnapshot } from '../permissions/permissions.service';

/**
 * Emissao e verificacao dos tres tipos de token do sistema.
 *
 * Cada finalidade usa um segredo proprio: um token de desafio 2FA vazado nao
 * serve como access token, e vice-versa. O campo `typ` no payload e conferido
 * na verificacao para impedir confusao de tipos mesmo em caso de erro de config.
 */
@Injectable()
export class TokenService {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: AppConfigService,
  ) {}

  get accessTokenTtlSeconds(): number {
    return durationToSeconds(this.config.jwt.accessTtl);
  }

  get refreshTokenTtlSeconds(): number {
    return durationToSeconds(this.config.jwt.refreshTtl);
  }

  get challengeTokenTtlSeconds(): number {
    return durationToSeconds(this.config.jwt.challengeTtl);
  }

  async signAccessToken(snapshot: UserSnapshot): Promise<string> {
    const payload: AccessTokenPayload = {
      sub: snapshot.userId,
      clubId: snapshot.clubId,
      username: snapshot.username,
      staffRole: snapshot.staffRole,
      pv: snapshot.permissionsVersion,
      typ: 'access',
    };

    // `expiresIn` recebe segundos: a config aceita "15m"/"7d" para ficar legivel
    // no .env, mas o tipo esperado pela lib e um literal restrito.
    return this.jwt.signAsync(payload, {
      secret: this.config.jwt.accessSecret,
      expiresIn: this.accessTokenTtlSeconds,
    });
  }

  async signRefreshToken(userId: string, tokenId: string): Promise<string> {
    const payload: RefreshTokenPayload = { sub: userId, jti: tokenId, typ: 'refresh' };

    return this.jwt.signAsync(payload, {
      secret: this.config.jwt.refreshSecret,
      expiresIn: this.refreshTokenTtlSeconds,
    });
  }

  async signChallengeToken(
    userId: string,
    purpose: ChallengeTokenPayload['purpose'],
  ): Promise<string> {
    const payload: ChallengeTokenPayload = { sub: userId, typ: 'challenge', purpose };

    return this.jwt.signAsync(payload, {
      secret: this.config.jwt.challengeSecret,
      expiresIn: this.challengeTokenTtlSeconds,
    });
  }

  async verifyAccessToken(token: string): Promise<AccessTokenPayload> {
    const payload = await this.verify<AccessTokenPayload>(
      token,
      this.config.jwt.accessSecret,
      ApiErrorCode.UNAUTHORIZED,
      'Sessao expirada. Faca login novamente.',
    );

    if (payload.typ !== 'access') {
      throw BusinessException.unauthorized(ApiErrorCode.UNAUTHORIZED, 'Token invalido.');
    }
    return payload;
  }

  async verifyRefreshToken(token: string): Promise<RefreshTokenPayload> {
    const payload = await this.verify<RefreshTokenPayload>(
      token,
      this.config.jwt.refreshSecret,
      ApiErrorCode.REFRESH_TOKEN_INVALID,
      'Sua sessao expirou. Faca login novamente.',
    );

    if (payload.typ !== 'refresh') {
      throw BusinessException.unauthorized(
        ApiErrorCode.REFRESH_TOKEN_INVALID,
        'Token de renovacao invalido.',
      );
    }
    return payload;
  }

  async verifyChallengeToken(token: string): Promise<ChallengeTokenPayload> {
    const payload = await this.verify<ChallengeTokenPayload>(
      token,
      this.config.jwt.challengeSecret,
      ApiErrorCode.UNAUTHORIZED,
      'O tempo para informar o codigo de verificacao expirou. Faca login novamente.',
    );

    if (payload.typ !== 'challenge') {
      throw BusinessException.unauthorized(ApiErrorCode.UNAUTHORIZED, 'Token invalido.');
    }
    return payload;
  }

  private async verify<T extends object>(
    token: string,
    secret: string,
    errorCode: string,
    message: string,
  ): Promise<T> {
    try {
      return await this.jwt.verifyAsync<T>(token, { secret });
    } catch {
      throw BusinessException.unauthorized(errorCode, message);
    }
  }
}
