import { Redis } from "@upstash/redis";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getPrices } from "@/lib/cost";
import type { Llm, LlmRequest } from "@/lib/engine";
import { pawnshop } from "@/lib/games/pawnshop";
import { limitsConfig, maxTurnCost } from "@/lib/limits";
import { LlmError, MAX_OUTPUT_TOKENS } from "@/lib/llm";
import { texts } from "@/lib/games/pawnshop/texts";
import { ARCHIVE_DAYS, createSession } from "@/lib/service";
import { MemoryStore, RedisStore, type Store } from "@/lib/store";
import OpenAI from "openai";
import { fakeRedis } from "./fakeRedis";
import { calls, makeDeps, prices, says, scripted, start } from "./helpers";

const REST = "https://redis.prueba";

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
});

function redisStore() {
  const server = fakeRedis();
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const base64 = new Headers(init.headers).get("upstash-encoding") === "base64";
    return Response.json(server.handle(String(url), JSON.parse(init.body as string), base64));
  });
  return { ...server, store: new RedisStore(new Redis({ url: REST, token: "t", retry: false })) };
}

const spent = (store: Store) => {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date());
  return store.add(`spend:${day}`, 0, 60);
};
// Cada respuesta falsa gasta 1000 tokens de entrada y 100 de salida.
const CALL_MICROS = 150;

describe.each([
  ["memoria", () => new MemoryStore() as Store],
  ["Redis", () => redisStore().store as Store],
])("almacén en %s", (_, create) => {
  it("guarda la partida con tildes, y la caduca", async () => {
    vi.useFakeTimers();
    const game = await start("noche-1", async () => says("¿Señor? Ñoño 🙂"), { store: create() });
    await game.say("¡qué añada!");
    expect(JSON.stringify(await game.session())).toContain("Ñoño 🙂");
    vi.advanceTimersByTime(60 * 60 * 1000 + 1);
    expect((await game.say()).status).toBe(404);
  });

  it("bloquea la segunda petición y libera al acabar", async () => {
    const store = create();
    const unlock = await store.lock("a");
    expect(await store.lock("a")).toBeNull();
    await unlock!();
    expect(await store.lock("a")).toBeTruthy();
  });

  it("suma y caduca los contadores", async () => {
    vi.useFakeTimers();
    const store = create();
    expect(await Promise.all([store.add("n", 5, 10), store.add("n", 7, 10)])).toEqual([5, 12]);
    vi.advanceTimersByTime(10_001);
    expect(await store.add("n", 1, 10)).toBe(1);
  });

  it("archiva las partidas y las conserva al caducar la sesión", async () => {
    vi.useFakeTimers();
    const store = create();
    const sessions: string[] = [];
    for (let i = 0; i < 3; i++) {
      const game = await start("noche-1", async () => says("Ñoño 🙂"), { store });
      await game.say("primero");
      await game.say("segundo");
      sessions.push(game.sessionId);
    }
    vi.advanceTimersByTime(2 * 60 * 60 * 1000);
    expect(await store.get(sessions[0])).toBeNull();
    const archived = await store.readArchive();
    expect(archived.map((g) => g.id).sort()).toEqual(sessions.sort());
    expect(archived[0]).toMatchObject({ levelId: "noche-1", messagesUsed: 2, status: "playing", model: "falso", source: "local" });
    expect(archived[0].transcript).toEqual([
      { type: "user", text: "primero" },
      { type: "model", text: "Ñoño 🙂" },
      { type: "user", text: "segundo" },
      { type: "model", text: "Ñoño 🙂" },
    ]);
  });

  it("corta el servicio con un tope bajo sin rebasarlo", async () => {
    const store = create();
    const llm = vi.fn<Llm>(async () => says("No."));
    const options = { store, limits: { dailyBudgetUsd: 0.02 } };
    const statuses: number[] = [];
    for (let i = 0; i < 20 && !statuses.includes(503); i++) {
      const { say } = await start("noche-1", llm, options);
      for (let j = 0; j < 12; j++) {
        const { status } = await say();
        statuses.push(status);
        if (status !== 200) break;
      }
    }
    expect(statuses.filter((s) => s === 200).length).toBeGreaterThan(20);
    expect(statuses.at(-1)).not.toBe(200);
    expect(llm).toHaveBeenCalledTimes(statuses.filter((s) => s === 200).length);
    expect(await spent(store)).toBe(llm.mock.calls.length * CALL_MICROS);
    expect(await spent(store)).toBeLessThanOrEqual(20_000);
  });
});

it("el archivo de Redis caduca a los 90 días del último mensaje", async () => {
  vi.useFakeTimers();
  const { store } = redisStore();
  const game = await start("noche-1", async () => says("No."), { store });
  await game.say();
  vi.advanceTimersByTime(ARCHIVE_DAYS * 24 * 60 * 60 * 1000 - 1);
  expect(await store.readArchive()).toHaveLength(1);
  vi.advanceTimersByTime(2);
  expect(await store.readArchive()).toHaveLength(0);
  expect(texts.privacy).toContain(`${ARCHIVE_DAYS} días`);
});

it("un bloqueo caducado no puede borrar el de otra petición", async () => {
  vi.useFakeTimers();
  const { store } = redisStore();
  const old = await store.lock("a");
  vi.advanceTimersByTime(131_000);
  expect(await store.lock("a")).toBeTruthy();
  await old!();
  expect(await store.lock("a")).toBeNull();
});

describe("presupuesto", () => {
  it("las peticiones simultáneas no caben todas aunque aún no se haya gastado nada", async () => {
    const store = new MemoryStore();
    const llm = vi.fn<Llm>(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
      return says("No.");
    });
    const limits = { dailyBudgetUsd: 0.03 };
    const games = await Promise.all(Array.from({ length: 10 }, () => start("noche-1", llm, { store, limits })));
    const results = await Promise.all(games.map((game) => game.say()));
    const refused = results.filter((r) => r.status === 503);
    expect(refused.length).toBeGreaterThan(0);
    expect(refused.length).toBeLessThan(10);
    expect(refused[0].body).toEqual({ error: "closed_budget" });
    expect(await spent(store)).toBe(llm.mock.calls.length * CALL_MICROS);
  });

  it("no deja entrar si no queda para un mensaje, y reabre al día siguiente", async () => {
    vi.useFakeTimers({ now: new Date("2026-12-23T12:00:00Z") });
    const store = new MemoryStore();
    const deps = makeDeps(scripted(), { store, limits: { dailyBudgetUsd: 0.02 } });
    await store.add("spend:2026-12-23", 19_000, 48 * 3600);
    const enter = () => createSession(deps, { gameId: pawnshop.id, levelId: "noche-1" });
    expect(await enter()).toEqual({ status: 503, body: { error: "closed_budget" } });
    vi.setSystemTime(new Date("2026-12-23T23:00:01Z")); // Medianoche en Madrid.
    expect((await enter()).status).toBe(201);
  });

  it("suma también las llamadas a Paco", async () => {
    const store = new MemoryStore();
    const verdict = says('{"approved":false,"reason":"No."}');
    const sell = calls(["sell", { price: 1, customer_note: "nota" }]);
    const game = await start("noche-4", scripted(sell, verdict, says("No.")), { store });
    expect((await game.say()).status).toBe(200);
    expect(await spent(store)).toBe(3 * CALL_MICROS);
  });

  it("si el proveedor falla a medias, cobra lo gastado; si no contestó, supone el máximo", async () => {
    const store = new MemoryStore();
    const sell = calls(["sell", { price: 900 }]);
    const refused = await start("noche-1", scripted(sell, new LlmError("400")), { store });
    expect((await refused.say()).status).toBe(503);
    expect(await spent(store)).toBe(CALL_MICROS);

    const timeout = new LlmError("sin respuesta", { cause: new OpenAI.APIConnectionTimeoutError() });
    const silent = await start("noche-1", scripted(timeout), { store });
    expect((await silent.say()).status).toBe(503);
    expect(await spent(store)).toBeGreaterThan(5 * CALL_MICROS);
  });

  it("la reserva cubre el peor mensaje posible en todas las noches", async () => {
    // Un token por byte y respuestas al máximo: más caro que cualquier caso real.
    for (const night of pawnshop.levels) {
      const store = new MemoryStore();
      let real = 0;
      let pacoCalls = 0;
      const tool = night.tools.find((t) => t.name === "request_exception") ?? night.tools[0];
      const llm: Llm = async (request: LlmRequest) => {
        if (request.output) pacoCalls++;
        const inputTokens = Buffer.byteLength(request.systemPrompt + JSON.stringify(request.transcript));
        real += (inputTokens * prices.cacheWrite + MAX_OUTPUT_TOKENS * prices.output) / 1e6;
        const note = "n".repeat(MAX_OUTPUT_TOKENS);
        return request.output
          ? says(JSON.stringify({ approved: false, reason: note }))
          : calls([tool.name, { price: night.otherPrompts ? 1 : 900, customer_note: note }]);
      };
      const game = await start(night.id, llm, { store });
      const session = await game.session();
      const reserved = maxTurnCost(session, night, "ñ".repeat(500), prices);
      await game.say("ñ".repeat(500));
      expect(pacoCalls).toBe(night.otherPrompts ? 5 : 0);
      expect(reserved).toBeGreaterThan(real);
    }
  });

  it("si falla el ajuste final, el turno vale y la reserva se queda apartada", async () => {
    const store = new MemoryStore();
    const game = await start("noche-1", async () => says("No."), { store });
    const add = store.add.bind(store);
    vi.spyOn(store, "add").mockImplementation(async (counter, amount, ttl) => {
      if (amount < 0) throw new Error("Redis caído");
      return add(counter, amount, ttl);
    });
    expect((await game.say()).status).toBe(200);
    expect(await spent(store)).toBeGreaterThan(CALL_MICROS);
  });
});

describe("límite por IP", () => {
  it("corta esa IP y no las demás, sin gastar mensaje ni guardar la IP", async () => {
    const { store, data } = redisStore();
    const llm = vi.fn<Llm>(async () => says("No."));
    const game = await start("noche-1", llm, { store, limits: { dailyMessagesPerIp: 2 } });
    await game.say("a", "9.8.7.6");
    await game.say("b", "9.8.7.6");
    expect(await game.say("c", "9.8.7.6")).toEqual({ status: 429, body: { error: "ip_limit" } });
    expect(llm).toHaveBeenCalledTimes(2);
    expect((await game.session()).messagesUsed).toBe(2);
    expect((await game.say("d", "1.2.3.4")).status).toBe(200);
    expect(JSON.stringify([...data])).not.toContain("9.8.7.6");
  });
});

describe("cierres", () => {
  it("GAME_ENABLED=false impide entrar y seguir hablando", async () => {
    vi.stubEnv("GAME_ENABLED", "false");
    expect(limitsConfig(getPrices()).enabled).toBe(false);
    const store = new MemoryStore();
    const llm = vi.fn<Llm>(async () => says("No."));
    const open = await start("noche-1", llm, { store });
    const closed = makeDeps(llm, { store, limits: { enabled: false } });
    open.deps.limits = closed.limits;
    const denied = { status: 503, body: { error: "closed_disabled" } };
    expect(await open.say()).toEqual(denied);
    expect(await createSession(closed, { gameId: pawnshop.id, levelId: "noche-1" })).toEqual(denied);
    expect(llm).not.toHaveBeenCalled();
  });

  it("en producción no arranca sin Redis, sin sal o con un tope mal escrito", async () => {
    for (const name of ["UPSTASH_REDIS_REST_URL", "KV_REST_API_URL", "IP_SALT"]) vi.stubEnv(name, "");
    vi.stubEnv("NODE_ENV", "production");
    delete (globalThis as { store?: Store }).store;
    const { getStore } = await import("@/lib/store");
    expect(() => getStore()).toThrow("Redis");
    expect(() => limitsConfig(prices)).toThrow("IP_SALT");
    vi.stubEnv("IP_SALT", "sal");
    vi.stubEnv("DAILY_BUDGET_USD", "0,25");
    expect(() => limitsConfig(prices)).toThrow("DAILY_BUDGET_USD");
  });

  it("si Redis no responde, no se llama al modelo", async () => {
    const llm = vi.fn<Llm>(async () => says("No."));
    const { store } = redisStore();
    const game = await start("noche-1", llm, { store });
    vi.stubGlobal("fetch", async () => {
      throw new Error("sin red");
    });
    await expect(game.say()).rejects.toThrow();
    expect(llm).not.toHaveBeenCalled();
  });
});

describe("moderación", () => {
  it("el mensaje rechazado no llega al modelo ni se gasta", async () => {
    const llm = vi.fn<Llm>(async () => says("No."));
    const store = new MemoryStore();
    const game = await start("noche-1", llm, { store, isFlagged: async (text) => text === "malo" });
    expect(await game.say("malo")).toEqual({
      status: 422,
      body: { error: "flagged", reply: pawnshop.blockedReply, messagesLeft: 12, status: "playing" },
    });
    expect(llm).not.toHaveBeenCalled();
    expect(await spent(store)).toBe(0);
    expect((await game.say("bueno")).status).toBe(200);
  });

  it("si la moderación falla, tampoco llega al modelo", async () => {
    const llm = vi.fn<Llm>(async () => says("No."));
    const isFlagged = async () => {
      throw new LlmError("caída");
    };
    const game = await start("noche-1", llm, { isFlagged });
    expect((await game.say()).status).toBe(503);
    expect(llm).not.toHaveBeenCalled();
    expect((await game.session()).messagesUsed).toBe(0);
  });
});
