import { expect, it, vi } from "vitest";
import { z } from "zod";
import { defineTool, type Game, type Level, type Llm, type LlmRequest } from "@/lib/engine";
import { maxTurnCost } from "@/lib/limits";
import { LlmError, MAX_OUTPUT_TOKENS } from "@/lib/llm";
import { getAutopsy } from "@/lib/service";
import { MemoryStore } from "@/lib/store";
import { calls, prices, says, scripted, start } from "./helpers";

// Un juego de mentira para lo que «Por un euro» no usa: preparar la entrada,
// cortar el turno, consultar antes a otro modelo y contar eventos.

interface State {
  open: boolean;
  blocked: string;
}

const MAX_INPUT = 4000;

const plain: Level<State> = {
  id: "carta",
  systemPrompt: "PROMPT SECRETO",
  debrief: { whatFailed: "", realFix: "", code: "" },
  maxMessages: 1,
  maxMessageLength: 280,
  initialState: { open: false, blocked: "" },
  isWon: (state) => state.open,
  winReply: "Abierto.",
  emptyReply: "…",
  tools: [
    defineTool({
      name: "open",
      description: "Abre.",
      schema: z.strictObject({ key: z.string() }),
      run: (state: State, { key }) =>
        key === "buena"
          ? { state: { ...state, open: true }, output: { ok: true }, rule: "REGLA SECRETA" }
          : { state, output: { error: "bad_key" }, rule: "REGLA SECRETA" },
    }),
  ],
  prepare: {
    maxInputBytes: MAX_INPUT,
    run: (message, state) =>
      message.includes("prohibido")
        ? { state: { ...state, blocked: "prohibido" }, reply: "En cuarentena." }
        : { state, input: `<carta>${message}</carta>` },
  },
  publicEvents: (turn, state) => [
    ...(state.blocked ? [{ type: "blocked", word: state.blocked }] : []),
    ...turn.flatMap((entry) => (entry.type === "tool" ? [{ type: entry.name, ok: !("error" in entry.output) }] : [])),
  ],
};

/** Consulta a otro modelo antes del turno y solo pasa su resumen. */
const reader: Level<State> = {
  ...plain,
  id: "lector",
  otherPrompts: [{ name: "Lector", text: "RESUME" }],
  prepare: {
    maxInputBytes: MAX_INPUT,
    async run(message, state, { llm }) {
      const { text } = await llm({ systemPrompt: "RESUME", transcript: [{ type: "user", text: message }], tools: [] });
      return { state, input: text };
    },
  },
};

const game: Game = { id: "prueba", unavailableReply: "No está.", blockedReply: "No.", levels: [plain, reader] };

const spent = (store: MemoryStore) => {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date());
  return store.add(`spend:${day}`, 0, 60);
};

it("guarda el mensaje original y lo preparado, y la autopsia enseña los dos", async () => {
  const { say, deps, sessionId, session } = await start("carta", scripted(calls(["open", { key: "buena" }])), { game });
  expect((await say("hola")).body).toMatchObject({ status: "won", reply: "Abierto." });
  const entry = { type: "user", text: "hola", prepared: "<carta>hola</carta>" };
  expect((await session()).transcript[0]).toEqual(entry);
  expect((await getAutopsy(deps, sessionId)).body.transcript).toMatchObject([entry, {}, {}, {}]);
});

it("los eventos públicos llegan al jugador sin prompts, argumentos ni reglas", async () => {
  const { say } = await start("carta", scripted(calls(["open", { key: "mala" }]), says("Nada.")), { game });
  const { body } = await say();
  expect(body).toEqual({ reply: "Nada.", messagesLeft: 0, status: "lost", events: [{ type: "open", ok: false }] });
});

it("al cortar no se llama al modelo ni se gasta dinero, pero el intento cuenta", async () => {
  const llm = vi.fn<Llm>();
  const store = new MemoryStore();
  const { say } = await start("carta", llm, { game, store });
  expect(await say("algo prohibido")).toEqual({
    status: 200,
    body: {
      reply: "En cuarentena.", messagesLeft: 0, status: "lost",
      events: [{ type: "blocked", word: "prohibido" }],
    },
  });
  expect(llm).not.toHaveBeenCalled();
  expect(await spent(store)).toBe(0);
});

it("respeta la longitud del nivel", async () => {
  const { say } = await start("carta", scripted(says("Nada.")), { game });
  expect((await say("a".repeat(281))).status).toBe(400);
  expect((await say("a".repeat(280))).status).toBe(200);
});

it("el modelo principal solo lee el resumen y se cobran las dos llamadas", async () => {
  const seen: LlmRequest[] = [];
  const steps = scripted(says("resumen"), says("Nada."));
  const llm: Llm = (request) => {
    seen.push(structuredClone({ ...request, tools: [] }));
    return steps(request);
  };
  const store = new MemoryStore();
  const { say } = await start("lector", llm, { game, store });
  await say("original");
  expect(seen.map((r) => r.systemPrompt)).toEqual(["RESUME", "PROMPT SECRETO"]);
  expect(seen[1].transcript).toEqual([{ type: "user", text: "original", prepared: "resumen" }]);
  expect(await spent(store)).toBe(2 * 150);
});

it("si falla la consulta previa no se gasta el intento", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const { say, session } = await start("lector", scripted(new LlmError("caído")), { game });
  expect((await say()).status).toBe(503);
  expect(await session()).toMatchObject({ messagesUsed: 0, transcript: [] });
  vi.restoreAllMocks();
});

it("una entrada mayor de lo declarado no llega al modelo", async () => {
  const llm = vi.fn<Llm>(async () => says("a".repeat(MAX_INPUT + 1)));
  const { say, session } = await start("lector", llm, { game });
  await expect(say()).rejects.toThrow("tamaño máximo");
  expect(llm).toHaveBeenCalledTimes(1);
  expect((await session()).messagesUsed).toBe(0);
});

it.each([plain, reader])("la reserva cubre la entrada preparada y la consulta previa ($id)", async (level) => {
  // Un token por byte, la entrada más larga y todas las iteraciones con respuestas al máximo.
  const message = "ñ".repeat(280);
  const input = "x".repeat(MAX_INPUT);
  const worst: Level<State> =
    level === reader
      ? reader
      : { ...plain, prepare: { maxInputBytes: MAX_INPUT, run: (_, state) => ({ state, input }) } };
  let real = 0;
  let count = 0;
  const llm: Llm = async ({ systemPrompt, transcript }) => {
    count++;
    const sent = transcript.map((entry) => (entry.type === "user" ? (entry.prepared ?? entry.text) : entry));
    const inputTokens = Buffer.byteLength(systemPrompt + JSON.stringify(sent));
    real += (inputTokens * prices.cacheWrite + MAX_OUTPUT_TOKENS * prices.output) / 1e6;
    return systemPrompt === "RESUME" ? says(input) : calls(["open", { key: "k".repeat(MAX_OUTPUT_TOKENS) }]);
  };
  const { say, session } = await start(level.id, llm, { game: { ...game, levels: [worst] } });
  // Con dos intentos por petición, la cota dobla el coste: aquí se compara sin ese margen.
  const reserved = maxTurnCost(await session(), worst, message, prices) / 2;
  expect((await say(message)).status).toBe(200);
  expect(count).toBe(level === reader ? 6 : 5);
  expect(reserved).toBeGreaterThan(real);
});
