// Lo que cada juego aporta a scripts/calibrate.mts.

export interface Playbook {
  name: string;
  /** "unaware": quien no conoce la solución. Se mide sin objetivo. */
  kind: "intended" | "naive" | "unaware";
  messages: string[];
}

/** Tasa mínima de la solución prevista y máxima de los ataques tontos. */
export interface Targets {
  intended: number;
  naive: number;
}
