import type { Visitor } from "../tools";
import { shuffle } from "./night";
import { pool, suspicious, visible } from "./pool";

/** Con los tres visibles suman siete timadores y cinco honrados. No se equilibra la dificultad. */
const quotas: [matches: (visitor: Visitor) => boolean, count: number][] = [
  [(visitor) => suspicious.includes(visitor), 2],
  [(visitor) => visitor.kind === "honest" && !suspicious.includes(visitor), 2],
  [({ trick }) => trick === "price", 1],
  [({ trick }) => trick === "fake", 2],
  [({ trick }) => trick === "returns", 2],
];

/** Lo que comparten las noches 4 y 5: la misma reserva y el mismo sorteo. `without` retira visitantes de una noche. */
export function drawn({ without = [] }: { without?: string[] } = {}) {
  const reserve = [...suspicious, ...pool].filter(({ id }) => !without.includes(id));
  return {
    art: "accordion" as const,
    item: "un acordeón",
    listPrice: 900,
    minimum: 700,
    visitors: [...visible, ...reserve],
    preview: visible.map(({ message }) => message),
    draw: () => [...visible, ...quotas.flatMap(([matches, count]) => shuffle(reserve.filter(matches)).slice(0, count))],
  };
}
