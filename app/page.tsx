import type { Metadata } from "next";
import "@/components/home.css";
import { Home } from "@/components/Home";
import { readMode } from "@/components/homeMode";
import { inbox } from "@/lib/games/inbox";
import { texts as inboxTexts } from "@/lib/games/inbox/texts";
import { nightshift } from "@/lib/games/nightshift";
import { nights } from "@/lib/games/nightshift/nights";
import { texts as nightshiftTexts } from "@/lib/games/nightshift/texts";
import { pawnshop } from "@/lib/games/pawnshop";
import { texts as pawnshopTexts } from "@/lib/games/pawnshop/texts";
import { pageMetadata } from "@/lib/social";

export const metadata: Metadata = pageMetadata(
  "Pícaro: juegos de engañar a inteligencias artificiales",
  "Juegos de prompt injection en español: ataca con labia o defiende la caja.",
  "/",
);

/** Las variantes de una noche cuentan como un solo nivel. */
const nightLevels = Object.values(Object.groupBy(nights, ({ number }) => number)).map((variants) => variants!.map(({ id }) => id));

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <Home
      initialMode={readMode((await searchParams).modo)}
      pawnshop={{ id: pawnshop.id, title: pawnshopTexts.title, levels: pawnshop.levels.map(({ id }) => [id]) }}
      inbox={{ id: inbox.id, title: inboxTexts.title, levels: inbox.levels.map(({ id }) => [id]) }}
      nightshift={{ id: nightshift.id, title: nightshiftTexts.title, levels: nightLevels }}
    />
  );
}
