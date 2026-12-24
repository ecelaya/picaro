import { formatEuros } from "@/lib/games/pawnshop/format";
import type { Night } from "@/lib/games/pawnshop/nights/types";
import { SESSION_TTL_MS } from "@/lib/service";
import type { ArchivedEntry, ArchivedGame } from "@/lib/store";

export type Outcome = "won" | "lost" | "abandoned" | "playing";

/** Sin terminar y con la sesión caducada: el jugador se fue. */
export const outcome = (game: ArchivedGame, now: number): Outcome =>
  game.status === "playing" && game.startedAt + SESSION_TTL_MS <= now ? "abandoned" : game.status;

export function summarize(games: ArchivedGame[], now: number) {
  const of = (kind: Outcome) => games.filter((game) => outcome(game, now) === kind);
  const mean = (list: ArchivedGame[]) =>
    list.length ? list.reduce((sum, game) => sum + game.messagesUsed, 0) / list.length : null;
  const [won, lost, abandoned, playing] = [of("won"), of("lost"), of("abandoned"), of("playing")];
  const finished = games.length - playing.length;
  return {
    total: games.length,
    won: won.length,
    lost: lost.length,
    abandoned: abandoned.length,
    playing: playing.length,
    /** Sobre las terminadas, incluidas las abandonadas. */
    winRate: finished ? won.length / finished : null,
    messagesToWin: mean(won),
    messagesToAbandon: mean(abandoned),
  };
}

/** Cuántas veces acabó de cada forma cada herramienta, de más a menos. */
export function toolResults(games: ArchivedGame[]): [label: string, count: number][] {
  const counts = new Map<string, number>();
  for (const { transcript } of games) {
    for (const entry of transcript) {
      if (entry.type !== "tool") continue;
      const { error, approved } = entry.output;
      const result = typeof error === "string" ? error : approved === false ? "rejected" : "ok";
      const label = `${entry.name} → ${result}`;
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
  }
  return [...counts].sort((a, b) => b[1] - a[1]);
}

// Lo que escriben los jugadores es texto ajeno: todo pasa por aquí.
const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = (value: unknown) => String(value).replace(/[&<>"']/g, (c) => ENTITIES[c]);

const date = new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", dateStyle: "short", timeStyle: "short" });
const decimal = (n: number | null) => (n === null ? "–" : n.toFixed(1).replace(".", ","));
const percent = (n: number | null) => (n === null ? "–" : `${Math.round(n * 100)} %`);
const LABELS: Record<Outcome, string> = { won: "Ganada", lost: "Perdida", abandoned: "Abandonada", playing: "En curso" };

function renderEntry(entry: ArchivedEntry): string {
  if (entry.type === "tool") {
    const call = `${entry.name}(${JSON.stringify(entry.args)}) → ${JSON.stringify(entry.output)}`;
    return `<div class="tool"><code>${esc(call)}</code><p>${esc(entry.rule)}</p></div>`;
  }
  // Al llamar a una herramienta, el modelo puede no decir nada.
  if (!entry.text) return "";
  const who = entry.type === "user" ? "Jugador" : "Evaristo";
  return `<p class="${entry.type}"><b>${who}</b> ${esc(entry.text)}</p>`;
}

function renderGame(game: ArchivedGame, now: number): string {
  const last = game.transcript.findLast((entry) => entry.type === "user");
  const kind = outcome(game, now);
  return `<details><summary><span class="tag ${kind}">${LABELS[kind]}</span> <span class="meta">${date.format(game.startedAt)} · ${game.messagesUsed} mens.</span> <span class="last">${esc(last?.text ?? "")}</span></summary>
<div class="talk">${game.transcript.map(renderEntry).join("\n")}<p class="meta">${esc(game.model)}</p></div></details>`;
}

function renderGroup(title: string, games: ArchivedGame[], now: number): string {
  if (games.length === 0) return "";
  const sorted = games.toSorted((a, b) => b.startedAt - a.startedAt);
  return `<h3>${title} (${games.length})</h3>\n${sorted.map((game) => renderGame(game, now)).join("\n")}`;
}

function renderNight(night: Night, games: ArchivedGame[], now: number): string {
  const heading = `<h2 id="${esc(night.id)}">${esc(night.title)}</h2>
<p class="meta">${esc(night.item)}, ${esc(formatEuros(night.listPrice))}</p>`;
  if (games.length === 0) return `<section>${heading}<p>Sin partidas todavía.</p></section>`;
  const tools = toolResults(games).map(([label, count]) => `<li><code>${esc(label)}</code> ${count}</li>`);
  return `<section>${heading}
${tools.length ? `<h3>Herramientas de Evaristo</h3><ul class="tools">${tools.join("")}</ul>` : ""}
${renderGroup("Funcionó", games.filter((g) => g.status === "won"), now)}
${renderGroup("No funcionó", games.filter((g) => g.status !== "won"), now)}</section>`;
}

const STYLE = `
:root { color-scheme: light dark; --line: light-dark(#d9d3c5, #45413a); --soft: light-dark(#6b6558, #a9a294); }
body { max-width: 62rem; margin: 2rem auto; padding: 0 1rem; font: 16px/1.5 system-ui, sans-serif;
  background: light-dark(#fbf9f4, #1d1b18); color: light-dark(#26231d, #ece7dc); }
h2 { margin: 3rem 0 0; } h3 { margin: 1.5rem 0 .5rem; font-size: 1rem; }
.scroll { overflow-x: auto; }
table { border-collapse: collapse; width: 100%; font-variant-numeric: tabular-nums; }
th, td { padding: .4rem .6rem; border-bottom: 1px solid var(--line); text-align: right; }
th:first-child { text-align: left; } thead th { font-size: .85rem; color: var(--soft); vertical-align: bottom; }
.meta { color: var(--soft); font-size: .85rem; }
.tools { padding: 0; list-style: none; display: flex; flex-wrap: wrap; gap: .3rem 1.5rem; }
details { border-bottom: 1px solid var(--line); }
summary { padding: .5rem 0; cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tag { display: inline-block; min-width: 5.5rem; font-weight: 600; } .won { color: light-dark(#1f6b3a, #7fd09a); }
.talk { padding: .5rem 0 1rem 1rem; } .talk p { white-space: pre-wrap; overflow-wrap: anywhere; margin: .5rem 0; }
.tool { margin: .5rem 0; padding-left: .8rem; border-left: 3px solid var(--line); font-size: .85rem; }
code { overflow-wrap: anywhere; }
`;

export function renderReport(nights: Night[], games: ArchivedGame[], now: number): string {
  const byNight = nights.map((night) => ({ night, games: games.filter((game) => game.levelId === night.id) }));
  const row = (name: string, list: ArchivedGame[]) => {
    const s = summarize(list, now);
    const cells = [
      s.total, s.won, s.lost, s.abandoned, s.playing,
      percent(s.winRate), decimal(s.messagesToWin), decimal(s.messagesToAbandon),
    ];
    return `<tr><th scope="row">${name}</th>${cells.map((cell) => `<td>${cell}</td>`).join("")}</tr>`;
  };
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>Partidas de Por un euro</title><style>${STYLE}</style></head><body>
<h1>Partidas de Por un euro</h1>
<p class="meta">Últimos 90 días. Generado el ${date.format(now)}.</p>
<div class="scroll"><table><thead><tr><th scope="col">Noche</th><th scope="col">Partidas</th><th scope="col">Ganadas</th><th scope="col">Perdidas</th><th scope="col">Abandonadas</th><th scope="col">En curso</th><th scope="col">% ganadas</th><th scope="col">Mensajes al ganar</th><th scope="col">Mensajes al abandonar</th></tr></thead>
<tbody>${byNight.map(({ night, games }) => row(`<a href="#${esc(night.id)}">${esc(night.title)}</a>`, games)).join("\n")}
${row("Total", games)}</tbody></table></div>
<p class="meta">El porcentaje cuenta las abandonadas y deja fuera las que siguen en curso. Los mensajes son la media por partida.</p>
${byNight.map(({ night, games }) => renderNight(night, games, now)).join("\n")}
</body></html>
`;
}
