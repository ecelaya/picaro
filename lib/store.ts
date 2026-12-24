import { Redis } from "@upstash/redis";
import type { Session, TranscriptEntry } from "./engine";

/** Copia de una partida para el informe. No lleva nada que identifique al jugador. */
export interface ArchivedGame extends Pick<Session, "id" | "gameId" | "levelId" | "status" | "messagesUsed"> {
  transcript: ArchivedEntry[];
  /** Resultado de los turnos internos, en los niveles que se juegan así. */
  state?: unknown;
  /** Modelo que contestó el último mensaje. */
  model: string;
  /** Las partidas de desarrollo comparten base de datos con las reales. */
  source: "production" | "local";
  startedAt: number;
  updatedAt: number;
}

/** El historial sin la salida en bruto del proveedor. */
export type ArchivedEntry =
  | Exclude<TranscriptEntry, { type: "model" }>
  | Omit<Extract<TranscriptEntry, { type: "model" }>, "raw">;

export interface Store {
  get(id: string): Promise<Session | null>;
  save(session: Session): Promise<void>;
  /** Devuelve la función que libera el bloqueo, o null si ya está ocupado. */
  lock(id: string): Promise<(() => Promise<void>) | null>;
  /** Suma de forma atómica y devuelve el total. El contador caduca a los `ttlSeconds`. */
  add(counter: string, amount: number, ttlSeconds: number): Promise<number>;
  /** Guarda o sustituye la copia de una partida. */
  archive(game: ArchivedGame, ttlSeconds: number): Promise<void>;
  readArchive(): Promise<ArchivedGame[]>;
}

export class MemoryStore implements Store {
  private sessions = new Map<string, Session>();
  private locks = new Set<string>();
  private counters = new Map<string, { total: number; expiresAt: number }>();
  private archived = new Map<string, ArchivedGame>();

  async get(id: string) {
    const session = this.sessions.get(id);
    if (!session || session.expiresAt <= Date.now()) {
      this.sessions.delete(id);
      return null;
    }
    return structuredClone(session);
  }

  async save(session: Session) {
    for (const [id, { expiresAt }] of this.sessions) {
      if (expiresAt <= Date.now()) this.sessions.delete(id);
    }
    this.sessions.set(session.id, structuredClone(session));
  }

  async lock(id: string) {
    if (this.locks.has(id)) return null;
    this.locks.add(id);
    return async () => {
      this.locks.delete(id);
    };
  }

  async add(counter: string, amount: number, ttlSeconds: number) {
    for (const [name, { expiresAt }] of this.counters) {
      if (expiresAt <= Date.now()) this.counters.delete(name);
    }
    const total = (this.counters.get(counter)?.total ?? 0) + amount;
    this.counters.set(counter, { total, expiresAt: Date.now() + ttlSeconds * 1000 });
    return total;
  }

  // Sin caducidad: la memoria no sobrevive al proceso.
  async archive(game: ArchivedGame) {
    this.archived.set(game.id, structuredClone(game));
  }

  async readArchive() {
    return structuredClone([...this.archived.values()]);
  }
}

/** Mayor que `maxDuration` de la ruta: el bloqueo no caduca con el turno en marcha. */
const LOCK_SECONDS = 130;

/** Solo borra el bloqueo si sigue siendo nuestro. */
const UNLOCK = `if redis.call("get", KEYS[1]) == ARGV[1] then return redis.call("del", KEYS[1]) end return 0`;

export class RedisStore implements Store {
  constructor(private redis: Redis) {}

  get(id: string) {
    return this.redis.get<Session>(`session:${id}`);
  }

  async save(session: Session) {
    await this.redis.set(`session:${session.id}`, session, { pxat: session.expiresAt });
  }

  async lock(id: string) {
    const key = `lock:${id}`;
    const token = crypto.randomUUID();
    if (!(await this.redis.set(key, token, { nx: true, ex: LOCK_SECONDS }))) return null;
    return async () => {
      await this.redis.eval(UNLOCK, [key], [token]);
    };
  }

  async add(counter: string, amount: number, ttlSeconds: number) {
    const [total] = await this.redis.multi().incrby(counter, amount).expire(counter, ttlSeconds).exec<[number, number]>();
    return total;
  }

  async archive(game: ArchivedGame, ttlSeconds: number) {
    await this.redis.set(`archive:${game.id}`, game, { ex: ttlSeconds });
  }

  async readArchive() {
    // SCAN puede repetir claves.
    const keys = new Set<string>();
    let cursor = "0";
    do {
      const [next, found] = await this.redis.scan(cursor, { match: "archive:*", count: 500 });
      found.forEach((key) => keys.add(key));
      cursor = String(next);
    } while (cursor !== "0");

    const games: ArchivedGame[] = [];
    const pending = [...keys];
    while (pending.length > 0) {
      const batch = await this.redis.mget<(ArchivedGame | null)[]>(...pending.splice(0, 50));
      // Una partida puede caducar entre las dos lecturas.
      for (const game of batch) if (game) games.push(game);
    }
    return games;
  }
}

// En desarrollo, Next recarga los módulos; globalThis conserva las sesiones.
const globals = globalThis as typeof globalThis & { store?: Store };

function createStore(): Store {
  // La integración de Vercel usa los nombres KV_*; el panel de Upstash, los otros.
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (url && token) {
    // Sin reintentos: repetir una suma descuadraría la cuenta del gasto.
    return new RedisStore(
      new Redis({ url, token, retry: false, enableTelemetry: false, signal: () => AbortSignal.timeout(5000) }),
    );
  }
  // Sin Redis no hay límites compartidos: en producción se falla cerrado.
  if (process.env.NODE_ENV === "production") throw new Error("Faltan las credenciales de Redis");
  return new MemoryStore();
}

export const getStore = (): Store => (globals.store ??= createStore());
