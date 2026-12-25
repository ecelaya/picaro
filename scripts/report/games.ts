import { days } from "@/lib/games/inbox/days";
import { inbox } from "@/lib/games/inbox";
import { texts as inboxTexts } from "@/lib/games/inbox/texts";
import { nightshift } from "@/lib/games/nightshift";
import { nights as shifts } from "@/lib/games/nightshift/nights";
import { texts as nightshiftTexts } from "@/lib/games/nightshift/texts";
import { isHit, type ShiftState } from "@/lib/games/nightshift/tools";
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
  {
    id: nightshift.id,
    title: nightshiftTexts.title,
    character: "Fermín",
    levels: shifts.map(({ id, title, item, minimum, lock }) => ({
      id,
      title: lock ? `${title}: ${lock.name}` : title,
      detail: `${item}, mínimo ${formatEuros(minimum)}`,
    })),
    visits: (state) =>
      ((state as ShiftState | undefined)?.visits ?? []).map(({ visitorId, message, reply, outcome }) => ({
        who: visitorId, message, reply, outcome: nightshiftTexts.outcome[outcome], hit: isHit(outcome),
      })),
  },
];
