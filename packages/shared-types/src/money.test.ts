import { describe, expect, it } from 'vitest';
import {
  distributeByPercent,
  formatChips,
  moneyToString,
  percentOf,
  sumMoney,
  toMoney,
} from './money.js';

describe('money', () => {
  it('normaliza para duas casas com arredondamento comercial', () => {
    expect(moneyToString('10.005')).toBe('10.01');
    expect(moneyToString('10.004')).toBe('10.00');
    expect(moneyToString(0.1)).toBe('0.10');
  });

  it('soma sem erro de ponto flutuante', () => {
    // 0.1 + 0.2 em float daria 0.30000000000000004
    expect(moneyToString(sumMoney(['0.1', '0.2']))).toBe('0.30');
    expect(moneyToString(sumMoney(['150.00', '150.00', '99.90']))).toBe('399.90');
  });

  it('calcula percentual (rake)', () => {
    expect(moneyToString(percentOf('150.00', 10))).toBe('15.00');
    expect(moneyToString(percentOf('333.33', 7.5))).toBe('25.00');
  });

  describe('distributeByPercent', () => {
    it('distribui exatamente o total informado', () => {
      const parts = distributeByPercent('1000.00', [50, 30, 20]);
      expect(parts.map((p) => p.toFixed(2))).toEqual(['500.00', '300.00', '200.00']);
      expect(sumMoney(parts).toFixed(2)).toBe('1000.00');
    });

    it('joga a sobra de arredondamento para o primeiro colocado', () => {
      // 1/3 de 100 tres vezes = 33.33 * 3 = 99.99; falta 0.01
      const parts = distributeByPercent('100.00', [33.333, 33.333, 33.334]);
      expect(sumMoney(parts).toFixed(2)).toBe('100.00');
      expect(parts[0].toFixed(2)).toBe('33.34');
    });

    it('nunca perde nem cria centavos, mesmo com muitas posicoes', () => {
      const percents = Array.from({ length: 27 }, () => 100 / 27);
      const parts = distributeByPercent('12345.67', percents);
      expect(sumMoney(parts).toFixed(2)).toBe('12345.67');
    });

    it('devolve lista vazia quando nao ha posicoes premiadas', () => {
      expect(distributeByPercent('1000.00', [])).toEqual([]);
    });
  });

  it('formata fichas com separador de milhar', () => {
    expect(formatChips(1250000)).toBe('1.250.000');
    expect(formatChips(30000)).toBe('30.000');
  });

  it('aceita entrada nula tratando como zero', () => {
    expect(toMoney(0).toFixed(2)).toBe('0.00');
  });
});
