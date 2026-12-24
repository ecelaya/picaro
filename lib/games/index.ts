import type { Game } from "../engine";
import { inbox } from "./inbox";
import { pawnshop } from "./pawnshop";

export const games: Game[] = [pawnshop, inbox];
