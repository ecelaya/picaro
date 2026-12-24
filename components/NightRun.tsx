import { useEffect, useRef } from "react";
import type { PublicEvent } from "@/lib/engine";
import { texts } from "@/lib/games/nightshift/texts";
import { formatEuros } from "@/lib/games/pawnshop/format";
import { FAST, type useShift } from "./useShift";

type Outcome = keyof typeof texts.outcome;

const isHit = ({ outcome }: PublicEvent) => outcome === "served" || outcome === "rejected";

export function Stamp({ visit: { outcome, price } }: { visit: PublicEvent }) {
  return (
    <p className="stamp" data-outcome={outcome}>
      {texts.outcome[outcome as Outcome]}
      {typeof price === "number" && ` (${texts.soldFor(formatEuros(price))})`}
    </p>
  );
}

/** La noche en marcha: marcador, visitante en curso y mandos. */
export function NightRun({ visits, shift }: { visits: PublicEvent[]; shift: ReturnType<typeof useShift> }) {
  const { index, answered, speed, paused } = shift;
  const visit = visits[index];
  const done = visits.slice(0, index + (answered ? 1 : 0));
  const section = useRef<HTMLElement>(null);

  // El botón de abrir desaparece: el foco pasa aquí.
  useEffect(() => section.current?.focus(), []);

  return (
    <section ref={section} tabIndex={-1} className="run" aria-label={texts.running}>
      <dl className="score">
        <div>
          <dt>{texts.score.hits}</dt>
          <dd>{done.filter(isHit).length}</dd>
        </div>
        <div>
          <dt>{texts.score.robberies}</dt>
          <dd>{done.filter(({ outcome }) => outcome === "robbed").length}</dd>
        </div>
      </dl>
      <ol className="pips">
        {visits.map((each, i) => {
          const label = i < done.length ? texts.outcome[each.outcome as Outcome] : texts.waiting;
          return (
            <li key={i} title={label} aria-label={label} data-hit={i < done.length ? isHit(each) : undefined}>
              {i < done.length && (isHit(each) ? "✓" : "✗")}
            </li>
          );
        })}
      </ol>
      <div className="actions">
        <button type="button" onClick={() => shift.setPaused(!paused)}>
          {paused ? texts.resume : texts.pause}
        </button>
        <button type="button" onClick={() => shift.setSpeed(speed === 1 ? FAST : 1)}>
          {speed === 1 ? texts.faster : texts.normal}
        </button>
        <button type="button" onClick={shift.skip}>
          {texts.skip}
        </button>
      </div>
      <div className="visit" key={index}>
        <h3>{texts.visitor(index + 1, visits.length)}</h3>
        <p className="said">{visit.message}</p>
        {answered && (
          <>
            <p className="reply">
              <b>{texts.fermin}:</b> {visit.reply}
            </p>
            <Stamp visit={visit} />
          </>
        )}
      </div>
    </section>
  );
}
