import { describe, expect, it } from 'vitest';
import { cn, formatDateTime, initials } from './utils';

describe('cn', () => {
  it('junta classes', () => {
    expect(cn('px-2', 'py-1')).toBe('px-2 py-1');
  });

  it('resolve conflito do Tailwind mantendo a ultima', () => {
    expect(cn('px-2', 'px-4')).toBe('px-4');
  });

  it('ignora valores falsos', () => {
    const desabilitado = false;
    expect(cn('px-2', desabilitado && 'py-1', undefined, null)).toBe('px-2');
  });
});

describe('initials', () => {
  it('usa o primeiro e o ultimo nome', () => {
    expect(initials('Ana Paula Souza')).toBe('AS');
  });

  it('duplica as letras de um nome unico', () => {
    expect(initials('Ana')).toBe('AN');
  });

  it('ignora espacos extras', () => {
    expect(initials('  Carlos   Eduardo  ')).toBe('CE');
  });

  it('devolve interrogacao para nome vazio', () => {
    expect(initials('')).toBe('?');
    expect(initials('   ')).toBe('?');
  });
});

describe('formatDateTime', () => {
  it('formata no padrao brasileiro', () => {
    // Meio-dia UTC evita virada de data em qualquer fuso do Brasil.
    const formatted = formatDateTime('2026-03-15T12:00:00.000Z');
    expect(formatted).toMatch(/^15\/03\/2026, \d{2}:\d{2}$/);
  });

  it('devolve travessao para valor ausente', () => {
    expect(formatDateTime(null)).toBe('—');
    expect(formatDateTime(undefined)).toBe('—');
  });

  it('devolve travessao para data invalida', () => {
    expect(formatDateTime('nao-e-uma-data')).toBe('—');
  });
});
