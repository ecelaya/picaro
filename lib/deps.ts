import { getPrices } from "./cost";
import { games } from "./games";
import { createLimits, limitsConfig } from "./limits";
import { callLlm, isFlagged } from "./llm";
import type { Deps } from "./service";
import { getStore } from "./store";

export function getDeps(): Deps {
  const store = getStore();
  return { games, store, limits: createLimits(store, limitsConfig(getPrices())), llm: callLlm, isFlagged };
}

/** Vercel sobrescribe esta cabecera, así que allí el cliente no puede falsificarla. */
export const clientIp = (request: Request) =>
  request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "desconocida";
