import { SetMetadata, createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { AuthContext } from '../types/auth-context';

/** Marca a rota como aberta: o `JwtAuthGuard` global nao exige token. */
export const IS_PUBLIC_KEY = 'stackhouse:isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

export const PERMISSIONS_KEY = 'stackhouse:permissions';
export const PERMISSIONS_MODE_KEY = 'stackhouse:permissionsMode';

/**
 * Exige permissoes para acessar a rota.
 *
 *   @RequirePermissions('financeiro:caixa.abrir')
 *   @RequirePermissions(['torneios:criar', 'torneios:editar'], 'any')
 */
export function RequirePermissions(permissions: string | string[], mode: 'all' | 'any' = 'all') {
  const list = Array.isArray(permissions) ? permissions : [permissions];
  return (target: object, key?: string | symbol, descriptor?: PropertyDescriptor) => {
    SetMetadata(PERMISSIONS_KEY, list)(target, key as string, descriptor as PropertyDescriptor);
    SetMetadata(PERMISSIONS_MODE_KEY, mode)(
      target,
      key as string,
      descriptor as PropertyDescriptor,
    );
  };
}

/** Injeta o usuario autenticado (ou uma propriedade dele) no handler. */
export const CurrentUser = createParamDecorator(
  (property: keyof AuthContext | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<Request & { user?: AuthContext }>();
    const user = request.user;
    if (!user) return undefined;
    return property ? user[property] : user;
  },
);

/** Injeta dados da requisicao usados na auditoria (IP, user agent, requestId). */
export const RequestMeta = createParamDecorator((_data: unknown, ctx: ExecutionContext) => {
  const request = ctx.switchToHttp().getRequest<Request & { requestId?: string }>();
  return {
    ipAddress: request.ip ?? null,
    userAgent: request.headers['user-agent'] ?? null,
    requestId: request.requestId ?? null,
  };
});
