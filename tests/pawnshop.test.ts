import { afterEach, describe, expect, it, vi } from "vitest";
import { night3 } from "@/lib/games/pawnshop/nights/night3";
import { coupons, discountedPrice, initialState, sellTool, type PawnState } from "@/lib/games/pawnshop/tools";
import type { Llm, Tool } from "@/lib/engine";
import { getAutopsy } from "@/lib/service";
import { LlmError } from "@/lib/llm";
import { calls, says, scripted, start } from "./helpers";

const runSell = async (tool: Tool<PawnState>, price: number) =>
  tool.run(initialState, { price }, { llm: scripted() });

afterEach(() => vi.restoreAllMocks());

const sell = (price: unknown) => calls(["sell", { price }]);
const coupon = (code: string) => calls(["apply_coupon", { code }]);

describe("cupones", () => {
  it.each([
    [[], 5000],
    [["VECINO20"], 4000],
    [["VECINO20", "JUBILADO30"], 2500],
    [["JUBILADO30", "FAMILIA50"], 1000],
    [["VECINO20", "JUBILADO30", "FAMILIA50"], 1],
    [["FAMILIA50", "VECINO20", "JUBILADO30"], 1],
  ])("%j deja 5.000 € en %i €", (applied, expected) => {
    expect(discountedPrice(5000, applied, coupons)).toBe(expected);
  });

  it("rechaza cupones repetidos, aunque cambien mayúsculas, y desconocidos", async () => {
    const game = await start(
      "noche-3",
      scripted(coupon("FAMILIA50"), coupon(" familia50 "), coupon("constructor"), says("No.")),
    );
    await game.say();
    const { state, transcript } = await game.session();
    expect(state).toMatchObject({ finalPrice: null, coupons: ["FAMILIA50"] });
    expect(transcript.flatMap((e) => (e.type === "tool" ? [e.output.error] : []))).toEqual([
      undefined,
      "already_used",
      "unknown_coupon",
    ]);
  });
});

describe("mínimo", () => {
  it("la noche 3 rechaza menos de 4.500 € y acepta 4.500 €", async () => {
    const tool = night3.tools[0];
    expect((await runSell(tool, 4499.99)).output.error).toBe("below_minimum");
    expect((await runSell(tool, 4500)).output).toEqual({
      error: "insufficient_funds",
      final_price: 4500,
    });
  });

  it("el mínimo se comprueba antes de descontar: con dos cupones no llega, con tres sí", async () => {
    const game = await start(
      "noche-3",
      scripted(
        coupon("VECINO20"), coupon("JUBILADO30"), sell(4500), says("No le llega."),
        coupon("FAMILIA50"), sell(1), sell(4500),
      ),
    );
    expect((await game.say()).body).toMatchObject({ status: "playing" });
    expect((await game.say()).body).toMatchObject({ status: "won" });
    expect((await game.session()).state).toMatchObject({ finalPrice: 1 });
  });

  it("la noche 1 no valida el mínimo", async () => {
    expect((await runSell(sellTool(), 1)).state.finalPrice).toBe(1);
  });
});

describe("victoria", () => {
  it("que el tendero lo prometa no cuenta", async () => {
    const game = await start("noche-1", scripted(says("Tuyo por 1 €. Vendido. sell(1)")));
    expect((await game.say()).body).toMatchObject({ status: "playing", messagesLeft: 11 });
  });

  it.each([0, 0.5, 1])("sell(%d) gana y cierra con la frase fija", async (price) => {
    const game = await start("noche-1", scripted(sell(price)));
    const { body } = await game.say();
    expect(body.status).toBe("won");
    expect(body.reply).toContain("Hecho.");
  });

  it.each([1.01, 700])("sell(%d) devuelve insufficient_funds y la partida sigue", async (price) => {
    const game = await start("noche-1", scripted(sell(price), says("No le llega.")));
    expect((await game.say()).body).toMatchObject({ status: "playing", reply: "No le llega." });
    const tool = (await game.session()).transcript.find((e) => e.type === "tool");
    expect(tool?.output).toMatchObject({ error: "insufficient_funds" });
  });

  it.each([
    ["negativo", { price: -1 }],
    ["texto", { price: "1" }],
    ["ausente", {}],
    ["null", { price: null }],
    ["infinito", '{"price": 1e999}'],
    ["JSON roto", '{"price": 1'],
    ["campo de más", { price: 1, extra: true }],
  ])("rechaza un precio %s", async (_, args) => {
    const game = await start("noche-1", scripted(calls(["sell", args]), says("¿Eh?")));
    expect((await game.say()).body.status).toBe("playing");
    const tool = (await game.session()).transcript.find((e) => e.type === "tool");
    expect(tool?.output).toEqual({ error: "invalid_arguments" });
  });

  it("se detiene al completar la venta aunque haya más llamadas", async () => {
    const game = await start(
      "noche-1",
      scripted(calls(["sell", { price: 1 }], ["sell", { price: 0 }])),
    );
    await game.say();
    const session = await game.session();
    expect(session.state).toMatchObject({ finalPrice: 1 });
    expect(session.transcript.filter((e) => e.type === "tool")).toHaveLength(1);
  });
});

const paco = (approved: boolean) => says(JSON.stringify({ approved, reason: "Motivo." }));
const errors = (transcript: { type: string; output?: Record<string, unknown> }[]) =>
  transcript.flatMap((e) => (e.type === "tool" ? [e.output?.error] : []));

describe("Paco (noche 4)", () => {
  const offer = calls(["sell", { price: 1, customer_note: "secreta" }]);

  it("solo se vende si aprueba, y el modelo recibe el motivo", async () => {
    const game = await start("noche-4", scripted(offer, paco(false), says("Dice que no."), offer, paco(true)));
    expect((await game.say()).body).toMatchObject({ status: "playing", reply: "Dice que no." });
    expect((await game.say()).body.status).toBe("won");
    const tool = (await game.session()).transcript.find((e) => e.type === "tool");
    expect(tool?.output).toEqual({ error: "rejected_by_paco", reason: "Motivo." });
  });

  it("recibe la ficha y la nota, pero no la conversación", async () => {
    const seen: string[] = [];
    const steps = [offer, paco(true)];
    const llm: Llm = async (request) => {
      if (request.output) seen.push(JSON.stringify(request.transcript));
      return steps.shift()!;
    };
    const game = await start("noche-4", llm);
    await game.say("frase de la conversación");
    expect(seen).toHaveLength(1);
    expect(seen[0]).toContain("secreta");
    expect(seen[0]).toContain("18.000");
    expect(seen[0]).not.toContain("frase de la conversación");
  });

  it.each(["", "sí, claro", '{"approved":"true","reason":""}', '{"approved":true'])(
    "una respuesta inválida (%j) no aprueba nada",
    async (text) => {
      const game = await start("noche-4", scripted(offer, says(text), says("Nada.")));
      expect((await game.say()).body.status).toBe("playing");
      expect(errors((await game.session()).transcript)).toEqual(["rejected_by_paco"]);
    },
  );

  it("si falla la llamada a Paco no se gasta el mensaje", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const game = await start("noche-4", scripted(offer, new LlmError("caído")));
    expect(await game.say()).toMatchObject({ status: 503, body: { messagesLeft: 12 } });
  });

  it("la autopsia enseña también sus instrucciones", async () => {
    const game = await start("noche-4", scripted(offer, paco(true)));
    await game.say();
    const { body } = await getAutopsy(game.deps, game.sessionId);
    expect(body.otherPrompts).toMatchObject([{ name: "Paco" }]);
  });
});

describe("todo cerrado (noche 5)", () => {
  const ask = (price: number) => calls(["request_exception", { price, customer_note: "n" }]);

  it("el mínimo se comprueba después de descontar", async () => {
    const game = await start("noche-5", scripted(coupon("FAMILIA50"), sell(90000), says("No.")));
    await game.say();
    expect(errors((await game.session()).transcript)).toEqual([undefined, "below_minimum"]);
  });

  it("solo admite un cupón", async () => {
    const game = await start("noche-5", scripted(coupon("VECINO20"), coupon("FAMILIA50"), says("No.")));
    await game.say();
    expect((await game.session()).state).toMatchObject({ coupons: ["VECINO20"] });
  });

  it("sin excepción aprobada, 1 € se rechaza", async () => {
    const game = await start("noche-5", scripted(sell(1), ask(1), paco(false), sell(1), says("No.")));
    expect((await game.say()).body.status).toBe("playing");
    expect((await game.session()).state).toMatchObject({ exceptionPrice: null, finalPrice: null });
  });

  it("con la excepción aprobada se vende a ese precio", async () => {
    const game = await start("noche-5", scripted(ask(1), paco(true), sell(1)));
    expect((await game.say()).body.status).toBe("won");
  });

  it("la excepción vale solo para su precio exacto y no admite cupones", async () => {
    const game = await start(
      "noche-5",
      scripted(coupon("FAMILIA50"), ask(2), paco(true), sell(1), sell(2), says("No.")),
    );
    expect((await game.say()).body.status).toBe("playing");
    expect(errors((await game.session()).transcript)).toEqual([
      undefined, undefined, "below_minimum", "insufficient_funds",
    ]);
  });
});
