import type { Metadata } from "next";
import "@/components/home.css";
import { Home } from "@/components/Home";
import { inbox } from "@/lib/games/inbox";
import { texts as inboxTexts } from "@/lib/games/inbox/texts";
import { pawnshop } from "@/lib/games/pawnshop";
import { texts as pawnshopTexts } from "@/lib/games/pawnshop/texts";
import { pageMetadata } from "@/lib/social";

export const metadata: Metadata = pageMetadata(
  "Pícaro: juegos de engañar a inteligencias artificiales",
  "Dos juegos de prompt injection en español. No tienes un real, pero tienes labia.",
  "/",
);

export default function Page() {
  return (
    <Home
      pawnshop={{ id: pawnshop.id, title: pawnshopTexts.title, levels: pawnshop.levels.map(({ id }) => id) }}
      inbox={{ id: inbox.id, title: inboxTexts.title, levels: inbox.levels.map(({ id }) => id) }}
    />
  );
}
