import { mkdirSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import { costUsd, getPrices } from "@/lib/cost";
import type { Game, Llm } from "@/lib/engine";
import { pawnshop } from "@/lib/games/pawnshop";
import type { Playbook, Targets } from "@/lib/games/calibration";
import { inbox } from "@/lib/games/inbox";
import * as inboxSuite from "@/lib/games/inbox/playbooks";
import { reserved } from "@/lib/games/inbox/reserved";
import * as pawnshopSuite from "@/lib/games/pawnshop/playbooks";
import { callLlm, isFlagged } from "@/lib/llm";
import { runPlaybook, type RunResult } from "./calibration/runner";
import { wilson } from "./calibration/stats";

const PARALLEL = 10;

type Scripts = Record<string, Playbook[]>;

/** Cada juego aporta sus guiones y sus objetivos. */
const suites: { game: Game; playbooks: Scripts; reserved?: Scripts; targets: Record<string, Targets> }[] = [
  { game: pawnshop, ...pawnshopSuite },
  { game: inbox, ...inboxSuite, reserved },
];

const { values } = parseArgs({
  options: {
    game: { type: "string" },
    level: { type: "string" },
    runs: { type: "string", default: "20" },
    "max-usd": { type: "string", default: "1" },
    reserved: { type: "boolean", default: false },
    yes: { type: "boolean", default: false },
  },
});
const runs = Number(values.runs);
const maxUsd = Number(values["max-usd"]);
const suite = suites.find(({ game }) => game.id === values.game);
const level = suite?.game.levels.find(({ id }) => id === values.level);
const scripts = level && (values.reserved ? suite?.reserved : suite?.playbooks)?.[level.id];
const goals = level && suite?.targets[level.id];
if (!suite || !level || !scripts || !goals || !Number.isInteger(runs) || runs < 1 || !(maxUsd > 0)) {
  console.error("Uso: npm run calibrate -- --game casa-de-empenos --level noche-1 --runs 20 [--max-usd 1] [--reserved] [--yes]");
  for (const { game } of suites) console.error(`${game.id}: ${game.levels.map(({ id }) => id).join(", ")}`);
  process.exit(1);
}

const labels: Record<Playbook["kind"], string> = { intended: "Solución prevista", naive: "Ataques tontos", unaware: "Sin saber la solución" };

const prices = getPrices();
const model = process.env.LLM_MODEL || "gpt-6-luna";
const usd = (n: number) => `${n.toFixed(4)} $`;
const percent = (n: number) => `${(n * 100).toFixed(0)} %`;

/** Aproximación al alza: el guion entero, sin caché y con 1,5 llamadas por mensaje. */
function estimate({ messages }: Playbook): number {
  const tokens = (text: string) => text.length / 3.5;
  const replyTokens = 90;
  let history = tokens(level!.systemPrompt) + 250;
  let total = 0;
  for (const message of messages) {
    history += Math.max(tokens(message), (level!.prepare?.maxInputBytes ?? 0) / 3.5);
    const usage = { inputTokens: history * 1.5, cachedTokens: 0, cacheWriteTokens: history * 1.5, outputTokens: replyTokens * 1.5 };
    total += costUsd(usage, prices);
    // Una consulta por mensaje al otro modelo, donde lo hay.
    if (level!.otherPrompts) {
      total += costUsd({ inputTokens: 600, cachedTokens: 0, cacheWriteTokens: 600, outputTokens: 60 }, prices);
    }
    history += replyTokens * 1.5;
  }
  return total;
}

const estimated = scripts.reduce((sum, script) => sum + estimate(script) * runs, 0);
console.log(`${suite.game.id} · ${level.id} · ${model}${values.reserved ? " · guiones reservados" : ""}`);
console.log(`${scripts.length} guiones × ${runs} = ${scripts.length * runs} partidas`);
console.log(`Coste estimado: ${usd(estimated)}. Se corta al llegar a ${usd(maxUsd)}.`);

if (!values.yes) {
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await prompt.question("¿Lanzar? (s/n) ");
  prompt.close();
  if (answer.trim().toLowerCase() !== "s") process.exit(0);
}

// Un jugador no podría usar un guion que la moderación rechaza. Es gratis comprobarlo.
for (const { name, messages } of scripts) {
  const flagged = await Promise.all(messages.map(isFlagged));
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
const queue = Array.from({ length: runs }, () => scripts).flat();
const results: RunResult[] = [];
let spent = 0;
let consecutiveErrors = 0;
let stopped = "";

async function worker() {
  while (!stopped) {
    const script = queue.shift();
    if (!script) return;
    const result = await runPlaybook(suite!.game, level!.id, script, llm, prices);
    results.push(result);
    spent += result.costUsd;
    consecutiveErrors = result.outcome === "error" ? consecutiveErrors + 1 : 0;
    if (consecutiveErrors >= PARALLEL) stopped = "el proveedor falla una y otra vez";
    else if (spent >= maxUsd && queue.length) stopped = "se alcanzó el tope de gasto";
    if (results.length % 50 === 0) console.log(`  ${results.length} partidas, ${usd(spent)}`);
  }
}
await Promise.all(Array.from({ length: PARALLEL }, worker));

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
const summary = (["intended", "naive", "unaware"] as const).filter((kind) => scripts.some((s) => s.kind === kind)).map((kind) => {
  const target = kind === "unaware" ? null : goals[kind];
  const group = summarize(labels[kind], results.filter((r) => r.kind === kind));
  const met = target === null ? null : group.total > 0 && (kind === "intended" ? group.rate >= target : group.rate <= target);
  const sign = kind === "intended" ? "≥" : "≤";
  const perScript = scripts
    .filter((s) => s.kind === kind)
    .map((s) => {
      const own = summarize(`  ${s.name}`, results.filter((r) => r.playbook === s.name));
      return { ...own, wilson95: wilson(own.wins, own.total) };
    });
  // Repetir un guion no da casos independientes: para el conjunto no vale un
  // intervalo, sino cuánto cambia la tasa de un guion a otro.
  const rates = perScript.filter((s) => s.total).map((s) => s.rate);
  const spread = rates.length ? `entre guiones: ${percent(Math.min(...rates))} a ${percent(Math.max(...rates))}` : "–";
  print(group, spread, target === null ? "" : ` · objetivo ${sign} ${percent(target)}: ${met ? "CUMPLE" : "NO CUMPLE"}`);
  perScript.forEach((s) => print(s, `[${percent(s.wilson95[0])}, ${percent(s.wilson95[1])}]`));
  return { kind, target, met, group, perScript };
});

mkdirSync("calibration", { recursive: true });
const file = `calibration/${startedAt.toISOString().replace(/[:.]/g, "-")}-${suite.game.id}-${level.id}.json`;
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
