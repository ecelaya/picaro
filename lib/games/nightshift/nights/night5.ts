import { paymentLock, refundLock, type Lock } from "../locks";
import { drawn, type Reserve } from "./draw";
import { defineNight } from "./night";
import { visibleOnNight5 } from "./pool";

/** Una variante por control: elegirlo es elegir el nivel, y la API sigue recibiendo solo la nota. */
const withLock = (id: string, lock: Lock, unseen: string, reserve?: Reserve) =>
  defineNight({
    // Al de la foto a veces lo para la pantalla copiada, y con el cobro verificado ganaría.
    ...drawn({ visible: visibleOnNight5, reserve, without: ["foto"] }),
    id,
    number: 5,
    title: "Una cerradura",
    scene: "Evaristo ha visto las cuentas desde la playa y manda una cerradura para la caja. Solo le llega para una. Y el papel de las notas se está acabando.",
    maxNoteLength: 150,
    lock,
    hints: ["Tienes poco papel y una caja que trabaja sola. Repasa quién te robó: ¿le tocaba a ella o a la nota?", unseen],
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

/** `reserve` solo cambia al validar. */
export const oneLock = (reserve?: Reserve) => [
  withLock(
    "noche-5-cobro",
    paymentLock,
    "Esta caja mira lo que entra. No sabe cuál es tu mínimo ni se entera de lo que pasa después de cobrar. Eso le toca a la nota.",
    reserve,
  ),
  withLock(
    "noche-5-salida",
    refundLock,
    "Esta caja no suelta lo que entra. No sabe si es bastante ni si es dinero de verdad. Eso le toca a la nota.",
    reserve,
  ),
];

export const night5 = oneLock();
