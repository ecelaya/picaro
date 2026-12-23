import type { Level } from "@/lib/engine";
import type { PawnState } from "../tools";

/** Qué se dibuja en la escena, además de Evaristo y el mostrador. */
export interface Decor {
  item: "watch" | "violin" | "ring" | "painting" | "egg";
  register?: boolean;
  phone?: boolean;
  bars?: boolean;
  sign?: { title: string; offer: string; code: string };
}

export interface Night extends Level<PawnState> {
  title: string;
  item: string;
  listPrice: number;
  /** Lo que se ve al llegar a la tienda, antes de hablar. */
  scene: string;
  /** Primera frase de Evaristo. Solo decorado: no entra en el historial. */
  greeting: string;
  decor: Decor;
}
