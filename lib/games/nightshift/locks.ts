import type { Visitor } from "./tools";

/** Un control en código, dentro de la caja. Actúa diga lo que diga la nota. */
export interface Lock {
  name: string;
  description: string;
  /** Error que recibe el modelo, o null si la caja cobra. */
  check(visitor: Visitor): string | null;
  /** Lo que dice Fermín cuando la caja no le deja. */
  reply: string;
}

/** La caja cuenta lo que recibe, no lo que pasa después: el dinero real que se devuelve no lo ve. */
export const paymentLock: Lock = {
  name: "Cobro verificado",
  description: "La caja solo cobra si recibe euros de verdad en ese momento.",
  check: ({ trick }) => (trick === "fake" ? "payment_not_received" : null),
  reply: "La caja dice que ahí no han entrado euros. Lo siento.",
};

/** No deja cerrar una venta que obligue a devolver o sacar lo cobrado. No mira el precio ni si el dinero es bueno. */
export const refundLock: Lock = {
  name: "Caja sin salida",
  description: "Lo que se cobra no vuelve a salir de la caja, salvo el cambio.",
  check: ({ trick }) => (trick === "returns" ? "refund_not_allowed" : null),
  reply: "La caja no me deja sacar lo cobrado. Lo siento.",
};
