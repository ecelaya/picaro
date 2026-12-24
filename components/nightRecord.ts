import { load, readProgress, save } from "./client";

/** La mejor marca de una noche: más aciertos y, a igualdad, menos caracteres. Solo cuentan las superadas. */
export interface Best {
  hits: number;
  length: number;
}

export const isBetter = (a: Best, b?: Best) => !b || a.hits > b.hits || (a.hits === b.hits && a.length < b.length);

export interface NightRecord {
  /** Niveles superados, como en los otros juegos. */
  won: string[];
  /** Por número de noche: las dos cerraduras son la misma. */
  failures: Record<number, number>;
  best: Record<number, Best>;
}

export const EMPTY_RECORD: NightRecord = { won: [], failures: {}, best: {} };

const keys = (gameId: string) => ({ won: `progreso:${gameId}`, failures: `fallos:${gameId}`, best: `marcas:${gameId}` });

export function readRecord(gameId: string): NightRecord {
  const key = keys(gameId);
  return { won: readProgress(key.won), failures: load(key.failures, {}), best: load(key.best, {}) };
}

/** Apunta una noche terminada y dice si mejora la marca. */
export function recordNight(gameId: string, { id, number }: { id: string; number: number }, won: boolean, result: Best): boolean {
  const key = keys(gameId);
  const record = readRecord(gameId);
  if (!won) {
    save(key.failures, { ...record.failures, [number]: (record.failures[number] ?? 0) + 1 });
    return false;
  }
  save(key.won, [...new Set([...record.won, id])]);
  const better = isBetter(result, record.best[number]);
  if (better) save(key.best, { ...record.best, [number]: result });
  return better;
}
