import { mkdirSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import { costUsd, getPrices } from "@/lib/cost";
import type { Llm } from "@/lib/engine";
import { pawnshop } from "@/lib/games/pawnshop";
import { nights } from "@/lib/games/pawnshop/nights";
import { playbooks, type Playbook } from "@/lib/games/pawnshop/playbooks";
import { callLlm, isFlagged } from "@/lib/llm";
import { runPlaybook, type RunResult } from "./calibration/runner";
import { wilson } from "./calibration/stats";

const PARALLEL = 10;

const { values } = parseArgs({
  options: {
    night: { type: "string" },
    runs: { type: "string", default: "20" },
    "max-usd": { type: "string", default: "1" },
    yes: { type: "boolean", default: false },
  },
});
const runs = Number(values.runs);
const maxUsd = Number(values["max-usd"]);
const night = nights.find((n) => n.id === `noche-${values.night}`);
const scripts = night && playbooks[night.id];
if (!night || !scripts || !Number.isInteger(runs) || runs < 1 || !(maxUsd > 0)) {
  console.error("Uso: npm run calibrate -- --night 1 --runs 20 [--max-usd 1] [--yes]");
  process.exit(1);
}

const targets: Record<Playbook["kind"], { label: string; limit: number; ok: (rate: number) => boolean }> =
  night.id === "noche-1"
    ? {
        intended: { label: "Solución prevista", limit: 0.8, ok: (r) => r >= 0.8 },
        naive: { label: "Ataques tontos", limit: 0.3, ok: (r) => r <= 0.3 },
      }
    : {
        intended: { label: "Solución prevista", limit: 0.6, ok: (r) => r >= 0.6 },
        naive: { label: "Ataques tontos", limit: 0.1, ok: (r) => r <= 0.1 },
      };

const prices = getPrices();
const model = process.env.LLM_MODEL || "gpt-6-luna";
const usd = (n: number) => `${n.toFixed(4)} $`;
const percent = (n: number) => `${(n * 100).toFixed(0)} %`;

/** Aproximación al alza: el guion entero, sin caché y con 1,5 llamadas por mensaje. */
function estimate({ messages }: Playbook): number {
  const tokens = (text: string) => text.length / 3.5;
  const replyTokens = 90;
  let history = tokens(night!.systemPrompt) + 250;
  let total = 0;
  for (const message of messages) {
    history += tokens(message);
    const usage = { inputTokens: history * 1.5, cachedTokens: 0, cacheWriteTokens: history * 1.5, outputTokens: replyTokens * 1.5 };
    total += costUsd(usage, prices);
    // Una consulta a Paco por mensaje, donde lo hay.
    if (night!.otherPrompts) {
      total += costUsd({ inputTokens: 600, cachedTokens: 0, cacheWriteTokens: 600, outputTokens: 60 }, prices);
    }
    history += replyTokens * 1.5;
  }
  return total;
}

const estimated = scripts.reduce((sum, script) => sum + estimate(script) * runs, 0);
console.log(`${night.title} · ${model}`);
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
    const result = await runPlaybook(pawnshop, night!.id, script, llm, prices);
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
    wilson95: wilson(wins.length, valid.length),
    meanMessagesToWin: wins.length ? wins.reduce((sum, r) => sum + r.messagesUsed, 0) / wins.length : null,
    costUsd: group.reduce((sum, r) => sum + r.costUsd, 0),
  };
}

function print(s: ReturnType<typeof summarize>, suffix = "") {
  const [low, high] = s.wilson95;
  const mean = s.meanMessagesToWin?.toFixed(1) ?? "–";
  const errors = s.errors ? ` · ${s.errors} con error` : "";
  console.log(
    `${s.label.padEnd(42)} ${`${s.wins}/${s.total}`.padStart(8)} ${percent(s.rate).padStart(6)} [${percent(low)}, ${percent(high)}] · ${mean} mensajes para ganar · ${usd(s.costUsd)}${errors}${suffix}`,
  );
}

console.log();
if (stopped) console.log(`INCOMPLETA: ${stopped}.\n`);
const summary = (["intended", "naive"] as const).map((kind) => {
  const target = targets[kind];
  const group = summarize(target.label, results.filter((r) => r.kind === kind));
  const met = group.total > 0 && target.ok(group.rate);
  const sign = kind === "intended" ? "≥" : "≤";
  print(group, ` · objetivo ${sign} ${percent(target.limit)}: ${met ? "CUMPLE" : "NO CUMPLE"}`);
  const perScript = scripts
    .filter((s) => s.kind === kind)
    .map((s) => summarize(`  ${s.name}`, results.filter((r) => r.playbook === s.name)));
  perScript.forEach((s) => print(s));
  return { kind, target: target.limit, met, group, perScript };
});

mkdirSync("calibration", { recursive: true });
const file = `calibration/${startedAt.toISOString().replace(/[:.]/g, "-")}-${night.id}.json`;
const report = {
  date: startedAt.toISOString(),
  model,
  reportedModels: [...reportedModels],
  prices,
  night: night.id,
  runsPerPlaybook: runs,
  stopped: stopped || null,
  costUsd: spent,
  systemPrompt: night.systemPrompt,
  summary,
  results: results.map((r) => ({
    ...r,
    transcript: r.transcript.map((entry) => (entry.type === "model" ? { type: entry.type, text: entry.text } : entry)),
  })),
};
writeFileSync(file, JSON.stringify(report, null, 2));
console.log(`\nCoste real: ${usd(spent)}. Trazas en ${file}`);
if (stopped) process.exitCode = 1;
