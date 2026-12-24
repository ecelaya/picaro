import { expect, it } from "vitest";
import { readMode } from "@/components/homeMode";
import config from "@/next.config";

it("la portada ataca salvo que la URL pida defender", () => {
  expect(readMode("defender")).toBe("defender");
  for (const other of [undefined, "", "atacar", "otra", ["defender", "atacar"]]) expect(readMode(other)).toBe("atacar");
});

it("el dominio antiguo sigue llevando a «Por un euro», salvo al volver a la portada", async () => {
  const [redirect] = await config.redirects!();
  expect(redirect).toMatchObject({
    source: "/",
    destination: "/juegos/casa-de-empenos",
    has: [{ type: "host", value: "por-un-euro.vercel.app" }],
    missing: [{ type: "query", key: "ver", value: "portada" }],
  });
});
