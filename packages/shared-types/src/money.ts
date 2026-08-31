import Decimal from 'decimal.js';

/**
 * Utilitarios monetarios do StackHouse.
 *
 * Regra do projeto: dinheiro NUNCA transita como `number` em calculo. No banco e
 * `Decimal(14,2)`; na aplicacao usamos `decimal.js`; na API trafega como string decimal
 * (ex.: `"150.00"`) para nao perder precisao no JSON.
 */

// 2 casas decimais, arredondamento comercial (metade para cima).
Decimal.set({ precision: 28, rounding: Decimal.ROUND_HALF_UP });

export type MoneyInput = string | number | Decimal;

export const MONEY_SCALE = 2;

export function money(value: MoneyInput = 0): Decimal {
  return new Decimal(value ?? 0);
}

/** Normaliza para 2 casas decimais (o mesmo que o banco armazena). */
export function toMoney(value: MoneyInput): Decimal {
  return money(value).toDecimalPlaces(MONEY_SCALE, Decimal.ROUND_HALF_UP);
}

/** Serializa para a API: sempre string com 2 casas (`"1250.00"`). */
export function moneyToString(value: MoneyInput): string {
  return toMoney(value).toFixed(MONEY_SCALE);
}

export function sumMoney(values: MoneyInput[]): Decimal {
  return values.reduce<Decimal>((acc, v) => acc.plus(money(v)), new Decimal(0));
}

export function isZero(value: MoneyInput): boolean {
  return money(value).isZero();
}

export function isNegative(value: MoneyInput): boolean {
  return money(value).isNegative();
}

/** Aplica um percentual (ex.: rake de 10%) e arredonda para 2 casas. */
export function percentOf(value: MoneyInput, percent: MoneyInput): Decimal {
  return toMoney(money(value).times(money(percent)).dividedBy(100));
}

/**
 * Distribui um valor total segundo percentuais, garantindo que a soma das partes seja
 * exatamente igual ao total. A sobra de arredondamento vai para a primeira posicao
 * (convencao de premiacao: o campeao absorve os centavos).
 */
export function distributeByPercent(total: MoneyInput, percents: MoneyInput[]): Decimal[] {
  const totalDec = toMoney(total);
  if (percents.length === 0) return [];

  const parts = percents.map((p) => percentOf(totalDec, p));
  const distributed = sumMoney(parts);
  const remainder = totalDec.minus(distributed);

  if (!remainder.isZero()) {
    parts[0] = toMoney(parts[0].plus(remainder));
  }
  return parts;
}

/** Formata para exibicao em pt-BR (ex.: `R$ 1.250,00`). */
export function formatMoney(value: MoneyInput, currency = 'BRL', locale = 'pt-BR'): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: MONEY_SCALE,
  }).format(toMoney(value).toNumber());
}

/** Formata quantidades de fichas (ex.: `1.250.000`). */
export function formatChips(chips: number | bigint, locale = 'pt-BR'): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(Number(chips));
}

export { Decimal };
