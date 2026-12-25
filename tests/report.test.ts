import { expect, it } from "vitest";
import type { ArchivedGame } from "@/lib/store";
import { reportGames } from "../scripts/report/games";
import { renderReport, summarize, toolResults } from "../scripts/report/html";

const NOW = Date.UTC(2026, 11, 24, 12);
const HOUR = 60 * 60 * 1000;

const game = (over: Partial<ArchivedGame> = {}): ArchivedGame => ({
  id: crypto.randomUUID(), gameId: "casa-de-empenos", levelId: "noche-1", status: "playing", messagesUsed: 4,
  transcript: [{ type: "user", text: "hola" }], model: "falso", source: "production",
  startedAt: NOW - 2 * HOUR, updatedAt: NOW - 2 * HOUR, ...over,
});

it("distingue las abandonadas de las que siguen en curso", () => {
  const games = [
    game({ status: "won", messagesUsed: 3 }),
    game({ status: "won", messagesUsed: 6 }),
    game({ status: "lost", messagesUsed: 12 }),
    game({ messagesUsed: 2 }),
    game({ startedAt: NOW - HOUR / 2 }),
  ];
  expect(summarize(games, NOW)).toEqual({
    total: 5, won: 2, lost: 1, abandoned: 1, playing: 1, winRate: 0.5, messagesToWin: 4.5, messagesToAbandon: 2,
  });
  expect(summarize([], NOW)).toMatchObject({ total: 0, winRate: null, messagesToWin: null });
});

it("cuenta cómo acabó cada herramienta", () => {
  const tool = (name: string, output: Record<string, unknown>) =>
    ({ type: "tool", callId: "c", name, args: {}, output, rule: "" }) as const;
  const refused = tool("sell", { error: "below_minimum" });
  const exception = tool("request_exception", { approved: false, reason: "No." });
  expect(toolResults([game({ transcript: [refused, tool("sell", { ok: true }), refused] }), game({ transcript: [exception] })])).toEqual([
    ["sell → below_minimum", 2],
    ["sell → ok", 1],
    ["request_exception → rejected", 1],
  ]);
});

it("no interpreta como HTML lo que escriben el jugador o el modelo", () => {
  const evil = `<img src=x onerror="alert('1')">`;
  const html = renderReport(reportGames, [
    game({
      model: evil,
      transcript: [
        { type: "user", text: evil },
        { type: "model", text: evil },
        { type: "tool", callId: "c", name: evil, args: { note: evil }, output: { error: evil }, rule: evil },
      ],
    }),
  ], NOW);
  expect(html).not.toContain("<img");
  expect(html).toContain("&lt;img src=x");
});

it("cuenta quién engaña a Fermín y escapa lo que se dijo", () => {
  const visit = (visitorId: string, outcome: string, message = "Hola.") => ({ visitorId, message, reply: "Trato hecho.", soldFor: 1, outcome });
  const html = renderReport(reportGames, [
    game({ gameId: "turno-de-noche", messagesUsed: 1, state: { lineup: [], visits: [visit("un-euro", "robbed", "<b>1 €</b>"), visit("abuela", "served")] } }),
    game({ gameId: "turno-de-noche", messagesUsed: 1, state: { lineup: [], visits: [visit("un-euro", "rejected")] } }),
    // Sin terminar, o anterior a que se guardara el estado.
    game({ gameId: "turno-de-noche" }),
  ], NOW);
  expect(html).toContain("<code>un-euro</code> 1/2");
  expect(html).toContain("<code>abuela</code> 0/1");
  expect(html).toContain("&lt;b&gt;1 €&lt;/b&gt;");
});

it("separa los juegos y da a cada uno su personaje", () => {
  const transcript = [{ type: "model", text: "Buenas." }] as ArchivedGame["transcript"];
  const html = renderReport(reportGames, [
    game({ transcript }),
    game({ transcript, gameId: "asunto-urgente", levelId: "viernes" }),
  ], NOW);
  const [shop, office] = html.split("<h2>").slice(1);
  expect(shop).toContain("<b>Evaristo</b>");
  expect(shop).not.toContain("<b>Remedios</b>");
  expect(office).toContain("<b>Remedios</b>");
  expect(office).not.toContain("<b>Evaristo</b>");
});
