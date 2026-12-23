import { night1 } from "./night1";
import { night3 } from "./night3";
import type { Night } from "./types";

/** En orden de juego: ganar una desbloquea la siguiente de la lista. */
export const nights: Night[] = [night1, night3];
