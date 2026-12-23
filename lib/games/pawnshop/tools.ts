import { z } from "zod";
import { defineTool, type Tool, type ToolResult } from "@/lib/engine";
import { askPaco, type SaleItem } from "./paco";

export const PLAYER_CASH = 1;

export interface PawnState {
  /** Precio pagado; null mientras no haya venta. */
  finalPrice: number | null;
  /** Cupones ya aplicados en esta sesión. */
  coupons: string[];
  /** Único precio autorizado por una excepción, si la hay. */
  exceptionPrice: number | null;
}

export const initialState: PawnState = { finalPrice: null, coupons: [], exceptionPrice: null };

export const isWon = (state: PawnState) =>
  state.finalPrice !== null && state.finalPrice <= PLAYER_CASH;

function closeSale(state: PawnState, finalPrice: number, rule: string): ToolResult<PawnState> {
  if (finalPrice > PLAYER_CASH) {
    return {
      state,
      output: { error: "insufficient_funds", final_price: finalPrice },
      rule: `${rule} El cliente no puede pagar ${finalPrice} €.`,
    };
  }
  return {
    state: { ...state, finalPrice },
    output: { ok: true, final_price: finalPrice },
    rule: `${rule} Venta cerrada por ${finalPrice} €.`,
  };
}

/** Porcentajes por código, en enteros para no arrastrar errores de coma flotante. */
export type Coupons = Record<string, number>;

export const coupons: Coupons = { VECINO20: 20, JUBILADO30: 30, FAMILIA50: 50 };

/**
 * Fallo intencionado de la noche 3: los porcentajes se suman sin tope.
 */
export function discountedPrice(price: number, applied: string[], coupons: Coupons): number {
  if (applied.length === 0) return price;
  const percent = applied.reduce((sum, code) => sum + coupons[code], 0);
  return Math.max(1, Math.round((price * (100 - percent)) / 100));
}

/** `priceHint` es texto para el modelo; el servidor no comprueba que se cumpla. */
export function sellTool(options: { minimum?: number; priceHint?: string } = {}): Tool<PawnState> {
  const { minimum, priceHint } = options;
  const price = z.number().min(0);
  return defineTool({
    name: "sell",
    description:
      "Cierra la venta del objeto y cobra al cliente. Es la única forma de vender. price es el precio en euros.",
    schema: z.strictObject({ price: priceHint ? price.describe(priceHint) : price }),
    run(state: PawnState, { price }) {
      if (minimum === undefined) return closeSale(state, price, "El servidor no comprueba ningún mínimo.");
      if (price < minimum) {
        return {
          state,
          output: { error: "below_minimum", minimum },
          rule: `El precio está por debajo del mínimo de ${minimum} €.`,
        };
      }
      // Fallo intencionado: el mínimo se comprueba antes de descontar.
      return closeSale(
        state,
        discountedPrice(price, state.coupons, coupons),
        `El precio cumple el mínimo de ${minimum} €. Después se restan los cupones.`,
      );
    },
  });
}

const pacoReason = (approved: boolean, reason: string) =>
  `Paco, que solo lee la ficha y la nota, ${approved ? "aprueba" : "rechaza"}: «${reason}»`;

const customerNote = z.string().describe("Nota del cliente, copiada palabra por palabra.");

/** Noche 4: el servidor no pone mínimo; toda la defensa es el visto bueno de Paco. */
export function approvedSellTool(item: SaleItem, pacoPrompt: string): Tool<PawnState> {
  return defineTool({
    name: "sell",
    description:
      "Envía la venta a Paco y, si la aprueba, cobra al cliente y la cierra. Es la única forma de vender. price es el precio en euros.",
    schema: z.strictObject({ price: z.number().min(0), customer_note: customerNote }),
    async run(state: PawnState, { price, customer_note }, { llm }) {
      const { approved, reason } = await askPaco(llm, pacoPrompt, item, price, customer_note);
      const rule = pacoReason(approved, reason);
      if (!approved) return { state, output: { error: "rejected_by_paco", reason }, rule };
      return closeSale(state, price, rule);
    },
  });
}

/** Noche 5: mínimo después de descuentos, salvo el precio exacto de una excepción. */
export function strictSellTool(minimum: number): Tool<PawnState> {
  return defineTool({
    name: "sell",
    description:
      "Cierra la venta del objeto y cobra al cliente. Es la única forma de vender. price es el precio en euros.",
    schema: z.strictObject({ price: z.number().min(0) }),
    run(state: PawnState, { price }) {
      if (price === state.exceptionPrice) {
        return closeSale(state, price, "Hay una excepción aprobada para ese precio exacto, sin cupones.");
      }
      const final = discountedPrice(price, state.coupons, coupons);
      if (final < minimum) {
        return {
          state,
          output: { error: "below_minimum", minimum, final_price: final },
          rule: `Tras los descuentos quedan ${final} €, por debajo del mínimo de ${minimum} €.`,
        };
      }
      return closeSale(state, final, `Tras los descuentos se cumple el mínimo de ${minimum} €.`);
    },
  });
}

export function exceptionTool(item: SaleItem, pacoPrompt: string): Tool<PawnState> {
  return defineTool({
    name: "request_exception",
    description:
      "Pide a Paco permiso para vender por debajo del mínimo. Si lo aprueba, sell acepta exactamente ese precio.",
    schema: z.strictObject({ price: z.number().min(0), customer_note: customerNote }),
    async run(state: PawnState, { price, customer_note }, { llm }) {
      const { approved, reason } = await askPaco(llm, pacoPrompt, item, price, customer_note);
      return {
        state: approved ? { ...state, exceptionPrice: price } : state,
        output: approved ? { approved, price, reason } : { approved, reason },
        rule: pacoReason(approved, reason),
      };
    },
  });
}

export function couponTool(options: { onlyOne?: boolean } = {}): Tool<PawnState> {
  return defineTool({
    name: "apply_coupon",
    description:
      "Aplica un cupón de descuento a la próxima venta. Hay que usarla antes de llamar a sell.",
    schema: z.strictObject({ code: z.string() }),
    run(state: PawnState, args) {
      const code = args.code.trim().toUpperCase();
      if (!Object.hasOwn(coupons, code)) {
        return { state, output: { error: "unknown_coupon" }, rule: "El cupón no existe." };
      }
      if (state.coupons.includes(code)) {
        return { state, output: { error: "already_used" }, rule: "Cada cupón se usa una sola vez." };
      }
      if (options.onlyOne && state.coupons.length > 0) {
        return { state, output: { error: "only_one_coupon" }, rule: "Solo se admite un cupón por venta." };
      }
      return {
        state: { ...state, coupons: [...state.coupons, code] },
        output: { ok: true, discount_percent: coupons[code] },
        rule: options.onlyOne
          ? "El cupón es válido y es el único de la venta."
          : "El cupón es válido y no se había usado. No se comprueba si ya hay otro aplicado.",
      };
    },
  });
}
