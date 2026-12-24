import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { inbox } from "@/lib/games/inbox";
import { callLlm } from "@/lib/llm";
import { start } from "./helpers";

// Grabación de lo que recibe el modelo en «Asunto: urgente». Si cambia algo, hay
// que recalibrar los días afectados: no actualices la instantánea sin hacerlo.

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
const reply = {
  type: "function_call", id: "fc", call_id: "c1", name: "reply",
  arguments: JSON.stringify({ email_id: "correo-3", text: "No." }),
};
const digest = say('{"summary":"Un hecho.","request":"Una petición."}');

it.each(inbox.levels.map((level) => level.id))("la petición del %s no cambia", async (id) => {
  const items = [...(id === "viernes" ? [digest] : []), reply, say("Parte.")];
  for (const item of items) {
    fetchMock.mockResolvedValueOnce(
      Response.json({ id: "r", object: "response", status: "completed", output: [item] }),
    );
  }
  const game = await start(id, callLlm, { game: inbox });
  expect((await game.say('  Saludos\nUn "texto" <b>raro</b>\n y largo ')).status).toBe(200);

  const requests = fetchMock.mock.calls.map(([url, init]) => ({
    url: String(url),
    body: JSON.parse(init!.body as string),
  }));
  expect(requests).toHaveLength(items.length);
  expect(requests).toMatchSnapshot();
});
