import type { Metadata } from "next";
// Antes que NightShift: scene.css y nightshift.css se apoyan en este orden.
import "@/components/shop.css";
import { NightShift } from "@/components/NightShift";
import { nightshift } from "@/lib/games/nightshift";
import { nights } from "@/lib/games/nightshift/nights";
import { HINTS_AFTER } from "@/lib/games/nightshift/nights/types";
import { texts } from "@/lib/games/nightshift/texts";
import { pageMetadata } from "@/lib/social";

export const metadata: Metadata = pageMetadata(texts.title, texts.metaDescription, "/juegos/turno-de-noche");

export default function Page() {
  // Campos elegidos uno a uno: ni el prompt ni las fichas de los visitantes deben llegar al navegador.
  const publicNights = nights.map(({ id, number, title, art, item, listPrice, minimum, maxRobberies, scene, preview, hints, lock, maxMessageLength }) => ({
    id,
    number,
    title,
    art,
    item,
    listPrice,
    minimum,
    maxRobberies,
    scene,
    preview,
    hints,
    lock: lock && { name: lock.name, description: lock.description },
    maxMessageLength,
  }));
  return <NightShift gameId={nightshift.id} nights={publicNights} hintsAfter={HINTS_AFTER} />;
}
