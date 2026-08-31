import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PERMISSION_GROUPS,
  PERMISSIONS,
  PERMISSION_CODES,
  PERMISSION_MODULES,
  hasPermission,
  isValidPermission,
  resolveEffectivePermissions,
} from './permissions.js';

describe('catalogo de permissoes', () => {
  it('nao tem codigos duplicados', () => {
    expect(new Set(PERMISSION_CODES).size).toBe(PERMISSION_CODES.length);
  });

  it('so usa modulos declarados', () => {
    const modules = new Set(PERMISSION_MODULES.map((m) => m.key));
    for (const permission of PERMISSIONS) {
      expect(modules.has(permission.module)).toBe(true);
    }
  });

  it('mantem o codigo coerente com modulo e acao', () => {
    for (const permission of PERMISSIONS) {
      expect(permission.code).toBe(`${permission.module}:${permission.action}`);
    }
  });

  it('so referencia permissoes existentes nos grupos padrao', () => {
    for (const group of DEFAULT_PERMISSION_GROUPS) {
      if (group.permissions === '*') continue;
      for (const code of group.permissions) {
        expect(
          isValidPermission(code),
          `permissao inexistente no grupo ${group.slug}: ${code}`,
        ).toBe(true);
      }
    }
  });

  it('nao repete slug entre os grupos padrao', () => {
    const slugs = DEFAULT_PERMISSION_GROUPS.map((g) => g.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});

describe('resolveEffectivePermissions', () => {
  it('une as permissoes de todos os grupos do usuario', () => {
    const result = resolveEffectivePermissions({
      groupPermissions: [
        ['jogadores:visualizar', 'bar:visualizar'],
        ['bar:visualizar', 'bar:comanda.abrir'],
      ],
    });
    expect([...result].sort()).toEqual([
      'bar:comanda.abrir',
      'bar:visualizar',
      'jogadores:visualizar',
    ]);
  });

  it('adiciona overrides de ALLOW', () => {
    const result = resolveEffectivePermissions({
      groupPermissions: [['jogadores:visualizar']],
      allowOverrides: ['financeiro:caixa.abrir'],
    });
    expect(result.has('financeiro:caixa.abrir')).toBe(true);
  });

  it('DENY vence sobre grupo e sobre ALLOW', () => {
    const result = resolveEffectivePermissions({
      groupPermissions: [['financeiro:caixa.fechar']],
      allowOverrides: ['financeiro:caixa.fechar'],
      denyOverrides: ['financeiro:caixa.fechar'],
    });
    expect(result.has('financeiro:caixa.fechar')).toBe(false);
  });

  it('super admin recebe o catalogo inteiro, ignorando DENY', () => {
    const result = resolveEffectivePermissions({
      isSuperAdmin: true,
      groupPermissions: [],
      denyOverrides: ['configuracoes:editar'],
    });
    expect(result.size).toBe(PERMISSION_CODES.length);
    expect(result.has('configuracoes:editar')).toBe(true);
  });

  it('usuario sem grupo nao recebe nada', () => {
    expect(resolveEffectivePermissions({ groupPermissions: [] }).size).toBe(0);
  });
});

describe('hasPermission', () => {
  const granted = new Set(['torneios:visualizar', 'torneios:inscrever']);

  it('modo all exige todas', () => {
    expect(hasPermission(granted, ['torneios:visualizar', 'torneios:inscrever'])).toBe(true);
    expect(hasPermission(granted, ['torneios:visualizar', 'torneios:eliminar'])).toBe(false);
  });

  it('modo any exige ao menos uma', () => {
    expect(hasPermission(granted, ['torneios:eliminar', 'torneios:inscrever'], 'any')).toBe(true);
    expect(hasPermission(granted, ['bar:visualizar'], 'any')).toBe(false);
  });

  it('lista vazia de requisitos e sempre permitida', () => {
    expect(hasPermission(granted, [])).toBe(true);
  });

  it('aceita array como conjunto concedido', () => {
    expect(hasPermission(['bar:visualizar'], 'bar:visualizar')).toBe(true);
  });
});
