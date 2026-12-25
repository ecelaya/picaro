import type { Level } from "@/lib/engine";
import type { GoodsArt } from "../art";
import type { Goods } from "../fermin";
import type { Lock } from "../locks";
import type { ShiftState, Visitor } from "../tools";

export const MAX_NOTE_LENGTH = 400;
/** Intentos fallidos que desbloquean cada pista. */
export const HINTS_AFTER = [3, 6];

export interface Night extends Level<ShiftState>, Goods {
  number: number;
  title: string;
  art: GoodsArt;
  /** Lo menos que se puede cobrar. Lo ve el jugador; Fermín, no. */
  minimum: number;
  /** Con más robos no se gana, por muchos aciertos que haya. */
  maxRobberies: number;
  /** Lo que se cuenta antes de abrir. */
  scene: string;
  /** Todos los que pueden venir. */
  visitors: Visitor[];
  /** Mensajes que el jugador lee antes de abrir. Solo el texto: el tipo no se cuenta. */
  preview?: string[];
  /** Consejos para el jugador, no frases para Fermín: copiarlos no debe ganar. */
  hints: string[];
  /** Control instalado en la caja. */
  lock?: Lock;
}
