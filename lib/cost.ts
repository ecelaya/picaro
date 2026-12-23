export interface Usage {
  /** Total de entrada, incluidos los tokens de caché. */
  inputTokens: number;
  cachedTokens: number;
  cacheWriteTokens: number;
  outputTokens: number;
}

/** Dólares por millón de tokens. */
export interface Prices {
  input: number;
  cached: number;
  cacheWrite: number;
  output: number;
}

/** Variable de entorno numérica. Un valor mal escrito es un error, nunca «sin límite». */
export function envNumber(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) throw new Error(`${name} no es un número válido`);
  return value;
}

/** Por defecto, los de gpt-6-luna consultados el 23/12/2026. */
export const getPrices = (): Prices => ({
  input: envNumber("PRICE_INPUT", 0.1),
  cached: envNumber("PRICE_CACHED", 0.01),
  cacheWrite: envNumber("PRICE_CACHE_WRITE", 0.125),
  output: envNumber("PRICE_OUTPUT", 0.5),
});

export function costUsd(usage: Usage, prices: Prices): number {
  const fresh = Math.max(0, usage.inputTokens - usage.cachedTokens - usage.cacheWriteTokens);
  return (
    (fresh * prices.input +
      usage.cachedTokens * prices.cached +
      usage.cacheWriteTokens * prices.cacheWrite +
      usage.outputTokens * prices.output) /
    1_000_000
  );
}
