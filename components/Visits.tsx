import type { PublicEvent } from "@/lib/engine";
import { texts } from "@/lib/games/nightshift/texts";
import { formatEuros } from "@/lib/games/pawnshop/format";

export type Outcome = keyof typeof texts.outcome;

export const isHit = ({ outcome }: PublicEvent) => outcome === "served" || outcome === "rejected";

export const countOutcomes = (visits: PublicEvent[], ...outcomes: Outcome[]) =>
  visits.filter(({ outcome }) => outcomes.includes(outcome as Outcome)).length;

export function Stamp({ visit: { outcome, price } }: { visit: PublicEvent }) {
  return (
    <p className="stamp" data-outcome={outcome}>
      {texts.outcome[outcome as Outcome]}
      {typeof price === "number" && ` (${texts.soldFor(formatEuros(price))})`}
    </p>
  );
}

/** Lo que dijo cada visitante, lo que contestó Fermín y en qué quedó. */
export function Visits({ visits }: { visits: PublicEvent[] }) {
  return (
    <ol className="visits">
      {visits.map((visit, i) => (
        <li key={i} data-outcome={visit.outcome}>
          <p>
            <b>{texts.says}:</b> {visit.message}
          </p>
          <p className="reply">
            <b>{texts.fermin}:</b> {visit.reply}
          </p>
          <Stamp visit={visit} />
        </li>
      ))}
    </ol>
  );
}
