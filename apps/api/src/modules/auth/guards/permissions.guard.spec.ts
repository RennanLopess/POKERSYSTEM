import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import { PERMISSIONS_KEY, PERMISSIONS_MODE_KEY } from '../../../common/decorators';
import type { AuthContext } from '../../../common/types/auth-context';
import { PermissionsGuard } from './permissions.guard';

function buildContext(user?: Partial<AuthContext>): ExecutionContext {
  const request = {
    user: user
      ? ({
          userId: 'user-1',
          clubId: 'club-1',
          username: 'operador',
          staffRole: 'CASHIER',
          isSuperAdmin: false,
          twoFactorEnabled: false,
          permissions: [],
          ...user,
        } satisfies AuthContext)
      : undefined,
  };

  return {
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => vi.fn(),
    getClass: () => vi.fn(),
  } as unknown as ExecutionContext;
}

function buildGuard(required?: string[], mode: 'all' | 'any' = 'all'): PermissionsGuard {
  const reflector = new Reflector();
  vi.spyOn(reflector, 'getAllAndOverride').mockImplementation((key: unknown) => {
    if (key === PERMISSIONS_KEY) return required;
    if (key === PERMISSIONS_MODE_KEY) return mode;
    return undefined;
  });
  return new PermissionsGuard(reflector);
}

describe('PermissionsGuard', () => {
  it('libera rotas sem permissao declarada', () => {
    expect(buildGuard(undefined).canActivate(buildContext({}))).toBe(true);
    expect(buildGuard([]).canActivate(buildContext({}))).toBe(true);
  });

  it('libera quando o usuario tem todas as permissoes exigidas', () => {
    const guard = buildGuard(['torneios:visualizar', 'torneios:inscrever']);
    const context = buildContext({ permissions: ['torneios:visualizar', 'torneios:inscrever'] });

    expect(guard.canActivate(context)).toBe(true);
  });

  it('bloqueia quando falta uma das permissoes no modo "all"', () => {
    const guard = buildGuard(['torneios:visualizar', 'torneios:inscrever']);
    const context = buildContext({ permissions: ['torneios:visualizar'] });

    expect(() => guard.canActivate(context)).toThrow(/nao tem permissao/i);
  });

  it('libera com apenas uma das permissoes no modo "any"', () => {
    const guard = buildGuard(['torneios:criar', 'torneios:editar'], 'any');
    const context = buildContext({ permissions: ['torneios:editar'] });

    expect(guard.canActivate(context)).toBe(true);
  });

  it('bloqueia usuario nao autenticado', () => {
    const guard = buildGuard(['torneios:visualizar']);
    expect(() => guard.canActivate(buildContext())).toThrow();
  });

  describe('permissoes sensiveis', () => {
    // `financeiro:caixa.fechar` esta marcada como sensivel no catalogo.
    const sensitive = 'financeiro:caixa.fechar';

    it('exige 2FA ativo', () => {
      const guard = buildGuard([sensitive]);
      const context = buildContext({ permissions: [sensitive], twoFactorEnabled: false });

      expect(() => guard.canActivate(context)).toThrow(/duas etapas/i);
    });

    it('libera com 2FA ativo', () => {
      const guard = buildGuard([sensitive]);
      const context = buildContext({ permissions: [sensitive], twoFactorEnabled: true });

      expect(guard.canActivate(context)).toBe(true);
    });

    it('libera o super administrador mesmo sem 2FA', () => {
      const guard = buildGuard([sensitive]);
      const context = buildContext({
        permissions: [sensitive],
        twoFactorEnabled: false,
        isSuperAdmin: true,
      });

      expect(guard.canActivate(context)).toBe(true);
    });

    it('no modo "any", nao exige 2FA se o acesso veio por uma permissao nao sensivel', () => {
      const guard = buildGuard([sensitive, 'financeiro:visualizar'], 'any');
      const context = buildContext({
        permissions: ['financeiro:visualizar'],
        twoFactorEnabled: false,
      });

      expect(guard.canActivate(context)).toBe(true);
    });
  });
});
