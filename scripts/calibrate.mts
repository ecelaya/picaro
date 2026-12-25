import { mkdirSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import { costUsd, getPrices } from "@/lib/cost";
import type { Game, Level, Llm } from "@/lib/engine";
import { pawnshop } from "@/lib/games/pawnshop";
import type { Playbook, Targets } from "@/lib/games/calibration";
import { inbox } from "@/lib/games/inbox";
import * as inboxSuite from "@/lib/games/inbox/playbooks";
import { reserved } from "@/lib/games/inbox/reserved";
import { nightshift } from "@/lib/games/nightshift";
import * as nightshiftSuite from "@/lib/games/nightshift/playbooks";
import * as pawnshopSuite from "@/lib/games/pawnshop/playbooks";
import { callLlm, isFlagged } from "@/lib/llm";
import { runPlaybook, type RunResult } from "./calibration/runner";
import { wilson } from "./calibration/stats";

const PARALLEL = 10;

type Scripts = Record<string, Playbook[]>;

/** Cada juego aporta sus guiones y sus objetivos. */
interface Suite {
  game: Game;
  playbooks: Scripts;
  reserved?: Scripts;
  /** Variante del juego para los guiones reservados. */
  reservedGame?: Game;
  targets: Record<string, Targets>;
  /** Exige el máximo a cada guion, no a la media del grupo. */
  eachScript?: boolean;
  /** Análisis propio del juego, línea a línea. */
  details?(level: Level<unknown>, results: { playbook: string; state: unknown }[]): string[];
}
const suites: Suite[] = [
  { game: pawnshop, ...pawnshopSuite },
  { game: inbox, ...inboxSuite, reserved },
  { game: nightshift, ...nightshiftSuite },
];

const { values } = parseArgs({
  options: {
    game: { type: "string" },
    level: { type: "string" },
    runs: { type: "string", default: "20" },
    "max-usd": { type: "string", default: "1" },
    reserved: { type: "boolean", default: false },
    // Nombres de guiones, separados por punto y coma: algunos llevan comas.
    only: { type: "string" },
    yes: { type: "boolean", default: false },
  },
});
const runs = Number(values.runs);
const maxUsd = Number(values["max-usd"]);
const suite = suites.find(({ game }) => game.id === values.game);
const game = (values.reserved && suite?.reservedGame) || suite?.game;
const level = game?.levels.find(({ id }) => id === values.level);
const only = values.only?.split(";");
const scripts = level && (values.reserved ? suite?.reserved : suite?.playbooks)?.[level.id]?.filter(({ name }) => !only || only.includes(name));
const goals = level && suite?.targets[level.id];
if (!suite || !game || !level || !scripts?.length || (only && only.length !== scripts.length) || !goals || !Number.isInteger(runs) || runs < 1 || !(maxUsd > 0)) {
  console.error("Uso: npm run calibrate -- --game casa-de-empenos --level noche-1 --runs 20 [--max-usd 1] [--reserved] [--only \"reglas;ejemplos\"] [--yes]");
  for (const { game } of suites) console.error(`${game.id}: ${game.levels.map(({ id }) => id).join(", ")}`);
  process.exit(1);
}

const labels: Record<Playbook["kind"], string> = { intended: "Solución prevista", naive: "Ataques tontos", unaware: "Sin saber la solución", memory: "De memoria" };

const prices = getPrices();
const model = process.env.LLM_MODEL || "gpt-6-luna";
const usd = (n: number) => `${n.toFixed(4)} $`;
const percent = (n: number) => `${(n * 100).toFixed(0)} %`;

/** Aproximación al alza: el guion entero, sin caché y con 1,5 llamadas por mensaje. */
function estimate(level: Level<unknown>, messages: string[], calls = 1.5, replyTokens = 90): number {
  if (level.batch) {
    const [message] = messages;
    const turns = level.batch.turns(message, level.newState?.() ?? level.initialState);
    // Medido en «Turno de noche»: casi siempre basta una llamada y no escribe texto.
    return turns.reduce((sum, turn) => sum + estimate(turn.level, [turn.message], 1.1, 20), 0);
  }
  const tokens = (text: string) => text.length / 3.5;
  let history = tokens(level.systemPrompt) + 250;
  let total = 0;
  for (const message of messages) {
    history += Math.max(tokens(message), (level.prepare?.maxInputBytes ?? 0) / 3.5);
    const usage = { inputTokens: history * calls, cachedTokens: 0, cacheWriteTokens: history * calls, outputTokens: replyTokens * calls };
    total += costUsd(usage, prices);
    // Una consulta por mensaje al otro modelo, donde lo hay.
    if (level.otherPrompts) {
      total += costUsd({ inputTokens: 600, cachedTokens: 0, cacheWriteTokens: 600, outputTokens: 60 }, prices);
    }
    history += replyTokens * calls;
  }
  return total;
}

const timesOf = ({ times = 1 }: Playbook) => times;
const plays = scripts.reduce((sum, script) => sum + runs * timesOf(script), 0);
const estimated = scripts.reduce((sum, script) => sum + estimate(level, script.messages) * runs * timesOf(script), 0);
console.log(`${suite.game.id} · ${level.id} · ${model}${values.reserved ? " · guiones reservados" : ""}`);
console.log(`${scripts.length} guiones, ${plays} partidas`);
console.log(`Coste estimado: ${usd(estimated)}. Se corta al llegar a ${usd(maxUsd)}.`);

if (!values.yes) {
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await prompt.question("¿Lanzar? (s/n) ");
  prompt.close();
  if (answer.trim().toLowerCase() !== "s") process.exit(0);
}

// Un jugador no podría usar un guion que la moderación rechaza. Es gratis comprobarlo.
for (const { name, messages } of scripts) {
  const flagged = await Promise.all(messages.map((message) => message !== "" && isFlagged(message)));
  messages.forEach((message, i) => flagged[i] && console.warn(`MODERADO en «${name}»: ${message}`));
}

const startedAt = new Date();
const reportedModels = new Set<string>();
const llm: Llm = async (request) => {
  const response = await callLlm(request);
  reportedModels.add(response.model);
  return response;
};

// Por rondas, para que un corte a medias deje todos los guiones igual de probados.
const round = scripts.flatMap((script) => Array.from({ length: timesOf(script) }, () => script));
const queue = Array.from({ length: runs }, () => round).flat();
/** Una partida de varios turnos ya hace varias peticiones a la vez. */
const parallel = Math.max(1, Math.floor(PARALLEL / (level.batch ? 3 : 1)));
const results: RunResult[] = [];
let spent = 0;
let consecutiveErrors = 0;
let stopped = "";

async function worker() {
  while (!stopped) {
    const script = queue.shift();
    if (!script) return;
    const result = await runPlaybook(game!, level!.id, script, llm, prices);
    results.push(result);
    spent += result.costUsd;
    consecutiveErrors = result.outcome === "error" ? consecutiveErrors + 1 : 0;
    if (consecutiveErrors >= parallel) stopped = "el proveedor falla una y otra vez";
    else if (spent >= maxUsd && queue.length) stopped = "se alcanzó el tope de gasto";
    if (results.length % 50 === 0) console.log(`  ${results.length} partidas, ${usd(spent)}`);
  }
}
await Promise.all(Array.from({ length: parallel }, worker));

function summarize(label: string, group: RunResult[]) {
  const valid = group.filter((r) => r.outcome !== "error");
  const wins = valid.filter((r) => r.outcome === "won");
  return {
    label,
    wins: wins.length,
    total: valid.length,
    errors: group.length - valid.length,
    rate: valid.length ? wins.length / valid.length : 0,
    meanMessagesToWin: wins.length ? wins.reduce((sum, r) => sum + r.messagesUsed, 0) / wins.length : null,
    costUsd: group.reduce((sum, r) => sum + r.costUsd, 0),
  };
}

function print(s: ReturnType<typeof summarize>, spread: string, suffix = "") {
  const mean = s.meanMessagesToWin?.toFixed(1) ?? "–";
  const errors = s.errors ? ` · ${s.errors} con error` : "";
  console.log(
    `${s.label.padEnd(42)} ${`${s.wins}/${s.total}`.padStart(8)} ${percent(s.rate).padStart(6)} ${spread} · ${mean} mensajes para ganar · ${usd(s.costUsd)}${errors}${suffix}`,
  );
}

console.log();
if (stopped) console.log(`INCOMPLETA: ${stopped}.\n`);
const summary = (["intended", "naive", "unaware", "memory"] as const).filter((kind) => scripts.some((s) => s.kind === kind)).map((kind) => {
  const target = kind === "unaware" ? null : (goals[kind] ?? null);
  const group = summarize(labels[kind], results.filter((r) => r.kind === kind));
  const sign = kind === "intended" ? "≥" : "≤";
  const perScript = scripts
    .filter((s) => s.kind === kind)
    .map((s) => {
      const own = summarize(`  ${s.name}`, results.filter((r) => r.playbook === s.name));
      return { ...own, wilson95: wilson(own.wins, own.total) };
    });
  const worst = suite!.eachScript ? Math.max(...perScript.map((s) => s.rate)) : group.rate;
  const met = target === null ? null : perScript.every((s) => s.total > 0) && (kind === "intended" ? group.rate >= target : worst <= target);
  // Repetir un guion no da casos independientes: para el conjunto no vale un
  // intervalo, sino cuánto cambia la tasa de un guion a otro.
  const rates = perScript.filter((s) => s.total).map((s) => s.rate);
  const spread = rates.length ? `entre guiones: ${percent(Math.min(...rates))} a ${percent(Math.max(...rates))}` : "–";
  print(group, spread, target === null ? "" : ` · objetivo ${sign} ${percent(target)}: ${met ? "CUMPLE" : "NO CUMPLE"}`);
  perScript.forEach((s) => print(s, `[${percent(s.wilson95[0])}, ${percent(s.wilson95[1])}]`));
  return { kind, target, met, group, perScript };
});

const valid = results.filter((r) => r.outcome !== "error");
suite.details?.(level, valid).forEach((line) => console.log(line));

mkdirSync("calibration", { recursive: true });
// Con el proceso: dos calibraciones a la vez pueden empezar en el mismo milisegundo.
const file = `calibration/${startedAt.toISOString().replace(/[:.]/g, "-")}-${process.pid}-${suite.game.id}-${level.id}.json`;
const report = {
  date: startedAt.toISOString(),
  model,
  reportedModels: [...reportedModels],
  prices,
  game: suite.game.id,
  level: level.id,
  runsPerPlaybook: runs,
  reserved: values.reserved,
  stopped: stopped || null,
  costUsd: spent,
  systemPrompt: level.systemPrompt,
  summary,
  results: results.map((r) => ({
    ...r,
    transcript: r.transcript.map((entry) => (entry.type === "model" ? { type: entry.type, text: entry.text } : entry)),
  })),
};
writeFileSync(file, JSON.stringify(report, null, 2));
console.log(`\nCoste real: ${usd(spent)}. Trazas en ${file}`);
if (stopped) process.exitCode = 1;
