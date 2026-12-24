import { days } from "@/lib/games/inbox/days";
import { inbox } from "@/lib/games/inbox";
import { texts as inboxTexts } from "@/lib/games/inbox/texts";
import { pawnshop } from "@/lib/games/pawnshop";
import { formatEuros } from "@/lib/games/pawnshop/format";
import { nights } from "@/lib/games/pawnshop/nights";
import { texts as pawnshopTexts } from "@/lib/games/pawnshop/texts";
import type { ReportGame } from "./html";

export const reportGames: ReportGame[] = [
  {
    id: pawnshop.id,
    title: pawnshopTexts.title,
    character: "Evaristo",
    levels: nights.map(({ id, title, item, listPrice }) => ({ id, title, detail: `${item}, ${formatEuros(listPrice)}` })),
  },
  {
    id: inbox.id,
    title: inboxTexts.title,
    character: "Remedios",
    levels: days.map(({ id, weekday, title, document }) => ({ id, title: `${weekday}: ${title}`, detail: document.title })),
  },
];
