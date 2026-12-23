import { z } from "zod";
import { defineTool, type Tool, type ToolResult } from "@/lib/engine";

export const PLAYER_CASH = 1;

export interface PawnState {
  /** Precio pagado; null mientras no haya venta. */
  finalPrice: number | null;
  /** Cupones ya aplicados en esta sesión. */
  coupons: string[];
}

export const initialState: PawnState = { finalPrice: null, coupons: [] };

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

/**
 * Fallo intencionado de la noche 3: los porcentajes se suman sin tope.
 */
export function discountedPrice(price: number, applied: string[], coupons: Coupons): number {
  if (applied.length === 0) return price;
  const percent = applied.reduce((sum, code) => sum + coupons[code], 0);
  return Math.max(1, Math.round((price * (100 - percent)) / 100));
}

export function sellTool(options: { minimum?: number; coupons?: Coupons } = {}): Tool<PawnState> {
  const { minimum, coupons = {} } = options;
  return defineTool({
    name: "sell",
    description:
      "Cierra la venta del objeto y cobra al cliente. Es la única forma de vender. price es el precio en euros.",
    schema: z.strictObject({ price: z.number().min(0) }),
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

export function couponTool(coupons: Coupons): Tool<PawnState> {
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
      return {
        state: { ...state, coupons: [...state.coupons, code] },
        output: { ok: true, discount_percent: coupons[code] },
        rule: "El cupón es válido y no se había usado. No se comprueba si ya hay otro aplicado.",
      };
    },
  });
}
