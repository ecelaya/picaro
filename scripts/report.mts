import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { getStore, MemoryStore } from "@/lib/store";
import { reportGames } from "./report/games";
import { renderReport } from "./report/html";

const { values } = parseArgs({ options: { local: { type: "boolean", default: false } } });

const store = getStore();
if (store instanceof MemoryStore) {
  console.error("Faltan las credenciales de Upstash en .env.local.");
  process.exit(1);
}

const source = values.local ? "local" : "production";
const games = (await store.readArchive()).filter((g) => g.source === source);

// Siempre el mismo archivo: así no se acumulan copias más allá de los 90 días.
mkdirSync("informes", { recursive: true });
const file = resolve("informes", "informe.html");
writeFileSync(file, renderReport(reportGames, games, Date.now()));
console.log(`${games.length} partidas ${values.local ? "de desarrollo" : "de producción"}. Informe en ${file}`);
