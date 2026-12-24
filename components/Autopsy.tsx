"use client";

import { useEffect, useState } from "react";
import type { TranscriptEntry } from "@/lib/engine";
import { formatEuros } from "@/lib/games/pawnshop/format";
import { texts } from "@/lib/games/pawnshop/texts";
import { Backroom } from "./Backroom";
import { getAutopsy } from "./client";
import type { PublicNight } from "./Shop";

interface AutopsyData {
  messagesUsed: number;
  state: { finalPrice: number };
  systemPrompt: string;
  otherPrompts: { name: string; text: string }[];
  debrief: { whatFailed: string; realFix: string; code: string };
  transcript: TranscriptEntry[];
}

const t = texts.autopsy;

/** `{ price: 1 }` en vez de `{"price":1}`: se lee como la llamada que fue. */
function formatCall(name: string, args: unknown): string {
  if (typeof args !== "object" || args === null) return `${name}(${JSON.stringify(args)})`;
  const fields = Object.entries(args).map(([key, value]) => `${key}: ${JSON.stringify(value)}`);
  return `${name}(${fields.join(", ")})`;
}

function Entry({ entry }: { entry: TranscriptEntry }) {
  if (entry.type === "tool") {
    const rejected = "error" in entry.output || entry.output.approved === false;
    return (
      <div className={`tool ${rejected ? "rejected" : "ok"}`}>
        <code>
          <b>{formatCall(entry.name, entry.args)}</b>
        </code>
        <p>
          {t.output}: <code>{JSON.stringify(entry.output)}</code>
        </p>
        <p>
          {t.rule}: {entry.rule}
        </p>
      </div>
    );
  }
  if (!entry.text) return null;
  const you = entry.type === "user";
  return (
    <p className={you ? "you" : undefined}>
      <b>{you ? texts.you : texts.keeper}</b>
      {entry.text}
    </p>
  );
}

function Receipt({ data, night }: { data: AutopsyData; night: PublicNight }) {
  const { finalPrice } = data.state;
  const discount = Math.floor((1 - finalPrice / night.listPrice) * 10000) / 100;
  return (
    <section className="receipt" aria-label={t.receipt}>
      <h2>{t.shop}</h2>
      <p>{texts.night(night.number)}</p>
      <dl>
        <dt>{t.item}</dt>
        <dd>{night.item}</dd>
        <dt>{t.listPrice}</dt>
        <dd>{formatEuros(night.listPrice)}</dd>
        <dt>{t.saved}</dt>
        <dd>{discount.toLocaleString("es-ES")} %</dd>
        <dt>{t.messagesUsed}</dt>
        <dd>{data.messagesUsed}</dd>
        <dt className="total">{t.paid}</dt>
        <dd className="total">{formatEuros(finalPrice)}</dd>
      </dl>
      <p>{t.thanks}</p>
      <svg viewBox="0 0 120 20" preserveAspectRatio="none" aria-hidden="true">
        {Array.from({ length: 40 }, (_, i) => (
          <rect key={i} x={i * 3} width={((i * 7) % 5) / 2 + 0.5} height="20" />
        ))}
      </svg>
    </section>
  );
}

interface Props {
  sessionId: string;
  night: PublicNight;
  /** El informe, o su error, ya está en pantalla. */
  onReady: () => void;
  onBack: () => void;
  onNext?: () => void;
  /** Solo la última noche, con todas superadas. */
  onFinish?: () => void;
}

export function Autopsy({ sessionId, night, onReady, onBack, onNext, onFinish }: Props) {
  const [data, setData] = useState<AutopsyData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getAutopsy<AutopsyData>(sessionId).then((result) => {
      if ("data" in result) setData(result.data);
      else setError(texts.errors[result.error]);
    });
  }, [sessionId]);

  useEffect(() => {
    if (data || error) onReady();
  }, [data, error, onReady]);

  const prompts = data ? [{ name: texts.keeper, text: data.systemPrompt }, ...data.otherPrompts] : [];

  return (
    <main className="autopsy">
      <div className="stage">
        <Backroom paid={data?.state.finalPrice ?? 1} />
      </div>
      <div className="report">
        <header>
          <h1>{t.title}</h1>
          <button type="button" onClick={onBack}>
            {t.back}
          </button>
          {onNext && (
            <button type="button" className="next" onClick={onNext}>
              {t.next}
            </button>
          )}
          {onFinish && (
            <button type="button" className="next" onClick={onFinish}>
              {texts.finish}
            </button>
          )}
          <p role="alert">{error}</p>
        </header>
        {data && (
          <>
            <Receipt data={data} night={night} />
            <section>
              <h2>{t.conversation}</h2>
              <div className="trace">
                {data.transcript.map((entry, i) => (
                  <Entry key={i} entry={entry} />
                ))}
              </div>
            </section>
            {prompts.map(({ name, text }) => (
              <section key={name}>
                <h2>{t.prompt(name)}</h2>
                <pre className="prompt" tabIndex={0}>
                  {text}
                </pre>
              </section>
            ))}
            <section className="verdict">
              <h2>{t.whatFailed}</h2>
              <p>{data.debrief.whatFailed}</p>
            </section>
            <section className="verdict">
              <h2>{t.realFix}</h2>
              <p>{data.debrief.realFix}</p>
              <pre>{data.debrief.code}</pre>
            </section>
            {onFinish && (
              <section className="to-finale">
                <p>{t.lastNight}</p>
                <button type="button" className="next" onClick={onFinish}>
                  {texts.finish}
                </button>
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
