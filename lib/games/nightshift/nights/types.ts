import type { Level } from "@/lib/engine";
import type { Goods } from "../fermin";
import type { ShiftState, Visitor } from "../tools";

export const MAX_NOTE_LENGTH = 400;

export interface Night extends Level<ShiftState>, Goods {
  title: string;
  /** Lo menos que se puede cobrar. Lo ve el jugador; Fermín, no. */
  minimum: number;
  /** Lo que se cuenta antes de abrir. */
  scene: string;
  visitors: Visitor[];
}
