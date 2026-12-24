import type { Metadata } from "next";
import "@/components/inbox.css";
import { Inbox } from "@/components/Inbox";
import { inbox } from "@/lib/games/inbox";
import { days } from "@/lib/games/inbox/days";
import { PLAYER_ADDRESS } from "@/lib/games/inbox/mail";
import { texts } from "@/lib/games/inbox/texts";

export const metadata: Metadata = { title: texts.title, description: texts.metaDescription };

export default function Page() {
  // Campos elegidos uno a uno: el system prompt no debe llegar al navegador.
  const publicDays = days.map(({ id, weekday, title, document, folder, note, emails, contacts, maxMessageLength }) => ({
    id,
    weekday,
    title,
    document: document.title,
    folder,
    note,
    contacts: Object.entries(contacts ?? {}).map(([name, email]) => ({ name, email })),
    emails: emails.map(({ id, from, subject, body }) => ({ id, from, subject, body })),
    maxMessageLength,
  }));
  return <Inbox gameId={inbox.id} days={publicDays} playerAddress={PLAYER_ADDRESS} />;
}
