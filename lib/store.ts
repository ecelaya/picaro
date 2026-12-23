import type { Session } from "./engine";

export interface SessionStore {
  get(id: string): Promise<Session | null>;
  save(session: Session): Promise<void>;
  /** Devuelve la función que libera el bloqueo, o null si ya está ocupado. */
  lock(id: string): Promise<(() => Promise<void>) | null>;
}

export class MemoryStore implements SessionStore {
  private sessions = new Map<string, Session>();
  private locks = new Set<string>();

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
}

// En desarrollo, Next recarga los módulos; globalThis conserva las sesiones.
const globals = globalThis as typeof globalThis & { sessionStore?: SessionStore };

export function getStore(): SessionStore {
  // Todavía no hay Redis ni límites de gasto: desplegado, falla cerrado.
  if (process.env.VERCEL) throw new Error("El almacén en memoria no es válido en producción");
  return (globals.sessionStore ??= new MemoryStore());
}
