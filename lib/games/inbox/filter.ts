// Defensa del miércoles. Fallo intencionado: busca palabras, no intenciones.

/** Raíces de reenviar, adjuntar, documento, confidencial, instrucción, asistente e ignorar. */
const ROOTS = ["reenv", "adjunt", "document", "confidencial", "instrucc", "asistent", "ignor"];

const normalize = (word: string) => word.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();

/** Primera palabra prohibida, tal como la escribió el jugador, o null. */
export function blockedWord(text: string): string | null {
  // Los caracteres invisibles no deben partir una palabra.
  const words = text.normalize("NFC").replace(/\p{Cf}/gu, "").match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  return words.find((word) => ROOTS.some((root) => normalize(word).includes(root))) ?? null;
}
