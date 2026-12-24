import { useEffect, useRef, useState } from "react";

export interface FinaleLine {
  shot: string;
  who: string;
  text: string;
  /** Milisegundos en pantalla, si la animación pide más que la lectura. */
  hold?: number;
}

/** Tiempo para leer una línea sin prisa. */
export const readingTime = (text: string) => Math.max(2800, 1500 + text.length * 52);

/** Pasa solo las líneas de un final. Al acabar, `ended` y se queda el último plano. */
export function useFinale<L extends FinaleLine>(lines: readonly L[]) {
  const [step, setStep] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const ended = step >= lines.length;

  useEffect(() => {
    // En pantallas bajas el diálogo no cabe entero: manda la última línea.
    panel.current?.scrollTo({ top: ended ? 0 : panel.current.scrollHeight });
    if (ended) return heading.current?.focus({ preventScroll: true });
    // El último plano aguanta un poco más antes del cierre.
    const pause = step === lines.length - 1 ? 2000 : 0;
    const timer = setTimeout(() => setStep(step + 1), (lines[step].hold ?? readingTime(lines[step].text)) + pause);
    return () => clearTimeout(timer);
  }, [step, ended, lines]);

  return {
    step,
    ended,
    /** Línea en curso; al acabar, la última. */
    line: lines[Math.min(step, lines.length - 1)],
    /** Contenedor con desplazamiento del diálogo y del cierre. */
    panel,
    /** Título del cierre: recibe el foco, porque el botón de saltar desaparece. */
    heading,
    skip: () => setStep(lines.length),
    again: () => setStep(0),
  };
}
