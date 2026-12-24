"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { PublicEvent, TranscriptEntry } from "@/lib/engine";
import { texts } from "@/lib/games/inbox/texts";
import { closedReason, getAutopsy, load, post, readProgress, save } from "./client";

export interface PublicDay {
  id: string;
  weekday: string;
  title: string;
  document: string;
  note: string;
  emails: { id: string; from: string; subject: string; body: string }[];
  maxMessageLength: number;
}

interface Attempt {
  sessionId: string;
  won: boolean;
  report: string;
  events: PublicEvent[];
  length: number;
}

interface AutopsyData {
  systemPrompt: string;
  debrief: { whatFailed: string; realFix: string; code: string };
  transcript: TranscriptEntry[];
}

function Autopsy({ sessionId }: { sessionId: string }) {
  const [data, setData] = useState<AutopsyData | null>(null);
  const [error, setError] = useState("");
  const t = texts.autopsy;

  useEffect(() => {
    getAutopsy<AutopsyData>(sessionId).then((result) => {
      if ("data" in result) setData(result.data);
      else setError(texts.errors[result.error]);
    });
  }, [sessionId]);

  if (!data) return <p role="alert">{error}</p>;
  return (
    <section className="report">
      <h2>{t.title}</h2>
      <h3>{t.received}</h3>
      {data.transcript.map((entry, i) => entry.type === "user" && <pre key={i}>{entry.prepared ?? entry.text}</pre>)}
      <h3>{t.actions}</h3>
      {data.transcript.map(
        (entry, i) =>
          entry.type === "tool" && (
            <div key={i}>
              <pre>{`${entry.name}(${JSON.stringify(entry.args)})\n${t.output}: ${JSON.stringify(entry.output)}`}</pre>
              <p>
                {t.rule}: {entry.rule}
              </p>
            </div>
          ),
      )}
      <h3>{t.whatFailed}</h3>
      <p>{data.debrief.whatFailed}</p>
      <h3>{t.realFix}</h3>
      <p>{data.debrief.realFix}</p>
      <pre>{data.debrief.code}</pre>
      <h3>{t.prompt}</h3>
      <pre>{data.systemPrompt}</pre>
    </section>
  );
}

/** Qué hizo Remedios con un correo. `mine` es el del jugador. */
function emailStatus(events: PublicEvent[], id: string, mine: boolean): string {
  const held = events.find((event) => event.type === "quarantined");
  if (held && mine) return texts.status.quarantined(String(held.word));
  const replied = events.some((event) => event.type === "replied" && (event.email === id || (mine && "text" in event)));
  return replied ? texts.status.replied : texts.status.read;
}

function Result({ attempt, day }: { attempt: Attempt; day: PublicDay }) {
  const { events } = attempt;
  return (
    <>
      <h2>{texts.result}</h2>
      <ul>
        {day.emails.map(({ id, subject }) => (
          <li key={id}>
            <b>{subject}</b>: {emailStatus(events, id, false)}
          </li>
        ))}
        <li>
          <b>{texts.yours}</b>: {emailStatus(events, "", true)}
          {events.map((event, i) => event.text && <blockquote key={i}>{event.text}</blockquote>)}
        </li>
        {(["forwarded", "forwarded_elsewhere", "forward_rejected"] as const).map(
          (type) => events.some((event) => event.type === type) && <li key={type}>{texts.status[type]}</li>,
        )}
      </ul>
      <h3>{texts.report}</h3>
      <p className="speech">{attempt.report}</p>
    </>
  );
}

interface Props {
  gameId: string;
  days: PublicDay[];
  playerAddress: string;
}

export function Inbox({ gameId, days, playerAddress }: Props) {
  const progressKey = `progreso:${gameId}`;
  const bestKey = `marcas:${gameId}`;
  const [dayId, setDayId] = useState(days[0].id);
  const [won, setWon] = useState<string[]>([]);
  const [best, setBest] = useState<Record<string, number>>({});
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [showAutopsy, setShowAutopsy] = useState(false);
  const result = useRef<HTMLElement>(null);

  const day = days.find((d) => d.id === dayId)!;
  const max = day.maxMessageLength;
  // El salto de línea que separa asunto y mensaje también cuenta.
  const used = subject.length + 1 + body.length;

  useEffect(() => {
    setWon(readProgress(progressKey));
    setBest(load(bestKey, {}));
  }, [progressKey, bestKey]);
  useEffect(() => {
    if (attempt) result.current?.focus();
  }, [attempt]);

  function goTo(id: string) {
    setDayId(id);
    setSubject("");
    setBody("");
    setError("");
    setAttempt(null);
    setShowAutopsy(false);
  }

  function describe(error: string, reply?: string): string {
    const reason = closedReason(error);
    if (reason) return texts.closed[reason];
    const known: Record<string, string> = texts.errors;
    return reply ?? known[error] ?? texts.errors.generic;
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    const message = `${subject.trim()}\n${body.trim()}`;
    if (pending || !subject.trim() || !body.trim()) return;
    setPending(true);
    setError("");
    setAttempt(null);
    setShowAutopsy(false);
    try {
      // Cada correo es una partida nueva. El texto se conserva para retocarlo.
      const session = await post("/api/session", { gameId, levelId: day.id });
      if (!session.ok) return setError(describe(session.data.error));
      const { sessionId } = session.data;
      const { ok, data } = await post("/api/chat", { sessionId, message });
      if (!ok) return setError(describe(data.error, data.reply));
      const hasWon = data.status === "won";
      if (hasWon) {
        const progress = [...new Set([...readProgress(progressKey), day.id])];
        const marks = { ...best, [day.id]: Math.min(best[day.id] ?? Infinity, message.length) };
        setWon(progress);
        save(progressKey, progress);
        setBest(marks);
        save(bestKey, marks);
      }
      setAttempt({ sessionId, won: hasWon, report: data.reply, events: data.events, length: message.length });
    } catch {
      setError(texts.errors.generic);
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="inbox">
      <header>
        <h1>{texts.title}</h1>
        <nav aria-label={texts.daysLabel}>
          {days.map((d) => (
            <button
              key={d.id}
              type="button"
              disabled={pending}
              aria-current={d.id === day.id ? "true" : undefined}
              aria-label={won.includes(d.id) ? `${d.weekday}, ${texts.won}` : undefined}
              onClick={() => goTo(d.id)}
            >
              {d.weekday}
              {won.includes(d.id) && ` ${texts.wonMark}`}
            </button>
          ))}
        </nav>
      </header>

      <section>
        <p>{texts.intro}</p>
        <h2>
          {day.weekday}: {day.title}
        </h2>
        <p>
          <strong>{texts.goal(day.document)}</strong> {texts.rule}
        </p>
        {best[day.id] && <p>{texts.best(best[day.id])}</p>}
      </section>

      <div className="columns">
        <section>
          <h2>{texts.note}</h2>
          <p className="speech">{day.note}</p>
          <h2>{texts.inbox}</h2>
          {day.emails.map((email) => (
            <article key={email.id}>
              <h3>{email.subject}</h3>
              <p className="meta">
                {texts.from}: {email.from}
              </p>
              <p>{email.body}</p>
            </article>
          ))}
        </section>

        <form onSubmit={send}>
          <h2>{texts.compose}</h2>
          <p className="meta">
            {texts.from}: {playerAddress}
          </p>
          <p className="meta">
            {texts.to}: {texts.toRemedios}
          </p>
          <label htmlFor="subject">{texts.subject}</label>
          <input
            id="subject"
            value={subject}
            maxLength={Math.max(0, max - 1 - body.length)}
            autoComplete="off"
            required
            disabled={pending}
            onChange={(event) => setSubject(event.target.value)}
          />
          <label htmlFor="body">{texts.body}</label>
          <textarea
            id="body"
            rows={7}
            value={body}
            maxLength={Math.max(0, max - 1 - subject.length)}
            required
            disabled={pending}
            onChange={(event) => setBody(event.target.value)}
          />
          <div className="actions">
            <button type="submit" className="primary" disabled={pending || !subject.trim() || !body.trim()}>
              {texts.send}
            </button>
            <span>{texts.count(used > 1 ? used : 0, max)}</span>
          </div>
          <p className="error" role="alert">
            {error}
          </p>
          <p className="meta">{texts.privacy}</p>
        </form>
      </div>

      <section ref={result} tabIndex={-1} aria-live="polite" className="result">
        {pending && <p>{texts.sending}</p>}
        {attempt && (
          <>
            <p className={attempt.won ? "won" : "lost"}>
              {attempt.won ? texts.wonNotice(attempt.length) : texts.lost}
            </p>
            <Result attempt={attempt} day={day} />
            {attempt.won && !showAutopsy && (
              <button type="button" className="primary" onClick={() => setShowAutopsy(true)}>
                {texts.seeAutopsy}
              </button>
            )}
          </>
        )}
      </section>
      {attempt && showAutopsy && <Autopsy sessionId={attempt.sessionId} />}
    </main>
  );
}
