import type { Game, Llm, LlmResponse } from "@/lib/engine";
import { pawnshop } from "@/lib/games/pawnshop";
import { createLimits, type LimitsConfig } from "@/lib/limits";
import { chat, createSession, type Deps } from "@/lib/service";
import { MemoryStore, type Store } from "@/lib/store";

let nextCall = 0;

const meta = {
  model: "falso",
  usage: { inputTokens: 1000, cachedTokens: 0, cacheWriteTokens: 0, outputTokens: 100 },
};

export const says = (text: string): LlmResponse => ({ text, toolCalls: [], raw: [{ text }], ...meta });

export const calls = (...tools: [name: string, args: unknown][]): LlmResponse => ({
  text: "",
  raw: [],
  ...meta,
  toolCalls: tools.map(([name, args]) => ({
    callId: `call-${nextCall++}`,
    name,
    args: typeof args === "string" ? args : JSON.stringify(args),
  })),
});

/** Modelo falso: devuelve las respuestas en orden y lanza las que sean errores. */
export function scripted(...steps: (LlmResponse | Error)[]) {
  const llm: Llm = async () => {
    const step = steps.shift();
    if (!step) throw new Error("El guion se ha quedado sin respuestas");
    if (step instanceof Error) throw step;
    return step;
  };
  return llm;
}

export const prices = { input: 0.1, cached: 0.01, cacheWrite: 0.125, output: 0.5 };

interface Options {
  game?: Game;
  store?: Store;
  limits?: Partial<LimitsConfig>;
  isFlagged?: Deps["isFlagged"];
}

export function makeDeps(llm: Llm, { game = pawnshop, store = new MemoryStore(), limits, isFlagged }: Options = {}): Deps {
  const config = { enabled: true, dailyBudgetUsd: 1, dailyMessagesPerIp: 200, ipSalt: "sal", prices, ...limits };
  return {
    games: [game],
    store,
    limits: createLimits(store, config),
    llm,
    isFlagged: isFlagged ?? (async () => false),
  };
}

export async function start(levelId: string, llm: Llm, options?: Options) {
  const deps = makeDeps(llm, options);
  const { body } = await createSession(deps, { gameId: deps.games[0].id, levelId });
  const sessionId = body.sessionId as string;
  return {
    deps,
    sessionId,
    say: (message = "hola", ip = "1.1.1.1") => chat(deps, { sessionId, message }, ip),
    session: async () => (await deps.store.get(sessionId))!,
  };
}
