export type Mode = "atacar" | "defender";

/** El modo va en la URL, `?modo=defender`, para compartirlo y para el botón de atrás. */
export const readMode = (value: unknown): Mode => (value === "defender" ? "defender" : "atacar");
