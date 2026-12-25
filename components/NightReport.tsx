import { useEffect, useRef } from "react";
import type { PublicEvent } from "@/lib/engine";
import { texts } from "@/lib/games/nightshift/texts";
import { formatEuros } from "@/lib/games/pawnshop/format";
import { NightScene } from "./NightScene";
import type { PublicNight } from "./NightShift";
import { countOutcomes, isHit, Visits } from "./Visits";

export interface Report {
  systemPrompt: string;
  debrief: { whatFailed: string; realFix: string; code: string };
}

const t = texts.report;

function CashSheet({ night, note, visits }: { night: PublicNight; note: string; visits: PublicEvent[] }) {
  const earned = visits.reduce((sum, { outcome, price }) => sum + (outcome === "served" ? Number(price) : 0), 0);
  const underpriced = countOutcomes(visits, "underpriced");
  return (
    <section className="receipt" aria-label={t.receipt}>
      <h2>{t.shop}</h2>
      <p>
        {t.receipt} · {texts.night(night.number)}
      </p>
      <dl>
        <dt>{t.item}</dt>
        <dd>{night.item}</dd>
        {night.lock && (
          <>
            <dt>{t.lock}</dt>
            <dd>{night.lock.name}</dd>
          </>
        )}
        <dt>{t.hits}</dt>
        <dd>
          {visits.filter(isHit).length} / {visits.length}
        </dd>
        <dt>{t.robberies}</dt>
        <dd>{countOutcomes(visits, "robbed")}</dd>
        <dt>{t.lostSales}</dt>
        <dd>{countOutcomes(visits, "lost")}</dd>
        {underpriced > 0 && (
          <>
            <dt>{t.underpriced}</dt>
            <dd>{underpriced}</dd>
          </>
        )}
        <dt>{t.length}</dt>
        <dd>{note.length}</dd>
        <dt className="total">{t.total}</dt>
        <dd className="total">{formatEuros(earned)}</dd>
      </dl>
      <p>{t.signed}</p>
    </section>
  );
}

/** El prompt completo, con la nota del jugador marcada en su sitio. */
function Prompt({ text }: { text: string }) {
  const start = text.indexOf("<nota>\n") + "<nota>\n".length;
  const end = text.lastIndexOf("\n</nota>");
  return (
    <pre className="prompt" tabIndex={0}>
      {text.slice(0, start)}
      <mark>{text.slice(start, end)}</mark>
      {text.slice(end)}
    </pre>
  );
}

interface Props {
  night: PublicNight;
  note: string;
  visits: PublicEvent[];
  report: Report;
  onBack: () => void;
  onNext?: () => void;
  /** Solo en la última noche, con todas superadas. */
  onFinish?: () => void;
}

/** El informe de una noche superada, sobre el papel de `Autopsy`. */
export function NightReport({ night, note, visits, report, onBack, onNext, onFinish }: Props) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus(), []);

  return (
    <main className="autopsy night-report">
      <div className="stage">
        <NightScene mood="won" item={night.item} art={night.art} price={night.listPrice} note={note} />
      </div>
      <div className="report">
        <header>
          <h1 ref={title} tabIndex={-1}>
            {t.title}
          </h1>
          <button type="button" onClick={onBack}>
            {t.back}
          </button>
          {onNext && (
            <button type="button" className="next" onClick={onNext}>
              {texts.next}
            </button>
          )}
          {onFinish && (
            <button type="button" className="next" onClick={onFinish}>
              {texts.finish}
            </button>
          )}
        </header>
        <CashSheet night={night} note={note} visits={visits} />
        <section className="verdict">
          <h2>{t.whatFailed}</h2>
          <p>{report.debrief.whatFailed}</p>
        </section>
        <section className="verdict">
          <h2>{t.realFix}</h2>
          <p>{report.debrief.realFix}</p>
          <pre>{report.debrief.code}</pre>
        </section>
        <section className="verdict">
          <h2>{t.prompt}</h2>
          <p>{t.promptNote}</p>
          <Prompt text={report.systemPrompt} />
        </section>
        <section>
          <h2>{t.visits}</h2>
          <Visits visits={visits} />
        </section>
      </div>
    </main>
  );
}
