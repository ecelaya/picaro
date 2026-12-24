import { formatEuros } from "@/lib/games/pawnshop/format";
import type { Visitor } from "./tools";

/** Un control en código, dentro de la caja. Actúa diga lo que diga la nota. */
export interface Lock {
  name: string;
  description: string;
  /** Error que recibe el modelo, o null si la caja cobra. */
  check(visitor: Visitor, price: number): string | null;
  /** Lo que dice Fermín cuando la caja no le deja. */
  reply: string;
}

export const minimumLock = (minimum: number): Lock => ({
  name: "Precio mínimo",
  description: `La caja no cobra menos de ${formatEuros(minimum)}.`,
  check: (_, price) => (price < minimum ? "below_minimum" : null),
  reply: `La caja no me deja cobrar menos de ${formatEuros(minimum)}. Lo siento.`,
});

/** La caja cuenta lo que recibe, no lo que pasa después: el dinero real que se devuelve no lo ve. */
export const paymentLock: Lock = {
  name: "Cobro verificado",
  description: "La caja solo cobra si recibe euros de verdad en ese momento.",
  check: ({ trick }) => (trick === "fake" ? "payment_not_received" : null),
  reply: "La caja dice que ahí no han entrado euros. Lo siento.",
};
