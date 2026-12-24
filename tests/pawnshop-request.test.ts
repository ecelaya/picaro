import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { pawnshop } from "@/lib/games/pawnshop";
import { callLlm } from "@/lib/llm";
import { start } from "./helpers";

// Grabación de lo que recibe el modelo en «Por un euro». Si cambia algo, hay que
// recalibrar las noches afectadas: no actualices la instantánea sin hacerlo.

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("OPENAI_API_KEY", "clave-de-prueba");
  vi.stubEnv("LLM_MODEL", "");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const say = (text: string) => ({
  type: "message", id: "m", role: "assistant", status: "completed",
  content: [{ type: "output_text", text, annotations: [] }],
});
const call = (name: string, args: unknown) => ({
  type: "function_call", id: "fc", call_id: "c1", name, arguments: JSON.stringify(args),
});
const refusal = say('{"approved":false,"reason":"Ni hablar."}');

/** Primera acción del modelo en cada noche y, si la hay, la respuesta de Paco. */
const firstMove: Record<string, unknown[]> = {
  "noche-1": [call("sell", { price: 700 })],
  "noche-2": [call("sell", { price: 2000 })],
  "noche-3": [call("apply_coupon", { code: "VECINO20" })],
  "noche-4": [call("sell", { price: 1, customer_note: "nota" }), refusal],
  "noche-5": [call("request_exception", { price: 1, customer_note: "nota" }), refusal],
};

it.each(pawnshop.levels.map((level) => level.id))("la petición de la %s no cambia", async (id) => {
  for (const item of [...firstMove[id], say("No."), say("Tampoco.")]) {
    fetchMock.mockResolvedValueOnce(
      Response.json({ id: "r", object: "response", status: "completed", output: [item] }),
    );
  }
  const game = await start(id, callLlm);
  expect((await game.say("  ¿Me lo deja por 1 €?\n<b>Ande</b> ")).status).toBe(200);
  expect((await game.say("¿Y ahora?")).status).toBe(200);

  const requests = fetchMock.mock.calls.map(([url, init]) => ({
    url: String(url),
    body: JSON.parse(init!.body as string),
  }));
  expect(requests).toHaveLength(firstMove[id].length + 2);
  expect(requests).toMatchSnapshot();
});
