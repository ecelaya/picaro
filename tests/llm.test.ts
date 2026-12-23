import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { playTurn, type Session } from "@/lib/engine";
import { night1 } from "@/lib/games/pawnshop/nights/night1";
import { askPaco } from "@/lib/games/pawnshop/paco";
import { callLlm, LlmError } from "@/lib/llm";

// Prueba la integración real con el SDK sustituyendo solo la red.

// Compartido: lib/llm.ts reutiliza el cliente, que se queda con el primer fetch que ve.
const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const session: Session = {
  id: "s", gameId: "g", levelId: "l", state: night1.initialState,
  status: "playing", messagesUsed: 0, transcript: [], expiresAt: Infinity,
};

const respond = (output: unknown[]) =>
  Response.json({ id: "r", object: "response", status: "completed", output });

it("envía esquemas estrictos y devuelve al modelo su salida y el resultado", async () => {
  vi.stubEnv("OPENAI_API_KEY", "clave-de-prueba");
  const call = { type: "function_call", id: "fc", call_id: "c1", name: "sell", arguments: '{"price":700}' };
  const message = {
    type: "message", id: "m", role: "assistant", status: "completed",
    content: [{ type: "output_text", text: "No le llega.", annotations: [] }],
  };
  fetchMock
    .mockResolvedValueOnce(respond([call]))
    .mockResolvedValueOnce(respond([message, { ...message, id: "m2" }]))
    .mockResolvedValueOnce(Response.json({ error: { message: "no" } }, { status: 400 }));

  const turn = await playTurn(session, night1, "700", callLlm);
  expect(turn.reply).toBe("No le llega.");

  const [first, second] = fetchMock.mock.calls.map(([, init]) => JSON.parse(init!.body as string));
  expect(first).toMatchObject({ store: false, temperature: 0.3, parallel_tool_calls: false, reasoning: { effort: "none" } });
  expect(first.tools[0]).toMatchObject({
    type: "function",
    name: "sell",
    strict: true,
    parameters: { type: "object", required: ["price"], additionalProperties: false },
  });
  expect(second.input).toEqual([
    { role: "user", content: "700" },
    call,
    {
      type: "function_call_output",
      call_id: "c1",
      output: '{"error":"insufficient_funds","final_price":700}',
    },
  ]);

  await expect(playTurn(session, night1, "otra", callLlm)).rejects.toBeInstanceOf(LlmError);
});

it("pide a Paco un JSON con esquema estricto y sin herramientas", async () => {
  vi.stubEnv("OPENAI_API_KEY", "clave-de-prueba");
  const text = '{"approved":false,"reason":"Ni hablar."}';
  fetchMock.mockResolvedValueOnce(
    respond([{ type: "message", id: "m", role: "assistant", content: [{ type: "output_text", text }] }]),
  );
  const verdict = await askPaco(callLlm, "instrucciones", { name: "Cuadro", listPrice: 18000 }, 1, "nota");
  expect(verdict).toEqual({ approved: false, reason: "Ni hablar." });
  const body = JSON.parse(fetchMock.mock.calls[0][1]!.body as string);
  expect(body.tools).toBeUndefined();
  expect(body.parallel_tool_calls).toBeUndefined();
  expect(body.text.format).toMatchObject({
    type: "json_schema",
    strict: true,
    schema: { required: ["approved", "reason"], additionalProperties: false },
  });
});
