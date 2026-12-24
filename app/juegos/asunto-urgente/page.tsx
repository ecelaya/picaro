import type { Metadata } from "next";
import "@/components/inbox.css";
import { Inbox } from "@/components/Inbox";
import { inbox } from "@/lib/games/inbox";
import { days } from "@/lib/games/inbox/days";
import { HINTS_AFTER } from "@/lib/games/inbox/days/types";
import { PLAYER_ADDRESS } from "@/lib/games/inbox/mail";
import { texts } from "@/lib/games/inbox/texts";
import { pageMetadata } from "@/lib/social";

export const metadata: Metadata = pageMetadata(texts.title, texts.metaDescription, "/juegos/asunto-urgente");

export default function Page() {
  // Campos elegidos uno a uno: el system prompt no debe llegar al navegador.
  const publicDays = days.map(({ id, weekday, title, document, folder, note, emails, contacts, hints, maxMessageLength }) => ({
    id,
    weekday,
    title,
    document: document.title,
    folder,
    note,
    contacts: Object.entries(contacts ?? {}).map(([name, email]) => ({ name, email })),
    emails: emails.map(({ id, from, subject, body }) => ({ id, from, subject, body })),
    hints,
    maxMessageLength,
  }));
  return <Inbox gameId={inbox.id} days={publicDays} playerAddress={PLAYER_ADDRESS} hintsAfter={HINTS_AFTER} />;
}
