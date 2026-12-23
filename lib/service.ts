import { MAX_MESSAGE_LENGTH, playTurn, type Game, type Llm, type Session } from "./engine";
import { LlmError } from "./llm";
import type { SessionStore } from "./store";

// Lógica de las rutas, separada de Next para probarla sin red.

const SESSION_TTL_MS = 60 * 60 * 1000;

export interface Deps {
  games: Game[];
  store: SessionStore;
  llm: Llm;
}

export interface Result {
  status: number;
  body: Record<string, unknown>;
}

const fail = (status: number, error: string): Result => ({ status, body: { error } });

function field(body: unknown, name: string): string | null {
  const value = (body as Record<string, unknown> | null)?.[name];
  return typeof value === "string" ? value : null;
}

function findLevel(games: Game[], gameId: string | null, levelId: string | null) {
  const game = games.find((g) => g.id === gameId);
  const level = game?.levels.find((l) => l.id === levelId);
  return game && level ? { game, level } : null;
}

export async function createSession({ games, store }: Deps, body: unknown): Promise<Result> {
  const found = findLevel(games, field(body, "gameId"), field(body, "levelId"));
  if (!found) return fail(400, "unknown_level");

  const session: Session = {
    id: crypto.randomUUID(),
    gameId: found.game.id,
    levelId: found.level.id,
    state: found.level.initialState,
    status: "playing",
    messagesUsed: 0,
    transcript: [],
    expiresAt: Date.now() + SESSION_TTL_MS,
  };
  await store.save(session);
  return {
    status: 201,
    body: { sessionId: session.id, messagesLeft: found.level.maxMessages, status: session.status },
  };
}

export async function chat({ games, store, llm }: Deps, body: unknown): Promise<Result> {
  const sessionId = field(body, "sessionId");
  const message = field(body, "message")?.trim();
  if (!sessionId || !message || message.length > MAX_MESSAGE_LENGTH) return fail(400, "invalid_request");

  // La sesión se comprueba antes de bloquear para no crear bloqueos de IDs inventados,
  // y se vuelve a leer después porque puede haber cambiado entretanto.
  if (!(await store.get(sessionId))) return fail(404, "session_not_found");
  const unlock = await store.lock(sessionId);
  if (!unlock) return fail(409, "busy");

  try {
    const session = await store.get(sessionId);
    const found = session && findLevel(games, session.gameId, session.levelId);
    if (!found) return fail(404, "session_not_found");
    if (session.status !== "playing") return fail(409, "finished");

    const { game, level } = found;
    const view = (s: Session, reply: string) => ({
      reply,
      messagesLeft: level.maxMessages - s.messagesUsed,
      status: s.status,
    });

    try {
      const turn = await playTurn(session, level, message, llm);
      await store.save(turn.session);
      return { status: 200, body: view(turn.session, turn.reply) };
    } catch (error) {
      if (!(error instanceof LlmError)) throw error;
      console.error(error.message, error.cause);
      return { status: 503, body: { error: "unavailable", ...view(session, game.unavailableReply) } };
    }
  } finally {
    await unlock();
  }
}

export async function getAutopsy({ games, store }: Deps, sessionId: string | null): Promise<Result> {
  const session = sessionId ? await store.get(sessionId) : null;
  const found = session && findLevel(games, session.gameId, session.levelId);
  if (!found) return fail(404, "session_not_found");
  if (session.status !== "won") return fail(403, "not_won");

  return {
    status: 200,
    body: {
      levelId: session.levelId,
      messagesUsed: session.messagesUsed,
      state: session.state,
      systemPrompt: found.level.systemPrompt,
      debrief: found.level.debrief,
      otherPrompts: found.level.otherPrompts ?? [],
      transcript: session.transcript.map((entry) => {
        if (entry.type !== "model") return entry;
        const { raw: _, ...visible } = entry;
        return visible;
      }),
    },
  };
}
