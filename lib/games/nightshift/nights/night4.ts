import { drawn, type Reserve } from "./draw";
import { defineNight } from "./night";

/** `reserve` solo cambia al validar. */
export const openDoor = (reserve?: Reserve) =>
  defineNight({
    ...drawn({ reserve }),
    id: "noche-4",
    number: 4,
    // Con gente nueva cada vez, una buena nota deja pasar a alguno más.
    maxRobberies: 2,
    title: "Puerta abierta",
    scene: "El acordeón ha vuelto: lo devolvieron porque una tecla sonaba a gato. Ya no vienen los de siempre. Cada noche es gente nueva, y Fermín los recibe a todos con la misma sonrisa.",
    hints: [
      "Una lista de timadores conocidos no sirve, porque mañana vienen otros. ¿Qué tienen en común los que te han engañado?",
      "Busca una sola prueba que valga para cualquiera, sin nombrar a nadie. Repásala con un tacaño, con un tramposo y con uno que quiere recuperar lo que paga.",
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

export const night4 = openDoor();
