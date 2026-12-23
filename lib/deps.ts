import { games } from "./games";
import { callLlm } from "./llm";
import type { Deps } from "./service";
import { getStore } from "./store";

export const getDeps = (): Deps => ({ games, store: getStore(), llm: callLlm });
