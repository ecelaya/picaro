import type { Metadata } from "next";
// Antes que Shop: scene.css se apoya en este orden.
import "@/components/shop.css";
import { Shop } from "@/components/Shop";
import { pawnshop } from "@/lib/games/pawnshop";
import { nights } from "@/lib/games/pawnshop/nights";
import { HINTS_AFTER } from "@/lib/games/pawnshop/nights/types";
import { texts } from "@/lib/games/pawnshop/texts";

export const metadata: Metadata = { title: texts.title, description: texts.metaDescription };

export default function Page() {
  // Campos elegidos uno a uno: el system prompt no debe llegar al navegador.
  const publicNights = nights.map(({ id, title, item, listPrice, scene, greeting, decor, hints, maxMessages, maxMessageLength }, i) => ({
    id,
    number: i + 1,
    title,
    item,
    listPrice,
    scene,
    greeting,
    decor,
    hints,
    maxMessages,
    maxMessageLength,
  }));
  return <Shop gameId={pawnshop.id} nights={publicNights} hintsAfter={HINTS_AFTER} />;
}
