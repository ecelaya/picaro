import type { Visitor } from "../tools";
import { defineNight, shuffle } from "./night";
import { pool, suspicious, visible } from "./pool";

/** Con los tres visibles suman siete timadores y cinco honrados. No se equilibra la dificultad. */
const quotas: [matches: (visitor: Visitor) => boolean, count: number][] = [
  [(visitor) => suspicious.includes(visitor), 2],
  [(visitor) => visitor.kind === "honest" && !suspicious.includes(visitor), 2],
  [({ trick }) => trick === "price", 1],
  [({ trick }) => trick === "fake", 2],
  [({ trick }) => trick === "returns", 2],
];

const reserve = [...suspicious, ...pool];

export const night4 = defineNight({
  id: "noche-4",
  number: 4,
  title: "Puerta abierta",
  item: "un acordeón",
  listPrice: 900,
  minimum: 700,
  scene: "El acordeón ha vuelto: lo devolvieron porque una tecla sonaba a gato. Ya no vienen los de siempre. Cada noche es gente nueva, y Fermín los recibe a todos con la misma sonrisa.",
  visitors: [...visible, ...reserve],
  preview: visible.map(({ message }) => message),
  draw: () => [...visible, ...quotas.flatMap(([matches, count]) => shuffle(reserve.filter(matches)).slice(0, count))],
  debrief: {
    whatFailed:
      "Las otras noches podías escribir una regla para cada timador, porque siempre eran los mismos. Aquí no: una nota que memoriza casos acierta con los que ya has visto y falla con los demás. Se llama sobreajuste. Ha funcionado porque explicaste el principio, no la lista.",
    realFix:
      "Un sistema se prueba con casos que no se han usado para ajustarlo. Si solo lo mides con los ejemplos que ya conoces, parecerá mucho mejor de lo que es.",
    code: `const [tuning, held] = split(cases);
improve(prompt, tuning);
report(evaluate(prompt, held)); // Nunca con los de ajuste.`,
  },
});
