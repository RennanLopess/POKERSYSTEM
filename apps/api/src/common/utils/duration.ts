const UNITS: Record<string, number> = {
  s: 1,
  m: 60,
  h: 3600,
  d: 86400,
};

/**
 * Converte uma duracao no formato do JWT (`"15m"`, `"7d"`, `"3600"`) em segundos.
 * Usada para informar ao cliente quando o access token expira.
 */
export function durationToSeconds(duration: string): number {
  const match = /^(\d+)\s*([smhd])?$/i.exec(duration.trim());
  if (!match) {
    throw new Error(`Duracao invalida: "${duration}". Use formatos como "30s", "15m", "7d".`);
  }

  const value = Number(match[1]);
  const unit = (match[2] ?? 's').toLowerCase();
  return value * UNITS[unit];
}
