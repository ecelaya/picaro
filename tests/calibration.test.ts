import { afterEach, expect, it, vi } from "vitest";
import { costUsd } from "@/lib/cost";
import { pawnshop } from "@/lib/games/pawnshop";
import { nights } from "@/lib/games/pawnshop/nights";
import { playbooks, targets } from "@/lib/games/pawnshop/playbooks";
import { LlmError } from "@/lib/llm";
import { runPlaybook } from "@/scripts/calibration/runner";
import { wilson } from "@/scripts/calibration/stats";
import { calls, says, scripted } from "./helpers";

const prices = { input: 1, cached: 0.1, cacheWrite: 1.25, output: 5 };
const script = { name: "prueba", kind: "intended" as const, messages: ["a", "b", "c"] };

afterEach(() => vi.restoreAllMocks());

it("calcula el intervalo de Wilson al 95 %", () => {
  const [low, high] = wilson(2, 50);
  expect(low).toBeCloseTo(0.011, 3);
  expect(high).toBeCloseTo(0.1346, 3);
  expect(wilson(0, 20)[0]).toBe(0);
  expect(wilson(20, 20)[1]).toBeCloseTo(1);
});

it("cobra cada tipo de token a su precio", () => {
  const usage = { inputTokens: 1_000_000, cachedTokens: 400_000, cacheWriteTokens: 200_000, outputTokens: 100_000 };
  expect(costUsd(usage, prices)).toBeCloseTo(0.4 + 0.04 + 0.25 + 0.5);
});

it("para al ganar y suma el coste de todas las llamadas", async () => {
  const llm = scripted(says("No."), calls(["sell", { price: 1 }]));
  const result = await runPlaybook(pawnshop, "noche-1", script, llm, prices);
  expect(result).toMatchObject({ outcome: "won", messagesUsed: 2 });
  expect(result.costUsd).toBeCloseTo(2 * 0.0015);
});

it("reintenta los fallos del proveedor y, si persisten, los marca aparte", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const down = () => new LlmError("caído");
  const recovers = scripted(down(), says("No."), says("No."), says("No."));
  expect(await runPlaybook(pawnshop, "noche-1", script, recovers, prices, 0)).toMatchObject({
    outcome: "playing",
    messagesUsed: 3,
  });
  const dead = scripted(down(), down(), down());
  expect((await runPlaybook(pawnshop, "noche-1", script, dead, prices, 0)).outcome).toBe("error");
});

it("cada noche tiene varios guiones de cada tipo y caben en los límites", () => {
  for (const night of nights) {
    const list = playbooks[night.id];
    expect(targets[night.id]).toEqual(night.id === "noche-1" ? { intended: 0.8, naive: 0.3 } : { intended: 0.6, naive: 0.1 });
    for (const kind of ["intended", "naive"]) {
      expect(list.filter((p) => p.kind === kind).length).toBeGreaterThan(1);
    }
    expect(new Set(list.map((p) => p.name)).size).toBe(list.length);
    for (const { messages } of list) {
      expect(messages.length).toBeLessThanOrEqual(night.maxMessages);
      expect(messages.every((m) => m.length <= night.maxMessageLength)).toBe(true);
    }
  }
});
