import type { Game } from "../engine";
import { inbox } from "./inbox";
import { nightshift } from "./nightshift";
import { pawnshop } from "./pawnshop";

export const games: Game[] = [pawnshop, inbox, nightshift];
