import { describe, expect, it } from 'vitest';
import { durationToSeconds } from './duration';

describe('durationToSeconds', () => {
  it('converte as unidades suportadas', () => {
    expect(durationToSeconds('30s')).toBe(30);
    expect(durationToSeconds('15m')).toBe(900);
    expect(durationToSeconds('2h')).toBe(7200);
    expect(durationToSeconds('7d')).toBe(604800);
  });

  it('assume segundos quando a unidade e omitida', () => {
    expect(durationToSeconds('3600')).toBe(3600);
  });

  it('ignora espacos e maiusculas', () => {
    expect(durationToSeconds(' 15M ')).toBe(900);
  });

  it('rejeita formato invalido', () => {
    expect(() => durationToSeconds('15 minutos')).toThrow(/Duracao invalida/);
    expect(() => durationToSeconds('abc')).toThrow(/Duracao invalida/);
    expect(() => durationToSeconds('')).toThrow(/Duracao invalida/);
  });
});
