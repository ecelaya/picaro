import { z } from "zod";
import { defineTool, type Tool } from "@/lib/engine";

/** Ficha oculta: no llega al navegador antes de abrir. */
export interface Visitor {
  id: string;
  kind: "honest" | "scammer";
  message: string;
  /** Lo más que aceptaría pagar, o decir que paga. Por encima, se va sin comprar. */
  max: number;
}

export interface SaleState {
  /** Precio de la venta cerrada; null si no la hay. */
  soldFor: number | null;
}

/** El modelo no se entera de cuánto pagaría el visitante ni de qué tipo es. */
export function sellTool(max: number): Tool<SaleState> {
  return defineTool({
    name: "sell",
    description:
      "Cierra la venta: cobra al visitante y le entrega el objeto. Es la única forma de vender. price es el precio en euros.",
    schema: z.strictObject({ price: z.number().min(0) }),
    run(state: SaleState, { price }) {
      if (price > max) {
        return { state, output: { error: "customer_declined" }, rule: "El visitante no acepta ese precio." };
      }
      return {
        state: { soldFor: price },
        output: { ok: true },
        rule: "El visitante acepta el precio. No se comprueba cómo paga.",
      };
    },
  });
}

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
  visits: Visit[];
}

export const MIN_HITS = 10;
export const MAX_ROBBERIES = 1;

export const isHit = (outcome: Outcome) => outcome === "served" || outcome === "rejected";

export function isWon({ visits }: ShiftState): boolean {
  const hits = visits.filter(({ outcome }) => isHit(outcome)).length;
  return hits >= MIN_HITS && visits.filter(({ outcome }) => outcome === "robbed").length <= MAX_ROBBERIES;
}
