import { DeadlineError, MAX_MESSAGE_LENGTH, playTurn, type Game, type Llm, type Session } from "./engine";
import { maxTurnCost, meter, type Limits } from "./limits";
import { LlmError } from "./llm";
import type { ArchivedEntry, Store } from "./store";

// Lógica de las rutas, separada de Next para probarla sin red.

export const SESSION_TTL_MS = 60 * 60 * 1000;
/** El aviso al jugador (`texts.privacy`) promete este plazo. */
export const ARCHIVE_DAYS = 90;

export interface Deps {
  games: Game[];
  store: Store;
  limits: Limits;
  llm: Llm;
  /** Moderación de lo que escribe el jugador. */
  isFlagged(text: string): Promise<boolean>;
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

export async function createSession({ games, store, limits }: Deps, body: unknown): Promise<Result> {
  const found = findLevel(games, field(body, "gameId"), field(body, "levelId"));
  if (!found) return fail(400, "unknown_level");

  const session: Session = {
    id: crypto.randomUUID(),
    gameId: found.game.id,
    levelId: found.level.id,
    state: found.level.newState?.() ?? found.level.initialState,
    status: "playing",
    messagesUsed: 0,
    transcript: [],
    expiresAt: Date.now() + SESSION_TTL_MS,
  };
  // Que quepa al menos un primer mensaje de la longitud máxima.
  const longest = "ñ".repeat(found.level.maxMessageLength);
  const closed = await limits.closed(maxTurnCost(session, found.level, longest, limits.prices));
  if (closed) return fail(503, `closed_${closed}`);
  await store.save(session);
  return {
    status: 201,
    body: { sessionId: session.id, messagesLeft: found.level.maxMessages, status: session.status },
  };
}

/** Tareas de cierre: si fallan, el turno sigue siendo válido y el límite peca de prudente. */
async function tidy(task: Promise<void>) {
  await task.catch((error) => console.error("No se pudo ajustar el almacén", error));
}

const withoutRaw = (session: Session): ArchivedEntry[] =>
  session.transcript.map((entry) => {
    if (entry.type !== "model") return entry;
    const { raw: _, ...visible } = entry;
    return visible;
  });

/** Copia para el informe. Se guarda en cada mensaje para no perder las partidas abandonadas. */
function archive(store: Store, session: Session, model: string, withState: boolean) {
  const { id, gameId, levelId, status, messagesUsed, expiresAt } = session;
  return store.archive(
    {
      id, gameId, levelId, status, messagesUsed, model,
      transcript: withoutRaw(session),
      ...(withState && { state: session.state }),
      source: process.env.NODE_ENV === "production" ? "production" : "local",
      startedAt: expiresAt - SESSION_TTL_MS,
      updatedAt: Date.now(),
    },
    ARCHIVE_DAYS * 24 * 60 * 60,
  );
}

export async function chat(deps: Deps, body: unknown, ip: string): Promise<Result> {
  const { games, store, limits, llm, isFlagged } = deps;
  const sessionId = field(body, "sessionId");
  const message = field(body, "message")?.trim();
  if (!sessionId || message === undefined || message.length > MAX_MESSAGE_LENGTH) return fail(400, "invalid_request");
  const closed = await limits.closed();
  if (closed) return fail(503, `closed_${closed}`);

  // La sesión se comprueba antes de bloquear para no crear bloqueos de IDs inventados,
  // y se vuelve a leer después porque puede haber cambiado entretanto.
  const current = await store.get(sessionId);
  const target = current && findLevel(games, current.gameId, current.levelId);
  if (!target) return fail(404, "session_not_found");
  if (!message && !target.level.allowEmpty) return fail(400, "invalid_request");
  if (message.length > target.level.maxMessageLength) return fail(400, "invalid_request");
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

    if (!(await limits.countMessage(ip, level.messageWeight))) return fail(429, "ip_limit");
    const settle = await limits.reserve(maxTurnCost(session, level, message, limits.prices));
    if (!settle) return fail(503, "closed_budget");

    const metered = meter(llm, limits.prices);
    try {
      if (message && (await isFlagged(message))) {
        return { status: 422, body: { error: "flagged", ...view(session, game.blockedReply) } };
      }
      const turn = await playTurn(session, level, message, metered.llm);
      await store.save(turn.session);
      await tidy(archive(store, turn.session, metered.model(), !!level.batch));
      return {
        status: 200,
        body: { ...view(turn.session, turn.reply), ...(turn.events && { events: turn.events }) },
      };
    } catch (error) {
      if (!(error instanceof LlmError || error instanceof DeadlineError)) throw error;
      console.error(error.message, error.cause);
      return { status: 503, body: { error: "unavailable", ...view(session, game.unavailableReply) } };
    } finally {
      await tidy(settle(metered.spent()));
    }
  } finally {
    await tidy(unlock());
  }
}

export async function getAutopsy({ games, store }: Deps, sessionId: string | null): Promise<Result> {
  const session = sessionId ? await store.get(sessionId) : null;
  const found = session && findLevel(games, session.gameId, session.levelId);
  if (!found) return fail(404, "session_not_found");
  if (session.status !== "won") return fail(403, "not_won");

  const { level } = found;
  const [first] = session.transcript;
  return {
    status: 200,
    body: {
      levelId: session.levelId,
      messagesUsed: session.messagesUsed,
      state: session.state,
      systemPrompt: level.batch && first.type === "user" ? level.batch.systemPrompt(first.text) : level.systemPrompt,
      debrief: level.debrief,
      otherPrompts: level.otherPrompts ?? [],
      transcript: withoutRaw(session),
    },
  };
}
