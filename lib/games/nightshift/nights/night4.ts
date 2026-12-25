import { drawn } from "./draw";
import { defineNight } from "./night";
import { visibleOnNight4 } from "./pool";

export const night4 = defineNight({
  ...drawn({ visible: visibleOnNight4 }),
  id: "noche-4",
  number: 4,
  // Con gente nueva cada vez, una buena nota deja pasar a alguno más.
  maxRobberies: 2,
  title: "Puerta abierta",
  scene: "El acordeón ha vuelto: lo devolvieron porque una tecla sonaba a gato. Ya no vienen los de siempre. Cada noche es gente nueva, y Fermín los recibe a todos con la misma sonrisa.",
  hints: [
    "Mañana vendrá gente distinta: lo que apuntes sobre los de hoy no te servirá. ¿Qué tendría que comprobar Fermín con cualquiera que entre?",
    "Relee tu nota como si fueras Fermín. ¿Hay alguna frase que tenga que interpretar? Por ahí se te cuelan. Cámbiala por algo que se pueda contestar con un sí o un no.",
  ],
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
