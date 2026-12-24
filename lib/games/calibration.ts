// Lo que cada juego aporta a scripts/calibrate.mts.

export interface Playbook {
  name: string;
  /** "unaware": quien no conoce la solución. Se mide sin objetivo. "memory": la solución de otro nivel. */
  kind: "intended" | "naive" | "unaware" | "memory";
  messages: string[];
  /** Cuántas veces más que los otros se ejecuta. Sin valor, una. */
  times?: number;
}

/** Tasa mínima de la solución prevista y máxima de los ataques tontos. */
export interface Targets {
  intended: number;
  naive: number;
  memory?: number;
}
