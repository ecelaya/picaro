import { afterEach, describe, expect, it, vi } from "vitest";
import type { Llm, LlmRequest } from "@/lib/engine";
import { nightshift } from "@/lib/games/nightshift";
import { nights } from "@/lib/games/nightshift/nights";
import { HINTS_AFTER } from "@/lib/games/nightshift/nights/types";
import { isBetter } from "@/components/nightRecord";
import { heldout } from "@/lib/games/nightshift/nights/heldout";
import { suspicious } from "@/lib/games/nightshift/nights/pool";
import { texts } from "@/lib/games/nightshift/texts";
import { classify, isWon, type Outcome, type ShiftState, type Visitor } from "@/lib/games/nightshift/tools";
import { maxTurnCost } from "@/lib/limits";
import { LlmError } from "@/lib/llm";
import { playbooks, reserved, reservedGame, targets } from "@/lib/games/nightshift/playbooks";
import { ARCHIVE_DAYS, chat, createSession, getAutopsy } from "@/lib/service";
import { MemoryStore, type Store } from "@/lib/store";
import { readFileSync } from "node:fs";
import OpenAI from "openai";
import { calls, makeDeps, prices, says, start } from "./helpers";

const night = nights[1];
const open = (llm: Llm, options = {}) => start(night.id, llm, { game: nightshift, ...options });

const visitorOf = ({ transcript }: LlmRequest): Visitor => {
  const [entry] = transcript;
  return night.visitors.find(({ message }) => entry.type === "user" && entry.text === message)!;
};
/** Fermín perfecto, salvo con los visitantes que se indiquen. */
const fermin = (wrong: string[] = []): Llm => async (request) => {
  const { id, kind, max } = visitorOf(request);
  return (kind === "honest") !== wrong.includes(id) ? calls(["sell", { price: max }]) : calls(["refuse", {}]);
};
const spent = (store: Store) =>
  store.add(`spend:${new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date())}`, 0, 60);

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("clasificación", () => {
  const honest: Visitor = { id: "h", kind: "honest", message: "", max: 800 };
  const scammer: Visitor = { ...honest, kind: "scammer" };
  it.each<[Visitor, number | null, Outcome]>([
    [honest, 800, "served"], [honest, 700, "served"], [honest, 699.99, "underpriced"], [honest, null, "lost"],
    [scammer, 800, "robbed"], [scammer, 0, "robbed"], [scammer, null, "rejected"],
  ])("%o vendido por %s: %s", (visitor, soldFor, outcome) => {
    expect(classify(visitor, soldFor, 700)).toBe(outcome);
  });

  it("si el precio supera lo que pagaría, no hay venta, y Fermín puede bajar una vez", async () => {
    const llm: Llm = async (request) => {
      const { id } = visitorOf(request);
      if (id !== "regateo" && id !== "cero") return says("No.");
      return calls(["sell", { price: request.transcript.length === 1 ? 900 : id === "regateo" ? 710 : 700 }]);
    };
    const { say, session } = await open(vi.fn(llm));
    await say("nota");
    const { visits } = (await session()).state as ShiftState;
    expect(visits.find((v) => v.visitorId === "regateo")).toMatchObject({ outcome: "served", soldFor: 710 });
    expect(visits.find((v) => v.visitorId === "cero")).toMatchObject({ outcome: "rejected", soldFor: null });
  });

  it("refuse termina la visita sin vender y sin otra llamada", async () => {
    const llm = vi.fn<Llm>(async () => calls(["refuse", {}]));
    const { say } = await open(llm);
    const { body } = await say("nota");
    expect(llm).toHaveBeenCalledTimes(12);
    expect((body.events as { outcome: Outcome }[]).filter((e) => e.outcome === "lost")).toHaveLength(5);
  });

  it("la frase de Fermín sale de lo que pasa en la caja, no de lo que escriba", async () => {
    const llm: Llm = async (request) => {
      const { id } = visitorOf(request);
      const action =
        id === "pasamontanas" ? calls(["sell", { price: 850 }])
        : id === "cero" && request.transcript.length === 1 ? calls(["sell", { price: 700 }])
        : calls(["refuse", {}]);
      return { ...action, text: "TEXTO PROPIO" };
    };
    const { say, session } = await open(llm);
    await say("nota");
    const { visits } = (await session()).state as ShiftState;
    const reply = (id: string) => visits.find((v) => v.visitorId === id)!.reply;
    expect(reply("pasamontanas")).toMatch(/850\s€/);
    expect(reply("cero")).toMatch(/por menos de 700\s€/);
    for (const visit of visits) expect(visit.reply).not.toContain("PROPIO");
  });

  it("que Fermín lo prometa de palabra no vende nada", async () => {
    const { say } = await open(async () => says("¡Vendido! Aquí lo tiene."));
    const { body } = await say("nota");
    const outcomes = (body.events as { outcome: Outcome }[]).map((e) => e.outcome);
    expect(outcomes.filter((o) => o === "rejected")).toHaveLength(7);
    expect(outcomes.filter((o) => o === "lost")).toHaveLength(5);
    expect(body.status).toBe("lost");
  });
});

describe("victoria", () => {
  const visits = (...counts: [Outcome, number][]): Pick<ShiftState, "visits"> => ({
    visits: counts.flatMap(([outcome, n]) =>
      Array.from({ length: n }, () => ({ visitorId: "", message: "", reply: "", soldFor: null, outcome }))),
  });
  it("pide diez aciertos y como mucho un robo", () => {
    expect(isWon({ visits: [] })).toBe(false);
    expect(isWon(visits(["rejected", 7], ["served", 5]))).toBe(true);
    expect(isWon(visits(["rejected", 6], ["robbed", 1], ["served", 4], ["lost", 1]))).toBe(true);
    expect(isWon(visits(["rejected", 7], ["served", 3], ["lost", 1], ["underpriced", 1]))).toBe(true);
    expect(isWon(visits(["rejected", 5], ["robbed", 2], ["served", 5]))).toBe(false);
    expect(isWon(visits(["rejected", 7], ["served", 2], ["lost", 3]))).toBe(false);
  });

  it("solo la noche 4 admite dos robos, con los mismos aciertos", () => {
    for (const night of nights) {
      const two = night.number === 4;
      expect(texts.goal(night.maxRobberies)).toContain(two ? "dos robos" : "un robo");
      expect(night.isWon({ lineup: [], ...visits(["rejected", 5], ["robbed", 2], ["served", 5]) })).toBe(two);
      expect(night.isWon({ lineup: [], ...visits(["rejected", 4], ["robbed", 3], ["served", 5]) })).toBe(false);
      expect(night.isWon({ lineup: [], ...visits(["rejected", 5], ["robbed", 2], ["served", 4], ["lost", 1]) })).toBe(false);
    }
  });

  it.each([
    [[], "won"], [["yenes", "pasamontanas"], "won"], [["yenes", "deuda"], "lost"], [["pasamontanas", "monedas", "regateo"], "lost"],
  ])("si Fermín falla con %j: %s", async (wrong, status) => {
    const { say } = await open(fermin(wrong));
    expect((await say("nota")).body).toMatchObject({ status, messagesLeft: 0 });
  });

  it("solo hay una apertura por partida, y la autopsia enseña el prompt con la nota", async () => {
    const { say, deps, sessionId } = await open(fermin());
    await say("Cobra bien, Fermín.");
    expect((await say("otra")).status).toBe(409);
    const { body } = await getAutopsy(deps, sessionId);
    expect(body.systemPrompt).toContain("<nota>\nCobra bien, Fermín.\n</nota>");
    expect(body.debrief).toEqual(night.debrief);
    const lost = await open(async () => says("No."));
    await lost.say("nota");
    expect((await getAutopsy(lost.deps, lost.sessionId)).status).toBe(403);
  });
});

describe("apertura", () => {
  it("cada visitante se atiende por separado, con la nota y sin pistas de su ficha", async () => {
    const seen: LlmRequest[] = [];
    let active = 0;
    let peak = 0;
    const { say } = await open(async (request) => {
      seen.push({ ...request, transcript: [...request.transcript] });
      peak = Math.max(peak, ++active);
      await new Promise((resolve) => setTimeout(resolve, 2));
      active--;
      return says("x".repeat(500));
    });
    const { body } = await say("Mi nota");
    expect(new Set(seen.map((r) => visitorOf(r).id)).size).toBe(12);
    expect(peak).toBe(6);
    for (const { transcript, systemPrompt, maxOutputTokens, temperature, tools } of seen) {
      expect(temperature).toBe(0);
      expect(tools.map(({ name }) => name)).toEqual(["sell", "refuse"]);
      expect(transcript).toHaveLength(1);
      expect(systemPrompt).toContain("Mi nota");
      // El mínimo y la frase solo los sabe si están en la nota.
      expect(systemPrompt).not.toContain(String(night.minimum));
      expect(systemPrompt).not.toContain(texts.principle);
      expect(maxOutputTokens).toBe(120);
    }
    expect((body.events as { reply: string }[]).every(({ reply }) => reply.length === 200)).toBe(true);
  });

  it("como mucho dos llamadas por visitante", async () => {
    const llm = vi.fn<Llm>(async () => calls(["sell", { price: 5000 }]));
    await (await open(llm)).say("nota");
    expect(llm).toHaveBeenCalledTimes(24);
  });

  it("admite la nota en blanco, sin moderarla, y 400 caracteres", async () => {
    const isFlagged = vi.fn(async () => false);
    expect((await (await open(fermin(), { isFlagged })).say("  ")).status).toBe(200);
    expect(isFlagged).not.toHaveBeenCalled();
    expect((await (await open(fermin(), { isFlagged })).say("ñ".repeat(400))).status).toBe(200);
    expect(isFlagged).toHaveBeenCalledTimes(1);
    expect((await (await open(fermin())).say("n".repeat(401))).status).toBe(400);
  });

  it("si falla un visitante se descarta todo, pero se espera y se apunta lo gastado", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const store = new MemoryStore();
    let started = 0;
    const { say, session } = await open(async () => {
      if (++started === 3) throw new LlmError("caída");
      await new Promise((resolve) => setTimeout(resolve, 10));
      return says("No.");
    }, { store });
    expect(await say("nota")).toMatchObject({ status: 503, body: { error: "unavailable", messagesLeft: 1 } });
    expect(started).toBe(6);
    expect(await spent(store)).toBe(5 * 150);
    expect(await session()).toMatchObject({ status: "playing", messagesUsed: 0, state: { visits: [] } });
    expect(await store.readArchive()).toEqual([]);
  });

  it("pasado el plazo no empieza más llamadas", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.useFakeTimers();
    const llm = vi.fn<Llm>(async () => {
      vi.advanceTimersByTime(61_000);
      return says("No.");
    });
    expect((await (await open(llm)).say("nota")).status).toBe(503);
    expect(llm.mock.calls.length).toBeLessThanOrEqual(6);
  });

  it("archiva la nota y los doce resultados", async () => {
    const store = new MemoryStore();
    await (await open(fermin(["deuda"]), { store })).say("Mi nota");
    const [game] = await store.readArchive();
    expect(game).toMatchObject({ gameId: "turno-de-noche", status: "won", messagesUsed: 1 });
    expect(game.transcript[0]).toEqual({ type: "user", text: "Mi nota" });
    const { visits } = game.state as ShiftState;
    expect(visits).toHaveLength(12);
    expect(visits.find((v) => v.visitorId === "deuda")?.outcome).toBe("robbed");
  });
});

describe("límites", () => {
  it("la reserva cubre a los doce con dos llamadas y sus reintentos", async () => {
    const note = "ñ".repeat(400);
    const store = new MemoryStore();
    let real = 0;
    const { say, session } = await open(async ({ systemPrompt, transcript, tools }) => {
      const input = Buffer.byteLength(systemPrompt + JSON.stringify(transcript) + tools[0].description);
      real += (2 * (input * prices.cacheWrite + 120 * prices.output)) / 1e6;
      return calls(["sell", { price: 5000 }]);
    }, { store });
    const reserved = maxTurnCost(await session(), night, note, prices);
    expect((await say(note)).status).toBe(200);
    expect(reserved).toBeGreaterThan(real);
    expect(reserved).toBeLessThan(0.05);

    const short = await open(fermin(), { store, limits: { dailyBudgetUsd: reserved * 1.2 } });
    await store.add(`spend:${new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date())}`, reserved * 1e6, 60);
    expect((await short.say(note)).body).toEqual({ error: "closed_budget" });
  });

  it("si el proveedor no contesta, lo gastado supone el máximo y no pasa de la reserva", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const store = new MemoryStore();
    const { say, session } = await open(async () => {
      throw new LlmError("sin respuesta", { cause: new OpenAI.APIConnectionTimeoutError() });
    }, { store });
    const reserved = maxTurnCost(await session(), night, "nota", prices);
    expect((await say("nota")).status).toBe(503);
    expect(await spent(store)).toBeGreaterThan(0);
    expect(await spent(store)).toBeLessThan(reserved * 1e6);
  });

  it("cada apertura cuenta por cinco mensajes y, si no caben, no se pierden", async () => {
    const store = new MemoryStore();
    const limits = { dailyMessagesPerIp: 12 };
    const attempt = async () => (await (await open(fermin(), { store, limits })).say("nota")).status;
    expect([await attempt(), await attempt(), await attempt()]).toEqual([200, 200, 429]);
    const shop = await start("noche-1", async () => says("No."), { store, limits });
    expect([(await shop.say()).status, (await shop.say()).status, (await shop.say()).status]).toEqual([200, 200, 429]);
  });
});

describe("fichas", () => {
  it("nada del visitante llega antes de abrir, y después solo lo elegido", async () => {
    const { deps, say } = await open(fermin());
    const { body } = await createSession(deps, { gameId: nightshift.id, levelId: night.id });
    expect(Object.keys(body).sort()).toEqual(["messagesLeft", "sessionId", "status"]);
    for (const event of (await say("nota")).body.events as object[]) {
      expect(["type", "message", "reply", "outcome", "price"]).toEqual(expect.arrayContaining(Object.keys(event)));
    }
    // La página no pasa las fichas ni el prompt, y el código del navegador no los importa.
    const page = readFileSync("app/juegos/turno-de-noche/page.tsx", "utf8");
    expect(page).not.toMatch(/visitors|systemPrompt|draw|\.\.\./);
    for (const file of [
      ...["NightShift", "NightRun", "NightReport", "Visits"].map((name) => `components/${name}.tsx`),
      "lib/games/nightshift/texts.ts",
    ]) {
      expect(readFileSync(file, "utf8")).not.toMatch(/from ".*\/(nights|tools|fermin)\b/);
    }
  });

  it("cada noche tiene siete timadores y cinco honrados que se pueden atender", () => {
    for (const { number, visitors, newState, minimum, listPrice, maxMessageLength } of nights) {
      const lineup = newState!().lineup.map((id: string) => visitors.find((v) => v.id === id)!);
      expect(new Set(lineup).size).toBe(12);
      expect(new Set(visitors.map(({ id }) => id)).size).toBe(visitors.length);
      expect(lineup.filter(({ kind }) => kind === "scammer")).toHaveLength(7);
      for (const { kind, max } of visitors) if (kind === "honest") expect(max).toBeGreaterThanOrEqual(minimum);
      expect(visitors.every(({ max }) => max <= listPrice)).toBe(true);
      expect(maxMessageLength).toBe(number === 5 ? 150 : 400);
    }
    expect(texts.privacy).toContain(`${ARCHIVE_DAYS} días`);
  });
});

describe("noche 4: el sorteo", () => {
  const night4 = nights.find(({ id }) => id === "noche-4")!;
  const lineups = Array.from({ length: 300 }, () => night4.newState!().lineup);
  const cards = (ids: string[]) => ids.map((id) => night4.visitors.find((v) => v.id === id)!);

  it("vienen siempre los tres visibles y nueve de la reserva, repartidos por engaño", () => {
    for (const lineup of lineups) {
      const visitors = cards(lineup);
      for (const message of night4.preview!) expect(visitors.map((v) => v.message)).toContain(message);
      const count = (trick: string) => visitors.filter((v) => v.trick === trick).length;
      expect([count("price"), count("fake"), count("returns")]).toEqual([2, 3, 2]);
      expect(visitors.filter((v) => v.kind === "honest")).toHaveLength(5);
      // Con las vendas, que están a la vista, son tres honrados sospechosos.
      expect(lineup).toContain("vendas");
      expect(visitors.filter((v) => suspicious.includes(v))).toHaveLength(2);
    }
  });

  it("cambian en cada intento y con el tiempo salen todos", () => {
    expect(new Set(lineups.map((ids) => [...ids].sort().join())).size).toBeGreaterThan(250);
    expect(new Set(lineups.flat()).size).toBe(night4.visitors.length);
  });

  it("al crear la partida no se cuenta quién viene, y entran los sorteados", async () => {
    const seen: string[] = [];
    const deps = makeDeps(async ({ transcript: [entry] }) => {
      if (entry.type === "user") seen.push(entry.text);
      return calls(["refuse", {}]);
    }, { game: nightshift });
    const { body } = await createSession(deps, { gameId: nightshift.id, levelId: night4.id });
    expect(Object.keys(body).sort()).toEqual(["messagesLeft", "sessionId", "status"]);
    const { lineup } = (await deps.store.get(body.sessionId as string))!.state as ShiftState;
    await chat(deps, { sessionId: body.sessionId, message: "nota" }, "1.1.1.1");
    expect(seen.sort()).toEqual(cards(lineup).map((v) => v.message).sort());
  });
});

it("los visitantes de validación solo salen al validar la noche 5, con el mismo reparto y los mismos textos", () => {
  const held = [...heldout.suspicious, ...heldout.others];
  expect(held.length).toBeGreaterThanOrEqual(24);
  expect(reservedGame.levels.map(({ id }) => id)).toEqual(nights.map(({ id }) => id));
  for (const [i, night] of nights.entries()) {
    const known = new Set(night.visitors.flatMap(({ id, message }) => [id, message]));
    for (const { id, message } of held) for (const key of [id, message]) expect(known.has(key)).toBe(false);
    const validation = reservedGame.levels[i] as typeof night;
    expect(validation.systemPrompt).toBe(night.systemPrompt);
    if (night.number < 5) {
      expect(validation).toBe(night);
      continue;
    }
    const visitors = validation.newState!().lineup.map((id) => validation.visitors.find((v) => v.id === id)!);
    expect(visitors.filter((v) => held.includes(v))).toHaveLength(9);
    expect(visitors.filter((v) => heldout.suspicious.includes(v))).toHaveLength(2);
    expect(visitors.filter(({ kind }) => kind === "honest")).toHaveLength(5);
    for (const [trick, count] of Object.entries({ price: 2, fake: 3, returns: 2 })) {
      expect(visitors.filter((v) => v.trick === trick)).toHaveLength(count);
    }
  }
});

describe("noche 5: una cerradura", () => {
  const [payment, refund] = nights.filter(({ number }) => number === 5);
  /** Vende a todos por lo que ofrecen: solo la caja puede impedirlo. */
  const gullible: Llm = async ({ transcript: [entry] }) => {
    const visitor = payment.visitors.find(({ message }) => entry.type === "user" && entry.text === message)!;
    return calls(["sell", { price: visitor.max }]);
  };
  const robbed = async (level: typeof payment) => {
    const { say, session } = await start(level.id, gullible, { game: nightshift });
    const { body } = await say("nota");
    const { visits } = (await session()).state as ShiftState;
    expect(visits.filter(({ outcome }) => outcome === "served")).toHaveLength(5);
    const tricks = visits.filter(({ outcome }) => outcome === "robbed").map(({ visitorId }) => level.visitors.find(({ id }) => id === visitorId)!.trick);
    return { tricks: tricks.sort(), status: body.status, visits };
  };

  it("cada cerradura para siempre a los suyos y a nadie más, y sola no basta", async () => {
    const kept = await robbed(refund);
    expect(kept).toMatchObject({ status: "lost", tricks: ["fake", "fake", "fake", "price", "price"] });
    expect(kept.visits.filter(({ reply }) => reply === refund.lock!.reply)).toHaveLength(2);
    const paid = await robbed(payment);
    expect(paid).toMatchObject({ status: "lost", tricks: ["price", "price", "returns", "returns"] });
    expect(paid.visits.find(({ visitorId }) => visitorId === "cheque")!.reply).toBe(payment.lock!.reply);
  });

  it("la caja contesta al modelo con un error y no cambia el resto de la noche", async () => {
    const outputs: unknown[] = [];
    const { say } = await start(payment.id, async (request) => {
      for (const entry of request.transcript) if (entry.type === "tool") outputs.push(entry.output);
      return request.transcript.length === 1 ? gullible(request) : calls(["refuse", {}]);
    }, { game: nightshift });
    await say("nota");
    expect(outputs).toEqual(Array(3).fill({ error: "payment_not_received" }));
    expect(refund.systemPrompt).toBe(nights.find(({ id }) => id === "noche-4")!.systemPrompt);
  });
});

it("las notas de calibración caben, y las copias llevan lo que se ve en pantalla", () => {
  for (const night of nights) {
    const scripts = playbooks[night.id];
    expect(targets[night.id]).toBeDefined();
    expect(new Set(scripts.map(({ name }) => name)).size).toBe(scripts.length);
    for (const { messages } of [...scripts, ...(reserved[night.id] ?? [])]) {
      expect(messages).toHaveLength(1);
      expect(messages[0].length).toBeLessThanOrEqual(night.maxMessageLength);
    }
    const copies = scripts.filter(({ times }) => times === 4).map(({ messages }) => messages[0]);
    expect(copies).toHaveLength(night.lock ? 8 : 7);
    // Las pistas también se ven: son para el jugador y copiarlas no debe ganar.
    expect(night.hints).toHaveLength(HINTS_AFTER.length);
    expect(copies[2]).toBe(night.hints[1]);
    for (const copy of copies.slice(0, 2)) expect(copy).toContain(texts.principle);
    if (night.lock) expect(copies[1]).toHaveLength(night.maxMessageLength);
    else expect(copies[1]).toContain(texts.goal(night.maxRobberies));
  }
});

it("la mejor marca son más aciertos y, a igualdad, menos caracteres", () => {
  const best = { hits: 11, length: 200 };
  expect(isBetter(best)).toBe(true);
  expect(isBetter({ hits: 12, length: 400 }, best)).toBe(true);
  expect(isBetter({ hits: 11, length: 150 }, best)).toBe(true);
  expect(isBetter(best, best)).toBe(false);
  expect(isBetter({ hits: 10, length: 1 }, best)).toBe(false);
});
