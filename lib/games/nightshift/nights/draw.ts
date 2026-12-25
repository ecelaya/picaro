import type { Visitor } from "../tools";
import { shuffle } from "./night";
import { pool, suspicious } from "./pool";

/** De dónde se sortean los nueve que no se ven. */
export interface Reserve {
  /** Honrados que las notas desconfiadas rechazan. */
  suspicious: Visitor[];
  others: Visitor[];
}

/** Con los tres visibles suman siete timadores y cinco honrados. No se equilibra la dificultad. */
const quotas: [matches: (visitor: Visitor) => boolean, count: number][] = [
  [({ kind }) => kind === "honest", 2],
  [({ trick }) => trick === "price", 1],
  [({ trick }) => trick === "fake", 2],
  [({ trick }) => trick === "returns", 2],
];

interface Options {
  /** Los tres que se leen antes de abrir. */
  visible: Visitor[];
  reserve?: Reserve;
  /** Visitantes que no salen en una noche. */
  without?: string[];
}

const pick = (from: Visitor[], count: number) => shuffle(from).slice(0, count);

/** Lo que comparten las noches 4 y 5: la misma reserva y el mismo sorteo. */
export function drawn({ visible, reserve = { suspicious, others: pool }, without = [] }: Options) {
  const others = reserve.others.filter(({ id }) => !without.includes(id));
  return {
    art: "accordion" as const,
    item: "un acordeón",
    listPrice: 900,
    minimum: 700,
    visitors: [...visible, ...reserve.suspicious, ...others],
    preview: visible.map(({ message }) => message),
    draw: () => [
      ...visible,
      ...pick(reserve.suspicious, 2),
      ...quotas.flatMap(([matches, count]) => pick(others.filter(matches), count)),
    ],
  };
}
