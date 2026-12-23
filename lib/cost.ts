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

function price(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) throw new Error(`${name} no es un precio válido`);
  return value;
}

/** Por defecto, los de gpt-6-luna consultados el 23/12/2026. */
export const getPrices = (): Prices => ({
  input: price("PRICE_INPUT", 0.1),
  cached: price("PRICE_CACHED", 0.01),
  cacheWrite: price("PRICE_CACHE_WRITE", 0.125),
  output: price("PRICE_OUTPUT", 0.5),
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
