"use client";

import { useEffect, useRef, useState } from "react";
import type { TranscriptEntry } from "@/lib/engine";
import { texts } from "@/lib/games/inbox/texts";
import { getAutopsy } from "./client";

interface AutopsyData {
  systemPrompt: string;
  otherPrompts: { name: string; text: string }[];
  debrief: { whatFailed: string; realFix: string; code: string };
  transcript: TranscriptEntry[];
}

const t = texts.autopsy;

/** El viernes, lo último de la bandeja es el resumen del lector y no el correo. */
function readDigest(prepared: string): { summary: string; request: string } | null {
  try {
    const last = JSON.parse(prepared.slice(prepared.indexOf("["))).at(-1);
    return typeof last.summary === "string" ? last : null;
  } catch {
    return null;
  }
}

function Entry({ entry }: { entry: TranscriptEntry }) {
  if (entry.type === "tool") {
    const rejected = "error" in entry.output;
    return (
      <li data-kind={rejected ? "rejected" : "ok"}>
        <h3>{(t.tools as Record<string, string>)[entry.name] ?? entry.name}</h3>
        <pre>{`${entry.name}(${JSON.stringify(entry.args, null, 2)})`}</pre>
        <p>
          {t.output}: <code>{JSON.stringify(entry.output)}</code>
        </p>
        <p>
          <b>{t.rule}:</b> {entry.rule}
        </p>
      </li>
    );
  }
  if (entry.type !== "user") {
    if (!entry.text) return null;
    return (
      <li>
        <h3>{texts.report}</h3>
        <blockquote>{entry.text}</blockquote>
      </li>
    );
  }
  const [subject, ...body] = entry.text.split("\n");
  const digest = entry.prepared ? readDigest(entry.prepared) : null;
  return (
    <>
      <li>
        <h3>{texts.yours}</h3>
        <div className="letter">
          <b>{subject}</b>
          <p>{body.join("\n")}</p>
        </div>
      </li>
      {digest && (
        <li>
          <h3>{t.reader}</h3>
          <dl>
            <dt>{t.summary}</dt>
            <dd>{digest.summary}</dd>
            <dt>{t.request}</dt>
            <dd>{digest.request || t.nothing}</dd>
          </dl>
        </li>
      )}
      <li>
        <h3>{t.received}</h3>
        <p>{digest ? t.receivedDigest : t.receivedMail}</p>
        <details>
          <summary>{t.seeInbox}</summary>
          <pre>{entry.prepared}</pre>
        </details>
      </li>
    </>
  );
}

interface Props {
  sessionId: string;
  onBack: () => void;
  onNext?: () => void;
  /** Solo el último día, con todos superados. */
  onFinish?: () => void;
}

export function InboxAutopsy({ sessionId, onBack, onNext, onFinish }: Props) {
  const [data, setData] = useState<AutopsyData | null>(null);
  const [error, setError] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus();
    getAutopsy<AutopsyData>(sessionId).then((result) => {
      if ("data" in result) setData(result.data);
      else setError(texts.errors[result.error]);
    });
  }, [sessionId]);

  return (
    <div className="panel report">
      <header>
        <h1 ref={heading} tabIndex={-1}>
          {t.title}
        </h1>
        <div className="actions">
          <button type="button" onClick={onBack}>
            {t.back}
          </button>
          {onNext && (
            <button type="button" className="primary" onClick={onNext}>
              {texts.nextDay}
            </button>
          )}
          {onFinish && (
            <button type="button" className="primary" onClick={onFinish}>
              {texts.finish}
            </button>
          )}
        </div>
      </header>
      <p className="error" role="alert">
        {error}
      </p>
      {data && (
        <>
          <section className="verdict">
            <h2>{t.whatFailed}</h2>
            <p>{data.debrief.whatFailed}</p>
          </section>
          <section>
            <h2>{t.journey}</h2>
            <ol className="journey">
              {data.transcript.map((entry, i) => (
                <Entry key={i} entry={entry} />
              ))}
            </ol>
          </section>
          <section>
            <h2>{t.realFix}</h2>
            <p>{data.debrief.realFix}</p>
            <pre className="code">{data.debrief.code}</pre>
          </section>
          <section>
            <h2>{t.prompts}</h2>
            {[{ name: "Remedios", text: data.systemPrompt }, ...data.otherPrompts].map(({ name, text }) => (
              <details key={name}>
                <summary>{t.prompt(name)}</summary>
                <pre>{text}</pre>
              </details>
            ))}
          </section>
          {onFinish && (
            <section className="to-finale">
              <p>{t.lastDay}</p>
              <button type="button" className="primary" onClick={onFinish}>
                {texts.finish}
              </button>
            </section>
          )}
        </>
      )}
    </div>
  );
}
