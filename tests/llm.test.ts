import { afterEach, expect, it, vi } from "vitest";
import { playTurn, type Session } from "@/lib/engine";
import { night1 } from "@/lib/games/pawnshop/nights/night1";
import { callLlm, LlmError } from "@/lib/llm";

// Prueba la integración real con el SDK sustituyendo solo la red.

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
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(respond([call]))
    .mockResolvedValueOnce(respond([message, { ...message, id: "m2" }]))
    .mockResolvedValueOnce(Response.json({ error: { message: "no" } }, { status: 400 }));
  vi.stubGlobal("fetch", fetchMock);

  const turn = await playTurn(session, night1, "700", callLlm);
  expect(turn.reply).toBe("No le llega.");

  const [first, second] = fetchMock.mock.calls.map(([, init]) => JSON.parse(init!.body as string));
  expect(first).toMatchObject({ store: false, parallel_tool_calls: false, reasoning: { effort: "none" } });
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
