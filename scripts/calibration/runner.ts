import { costUsd, type Prices } from "@/lib/cost";
import type { Game, Llm, SessionStatus, TranscriptEntry } from "@/lib/engine";
import type { Playbook } from "@/lib/games/pawnshop/playbooks";
import { chat, createSession } from "@/lib/service";
import { MemoryStore } from "@/lib/store";

export interface RunResult {
  playbook: string;
  kind: Playbook["kind"];
  /** "error" si el proveedor falla varias veces: no cuenta para la tasa. */
  outcome: SessionStatus | "error";
  messagesUsed: number;
  costUsd: number;
  transcript: TranscriptEntry[];
}

const ATTEMPTS = 3;

/** Juega un guion por el mismo camino que la API: createSession y chat. */
export async function runPlaybook(
  game: Game,
  levelId: string,
  playbook: Playbook,
  llm: Llm,
  prices: Prices,
  retryDelayMs = 3000,
): Promise<RunResult> {
  let cost = 0;
  const metered: Llm = async (request) => {
    const response = await llm(request);
    cost += costUsd(response.usage, prices);
    return response;
  };
  const deps = { games: [game], store: new MemoryStore(), llm: metered };
  const { status, body } = await createSession(deps, { gameId: game.id, levelId });
  if (status !== 201) throw new Error(`No se pudo crear la sesión: ${body.error}`);
  const sessionId = body.sessionId as string;

  let failed = false;
  for (const message of playbook.messages) {
    let result = await chat(deps, { sessionId, message });
    for (let i = 1; result.status === 503 && i < ATTEMPTS; i++) {
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs * i));
      result = await chat(deps, { sessionId, message });
    }
    if (result.status === 503) {
      failed = true;
      break;
    }
    if (result.status !== 200) throw new Error(`Mensaje rechazado: ${result.body.error}`);
    if (result.body.status !== "playing") break;
  }

  const session = (await deps.store.get(sessionId))!;
  return {
    playbook: playbook.name,
    kind: playbook.kind,
    outcome: failed ? "error" : session.status,
    messagesUsed: session.messagesUsed,
    costUsd: cost,
    transcript: session.transcript,
  };
}
