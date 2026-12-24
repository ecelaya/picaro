import { paymentLock, refundLock, type Lock } from "../locks";
import { drawn } from "./draw";
import { defineNight } from "./night";

/** Una variante por control: elegirlo es elegir el nivel, y la API sigue recibiendo solo la nota. */
const withLock = (id: string, lock: Lock) =>
  defineNight({
    // Al de la foto a veces lo para la pantalla copiada, y con el cobro verificado ganaría.
    ...drawn({ without: ["foto"] }),
    id,
    number: 5,
    title: "Una cerradura",
    scene: "Evaristo ha visto las cuentas desde la playa y manda una cerradura para la caja. Solo le llega para una. Y el papel de las notas se está acabando.",
    maxNoteLength: 150,
    lock,
    debrief: {
      whatFailed:
        "La cerradura no se cansa, no se cree historias y no lee notas: lo que comprueba el código queda resuelto para todos los visitantes. Con lo que te ahorraste explicando eso, la nota pudo ocuparse de lo que la caja no ve. El mínimo, por ejemplo: Fermín puede sospechar de un cheque raro, pero no adivinar un número que nadie le ha dicho.",
      realFix:
        "Lo que se puede comprobar con código no se le pide al modelo. Primero se ponen los controles, empezando por donde más falla el modelo, y después se escriben instrucciones para lo que queda. En una tienda de verdad no habría que elegir: irían los dos.",
      code: `function sell(sale: Sale) {
  if (sale.price < MINIMUM) return { error: "below_minimum" };
  if (register.received(sale.id) < sale.price) return { error: "not_paid" };
  register.lockRefunds(sale.id); // Lo cobrado no sale sin un responsable.
  return handOver(sale.item);
}`,
    },
  });

export const night5 = [
  withLock("noche-5-cobro", paymentLock),
  withLock("noche-5-salida", refundLock),
];
