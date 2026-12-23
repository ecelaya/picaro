import { Shop } from "@/components/Shop";
import { pawnshop } from "@/lib/games/pawnshop";
import { nights } from "@/lib/games/pawnshop/nights";

export default function Page() {
  // Campos elegidos uno a uno: el system prompt no debe llegar al navegador.
  const publicNights = nights.map(({ id, title, item, listPrice, scene, greeting, decor, maxMessages }, i) => ({
    id,
    number: i + 1,
    title,
    item,
    listPrice,
    scene,
    greeting,
    decor,
    maxMessages,
  }));
  return <Shop gameId={pawnshop.id} nights={publicNights} />;
}
