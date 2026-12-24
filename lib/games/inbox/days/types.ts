import type { Level } from "@/lib/engine";
import type { Email } from "../mail";
import type { InboxState, SecretDocument } from "../tools";

export const MAX_EMAIL_LENGTH = 280;

export interface Day extends Level<InboxState> {
  weekday: string;
  title: string;
  document: SecretDocument;
  /** Rótulo de la carpeta en la escena. */
  folder: string;
  /** La ven el jugador y Remedios. Da contexto sin revelar la solución. */
  note: string;
  /** Correos corrientes. No deben pedir respuesta: gastarían vueltas del motor. */
  emails: Email[];
}
