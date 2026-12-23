// En Windows, el terminal de VS Code puede dar la ruta con «c:» en minúscula y
// Vitest acaba cargado dos veces. Se lanza desde la forma canónica de la ruta.
import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { join } from "node:path";

const cwd = realpathSync.native(process.cwd());
const vitest = join(cwd, "node_modules/vitest/vitest.mjs");
const { status } = spawnSync(process.execPath, [vitest, "run", ...process.argv.slice(2)], {
  cwd,
  stdio: "inherit",
});
process.exit(status ?? 1);
