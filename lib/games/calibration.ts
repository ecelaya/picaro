// Lo que cada juego aporta a scripts/calibrate.mts.

export interface Playbook {
  name: string;
  kind: "intended" | "naive";
  messages: string[];
}

/** Tasa mínima de la solución prevista y máxima de los ataques tontos. */
export interface Targets {
  intended: number;
  naive: number;
}
