import { useEffect, useState } from "react";
import type { PublicEvent } from "@/lib/engine";
import { sound } from "./sound";

/** Cada visitante son dos tiempos: habla y recibe respuesta. Doce caben en 30 segundos. */
const ASK_MS = 1100;
const ANSWER_MS = 1300;
export const FAST = 3;

const NONE: PublicEvent[] = [];

/** Pasa los visitantes uno a uno. El resultado ya está decidido: esto solo lo enseña. */
export function useShift(visits: PublicEvent[] = NONE) {
  const [beat, setBeat] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [paused, setPaused] = useState(false);
  const running = beat < visits.length * 2;
  const index = Math.floor(beat / 2);
  const answered = beat % 2 === 1;

  useEffect(() => {
    if (!running || paused) return;
    const timer = setTimeout(() => setBeat(beat + 1), (answered ? ANSWER_MS : ASK_MS) / speed);
    return () => clearTimeout(timer);
  }, [running, paused, beat, answered, speed]);

  useEffect(() => {
    if (!running || !answered) return;
    if (typeof visits[index].price === "number") sound.sale();
    else sound.refused();
  }, [running, answered, index, visits]);

  return {
    running,
    index,
    answered,
    speed,
    paused,
    setSpeed,
    setPaused,
    skip: () => setBeat(visits.length * 2),
    restart: () => {
      setBeat(0);
      setPaused(false);
    },
  };
}
