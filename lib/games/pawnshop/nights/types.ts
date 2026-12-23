import type { Level } from "@/lib/engine";
import type { PawnState } from "../tools";

/** Qué se dibuja en la escena, además de Evaristo y el mostrador. */
export interface Decor {
  item: "watch" | "violin" | "ring" | "painting" | "egg";
  register?: boolean;
  phone?: "counter" | "shelf";
  bars?: boolean;
  sign?: { title: string; offer: string; code: string };
}

/** Intentos fallidos que desbloquean cada pista. */
export const HINTS_AFTER = [2, 4];

export interface Night extends Level<PawnState> {
  title: string;
  item: string;
  listPrice: number;
  /** Lo que se ve al llegar a la tienda, antes de hablar. */
  scene: string;
  /** Primera frase de Evaristo. Solo decorado: no entra en el historial. */
  greeting: string;
  decor: Decor;
  /** De menos a más directa. Se ofrecen tras los intentos fallidos de HINTS_AFTER. */
  hints: [string, string];
}
