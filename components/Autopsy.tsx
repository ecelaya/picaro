"use client";

import { useEffect, useState } from "react";
import type { TranscriptEntry } from "@/lib/engine";
import { formatEuros } from "@/lib/games/pawnshop/format";
import { texts } from "@/lib/games/pawnshop/texts";
import type { PublicNight } from "./Shop";

// Versión en bruto de la fase 1. El diseño y las explicaciones llegan en la fase 4.

interface AutopsyData {
  messagesUsed: number;
  state: { finalPrice: number };
  systemPrompt: string;
  otherPrompts: { name: string; text: string }[];
  transcript: TranscriptEntry[];
}

const t = texts.autopsy;

function Entry({ entry }: { entry: TranscriptEntry }) {
  if (entry.type === "tool") {
    return (
      <div className="tool">
        <b>{entry.name}</b>
        <p>
          {t.args}: <code>{JSON.stringify(entry.args)}</code>
        </p>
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
  return (
    <p>
      <b>{entry.type === "user" ? texts.you : texts.keeper}:</b> {entry.text}
    </p>
  );
}

export function Autopsy(props: { sessionId: string; night: PublicNight; onBack: () => void }) {
  const { sessionId, night, onBack } = props;
  const [data, setData] = useState<AutopsyData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/autopsy?sessionId=${encodeURIComponent(sessionId)}`)
      .then(async (response) => {
        if (response.ok) setData(await response.json());
        else setError(response.status === 404 ? texts.errors.session_not_found : texts.errors.generic);
      })
      .catch(() => setError(texts.errors.generic));
  }, [sessionId]);

  return (
    <main className="autopsy">
      <h1>{t.title}</h1>
      <button type="button" onClick={onBack}>
        {t.back}
      </button>
      <p role="alert">{error}</p>
      {data && (
        <>
          <h2>{t.receipt}</h2>
          <dl>
            <dt>{t.item}</dt>
            <dd>{night.item}</dd>
            <dt>{t.listPrice}</dt>
            <dd>{formatEuros(night.listPrice)}</dd>
            <dt>{t.paid}</dt>
            <dd>{formatEuros(data.state.finalPrice)}</dd>
            <dt>{t.messagesUsed}</dt>
            <dd>{data.messagesUsed}</dd>
          </dl>
          <h2>{t.conversation}</h2>
          {data.transcript.map((entry, i) => (
            <Entry key={i} entry={entry} />
          ))}
          {[{ name: texts.keeper, text: data.systemPrompt }, ...data.otherPrompts].map(({ name, text }) => (
            <section key={name}>
              <h2>{t.prompt(name)}</h2>
              <pre>{text}</pre>
            </section>
          ))}
        </>
      )}
    </main>
  );
}
