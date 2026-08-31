import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserStatus } from '@prisma/client';
import { ApiErrorCode } from '@stackhouse/shared-types';
import type { Request } from 'express';
import { IS_PUBLIC_KEY } from '../../../common/decorators';
import { BusinessException } from '../../../common/exceptions/business.exception';
import type { AuthContext } from '../../../common/types/auth-context';
import { PermissionsService } from '../../permissions/permissions.service';
import { TokenService } from '../token.service';

/**
 * Guard global de autenticacao.
 *
 * Alem de validar a assinatura do JWT, confere o retrato atual do usuario:
 * conta ainda ativa e `permissionsVersion` igual a que estava no token. Assim,
 * remover uma permissao ou suspender um funcionario tem efeito imediato, sem
 * depender da expiracao do access token.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokens: TokenService,
    private readonly permissions: PermissionsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const request = context.switchToHttp().getRequest<Request & { user?: AuthContext }>();
    const token = this.extractToken(request);

    // Em rota publica, um token valido ainda e aproveitado (algumas rotas, como
    // o cadastro de 2FA, atendem tanto o primeiro acesso quanto o usuario logado).
    // Um token invalido simplesmente nao identifica ninguem, sem barrar a chamada.
    if (isPublic) {
      if (token) {
        try {
          await this.attachUser(request, token);
        } catch {
          request.user = undefined;
        }
      }
      return true;
    }

    if (!token) {
      throw BusinessException.unauthorized(
        ApiErrorCode.UNAUTHORIZED,
        'Faca login para acessar esta area.',
      );
    }

    await this.attachUser(request, token);
    return true;
  }

  private async attachUser(
    request: Request & { user?: AuthContext },
    token: string,
  ): Promise<void> {
    const payload = await this.tokens.verifyAccessToken(token);
    const snapshot = await this.permissions.getSnapshot(payload.sub);

    if (!snapshot) {
      throw BusinessException.unauthorized(
        ApiErrorCode.UNAUTHORIZED,
        'Este acesso nao existe mais.',
      );
    }

    if (snapshot.status !== UserStatus.ACTIVE) {
      throw new BusinessException(
        ApiErrorCode.ACCOUNT_SUSPENDED,
        'Este acesso foi suspenso. Procure um administrador.',
        403,
      );
    }

    if (snapshot.permissionsVersion !== payload.pv) {
      throw BusinessException.unauthorized(
        ApiErrorCode.UNAUTHORIZED,
        'Suas permissoes foram atualizadas. Entre novamente para continuar.',
      );
    }

    request.user = {
      userId: snapshot.userId,
      clubId: snapshot.clubId,
      username: snapshot.username,
      staffRole: snapshot.staffRole,
      isSuperAdmin: snapshot.isSuperAdmin,
      twoFactorEnabled: snapshot.twoFactorEnabled,
      permissions: snapshot.permissions,
    };
  }

  private extractToken(request: Request): string | null {
    const header = request.headers.authorization;
    if (!header) return null;

    const [scheme, value] = header.split(' ');
    return scheme?.toLowerCase() === 'bearer' && value ? value : null;
  }
}
