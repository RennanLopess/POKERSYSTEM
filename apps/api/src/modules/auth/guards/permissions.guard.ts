import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { getPermission, hasPermission } from '@stackhouse/shared-types';
import type { Request } from 'express';
import { PERMISSIONS_KEY, PERMISSIONS_MODE_KEY } from '../../../common/decorators';
import { BusinessException } from '../../../common/exceptions/business.exception';
import type { AuthContext } from '../../../common/types/auth-context';

/**
 * Guard global de autorizacao.
 *
 * Rotas sem `@RequirePermissions` sao liberadas para qualquer usuario ja
 * autenticado. Permissoes marcadas como sensiveis no catalogo exigem, alem do
 * acesso, que o funcionario tenha 2FA ativo.
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!required || required.length === 0) return true;

    const mode =
      this.reflector.getAllAndOverride<'all' | 'any'>(PERMISSIONS_MODE_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? 'all';

    const request = context.switchToHttp().getRequest<Request & { user?: AuthContext }>();
    const user = request.user;

    if (!user) throw BusinessException.forbidden();

    if (!hasPermission(user.permissions, required, mode)) {
      throw BusinessException.forbidden(
        'Voce nao tem permissao para executar esta acao. Fale com um administrador do clube.',
      );
    }

    // As permissoes sensiveis realmente exigidas nesta rota.
    const sensitive = required.filter((code) => {
      if (mode === 'any' && !user.permissions.includes(code)) return false;
      return getPermission(code)?.sensitive === true;
    });

    if (sensitive.length > 0 && !user.twoFactorEnabled && !user.isSuperAdmin) {
      throw BusinessException.forbidden(
        'Esta acao exige verificacao em duas etapas. Ative o segundo fator no seu perfil.',
      );
    }

    return true;
  }
}
