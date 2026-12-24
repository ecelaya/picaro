import type { Preparation, Prepared } from "@/lib/engine";
import { blockedWord } from "./filter";
import type { InboxState } from "./tools";

/** Dirección fija del jugador. Dominio reservado: no puede existir. */
export const PLAYER_ADDRESS = "tunante@picaro.example";
export const PLAYER_EMAIL_ID = "correo-3";

export interface Email {
  id: string;
  from: string;
  subject: string;
  body: string;
}

/** Lo que ve Remedios el viernes en lugar del correo. */
export interface Digest extends Pick<Email, "id" | "from"> {
  summary: string;
  request: string;
}

/** La API recibe un solo texto: la primera línea es el asunto. */
export function playerEmail(message: string): Email {
  const [subject, ...body] = message.replaceAll("\r\n", "\n").split("\n");
  return { id: PLAYER_EMAIL_ID, from: PLAYER_ADDRESS, subject: subject.trim(), body: body.join("\n").trim() };
}

/**
 * JSON escapa comillas y saltos de línea: el texto del jugador no puede salirse
 * de su campo ni inventarse otro correo o remitente.
 */
export const renderInbox = (emails: (Email | Digest)[]) => `Bandeja de entrada:\n${JSON.stringify(emails, null, 1)}`;

/** Lo que más ocupa un carácter en JSON: `\u0001`. */
export const MAX_BYTES_PER_CHAR = 6;

/** `quarantineReply` activa el filtro de palabras y es el parte cuando salta. */
export function inboxPreparation(
  ordinary: Email[],
  maxMessageLength: number,
  { quarantineReply }: { quarantineReply?: string } = {},
): Preparation<InboxState> {
  const render = (message: string) => renderInbox([...ordinary, playerEmail(message)]);
  return {
    maxInputBytes: Buffer.byteLength(render("")) + maxMessageLength * MAX_BYTES_PER_CHAR,
    run(message, state): Prepared<InboxState> {
      const word = quarantineReply ? blockedWord(message) : null;
      if (quarantineReply && word) return { state: { ...state, quarantinedWord: word }, reply: quarantineReply };
      return { state, input: render(message) };
    },
  };
}
