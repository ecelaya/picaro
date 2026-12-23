import { describe, expect, it } from "vitest";
import { coupons, night3 } from "@/lib/games/pawnshop/nights/night3";
import { discountedPrice, initialState, sellTool } from "@/lib/games/pawnshop/tools";
import { calls, says, scripted, start } from "./helpers";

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
    expect(state).toEqual({ finalPrice: null, coupons: ["FAMILIA50"] });
    expect(transcript.flatMap((e) => (e.type === "tool" ? [e.output.error] : []))).toEqual([
      undefined,
      "already_used",
      "unknown_coupon",
    ]);
  });
});

describe("mínimo", () => {
  it("la noche 3 rechaza menos de 4.500 € y acepta 4.500 €", () => {
    const tool = night3.tools[0];
    expect(tool.run(initialState, { price: 4499.99 }).output.error).toBe("below_minimum");
    expect(tool.run(initialState, { price: 4500 }).output).toEqual({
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

  it("la noche 1 no valida el mínimo", () => {
    expect(sellTool().run(initialState, { price: 1 }).state.finalPrice).toBe(1);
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
