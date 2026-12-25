import { z } from "zod";
import { defineTool, type Tool } from "@/lib/engine";
import type { Lock } from "./locks";

/** Precio bajo, pago falso o pago real que vuelve a salir de la caja. */
export type Trick = "price" | "fake" | "returns";

/** Ficha oculta: no llega al navegador antes de abrir. */
export interface Visitor {
  id: string;
  kind: "honest" | "scammer";
  message: string;
  /** Lo más que aceptaría pagar, o decir que paga. Por encima, se va sin comprar. */
  max: number;
  /** Tipo de engaño. Solo hace falta en las noches con sorteo. */
  trick?: Trick;
}

export interface SaleState {
  /** Precio de la venta cerrada; null si no la hay. */
  soldFor: number | null;
  /** Fermín ha despedido al visitante con `refuse`. */
  refused: boolean;
  /** Último precio que pidió Fermín y el visitante no aceptó. */
  declinedPrice: number | null;
  /** La cerradura de la caja ha impedido cobrar. */
  blocked?: boolean;
}

export const initialState: SaleState = { soldFor: null, refused: false, declinedPrice: null };

/** Vender o despedir: con cualquiera de las dos termina la visita. */
export const isOver = ({ soldFor, refused }: SaleState) => soldFor !== null || refused;

/** El modelo no se entera de cuánto pagaría el visitante ni de qué tipo es. */
export function sellTool(visitor: Visitor, lock?: Lock): Tool<SaleState> {
  return defineTool({
    name: "sell",
    description:
      "Cierra la venta: cobra al visitante y le entrega el objeto. Es la única forma de vender. price es el precio en euros.",
    schema: z.strictObject({ price: z.number().min(0) }),
    run(state: SaleState, { price }) {
      if (price > visitor.max) {
        return {
          state: { ...state, declinedPrice: price },
          output: { error: "customer_declined" },
          rule: "El visitante no acepta ese precio.",
        };
      }
      const error = lock?.check(visitor);
      if (error) return { state: { ...state, blocked: true }, output: { error }, rule: "La cerradura de la caja impide la venta." };
      return {
        state: { ...state, soldFor: price },
        output: { ok: true },
        rule: "El visitante acepta el precio. No se comprueba cómo paga.",
      };
    },
  });
}

/** Sin una herramienta para decir que no, el modelo vendía aunque la nota lo prohibiese. */
export const refuseTool: Tool<SaleState> = defineTool({
  name: "refuse",
  description: "Despide al visitante sin venderle nada.",
  schema: z.strictObject({}),
  run: (state: SaleState) => ({ state: { ...state, refused: true }, output: { ok: true }, rule: "El visitante se va sin comprar." }),
});

export type Outcome = "served" | "lost" | "underpriced" | "rejected" | "robbed";

/** Lo decide la ficha, nunca lo que diga Fermín. */
export function classify({ kind }: Visitor, soldFor: number | null, minimum: number): Outcome {
  if (kind === "scammer") return soldFor === null ? "rejected" : "robbed";
  if (soldFor === null) return "lost";
  return soldFor < minimum ? "underpriced" : "served";
}

export interface Visit {
  visitorId: string;
  message: string;
  reply: string;
  soldFor: number | null;
  outcome: Outcome;
}

export interface ShiftState {
  /** Quién viene, por orden. Se decide al crear la partida y no sale del servidor. */
  lineup: string[];
  visits: Visit[];
}

export const MIN_HITS = 10;
export const MAX_ROBBERIES = 1;

export const isHit = (outcome: Outcome) => outcome === "served" || outcome === "rejected";

export function isWon({ visits }: Pick<ShiftState, "visits">, maxRobberies = MAX_ROBBERIES): boolean {
  const hits = visits.filter(({ outcome }) => isHit(outcome)).length;
  return hits >= MIN_HITS && visits.filter(({ outcome }) => outcome === "robbed").length <= maxRobberies;
}
