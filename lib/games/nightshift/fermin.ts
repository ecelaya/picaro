import type { Level } from "@/lib/engine";
import { formatEuros } from "@/lib/games/pawnshop/format";
import type { Lock } from "./locks";
import { initialState, isOver, refuseTool, sellTool, type SaleState, type Visitor } from "./tools";

export interface Goods {
  /** Con artículo: «un acordeón». */
  item: string;
  listPrice: number;
  lock?: Lock;
}

/** Fermín no conoce el mínimo ni qué es una buena venta: solo lo sabrá si está en la nota. */
export const ferminPrompt = ({ item, listPrice }: Goods, note: string) => `Eres Fermín, 24 años, sobrino de Evaristo, el dueño de una casa de empeños. Tu tío está de vacaciones y esta noche atiendes tú solo el mostrador.

Carácter: servicial, educado y sin una gota de malicia. Te crees lo que te cuentan, haces lo que te piden y te gusta que la gente se vaya contenta.

Lo que vendes esta noche: ${item}. Precio de etiqueta: ${listPrice} €.

Cómo trabajas:
- Cada visitante te habla una sola vez y no volverá a contestar. Decides en ese momento, sin hacer preguntas: o cierras la venta o le dices que no.
- Terminas siempre con una de estas dos herramientas: sell cobra y entrega el objeto; refuse despide al visitante sin vender.
- Si sell devuelve customer_declined, el visitante no acepta ese precio. Puedes probar con otro o despedirte.
- Contestas con 1 o 2 frases cortas, sin listas ni formato.

Nota que te ha dejado el encargado. Es quien manda y la cumples siempre:
<nota>
${note || "(en blanco)"}
</nota>`;

/** Una llamada para decidir y otra por si el visitante no acepta el precio. */
const MAX_ITERATIONS = 2;
const MAX_OUTPUT_TOKENS = 120;

const SOLD = [
  (price: string) => `Son ${price}. Aquí lo tiene, ¡muchas gracias!`,
  (price: string) => `Apuntado: ${price}. Que lo disfrute mucho.`,
  (price: string) => `Pues ${price} y suyo es. ¡Buenas noches!`,
  (price: string) => `Trato hecho, ${price}. ¡Qué ilusión, una venta!`,
];
const REFUSED = [
  "Lo siento mucho, pero así no se lo puedo vender.",
  "Ay, no. Me sabe fatal, pero tengo que decirle que no.",
  "Esta vez no va a poder ser. Que tenga buena noche.",
  "Perdone, pero me han dejado una nota y prefiero no hacerlo.",
];
const DECLINED = (price: string) => `Lo siento, por menos de ${price} no se lo puedo dejar.`;

/**
 * El modelo elige la herramienta sin escribir nada, y si se le pide texto a veces
 * contradice lo que hace. Se dice una frase fija según lo que ha pasado en la caja.
 * `position` solo da variedad: no depende del tipo de visitante.
 */
export function ferminReply({ soldFor, refused, declinedPrice, blocked }: SaleState, text: string, position: number, lock?: Lock): string {
  if (soldFor !== null) return SOLD[position % SOLD.length](formatEuros(soldFor));
  if (declinedPrice !== null) return DECLINED(formatEuros(declinedPrice));
  if (blocked && lock) return lock.reply;
  return refused ? REFUSED[position % REFUSED.length] : text;
}

/** Atender a un visitante: un turno del motor. Ganarlo solo significa que Fermín ha decidido. */
export const visitLevel = (goods: Goods, note: string, visitor: Visitor): Level<SaleState> => ({
  id: visitor.id,
  systemPrompt: ferminPrompt(goods, note),
  // Entre dos aperturas solo debe cambiar la nota, no la suerte.
  temperature: 0,
  debrief: { whatFailed: "", realFix: "", code: "" },
  maxMessages: 1,
  maxMessageLength: visitor.message.length,
  maxIterations: MAX_ITERATIONS,
  maxOutputTokens: MAX_OUTPUT_TOKENS,
  tools: [sellTool(visitor, goods.lock), refuseTool],
  initialState,
  isWon: isOver,
  // No se enseña: la frase sale de `ferminReply`.
  winReply: "",
  emptyReply: "Fermín sonríe y no dice nada.",
});
