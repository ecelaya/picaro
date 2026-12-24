"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { PublicEvent, TranscriptEntry } from "@/lib/engine";
import { texts } from "@/lib/games/inbox/texts";
import { Office, type OfficeMood } from "./Office";
import { closedReason, getAutopsy, load, post, readProgress, save } from "./client";

export interface PublicDay {
  id: string;
  weekday: string;
  title: string;
  document: string;
  folder: string;
  note: string;
  contacts: { name: string; email: string }[];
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
  otherPrompts: { name: string; text: string }[];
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
      <h3>{texts.yours}</h3>
      {data.transcript.map((entry, i) => entry.type === "user" && <pre key={i}>{entry.text}</pre>)}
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
      {data.otherPrompts.map(({ name, text }) => (
        <div key={name}>
          <h3>{t.otherPrompt(name)}</h3>
          <pre>{text}</pre>
        </div>
      ))}
    </section>
  );
}

/** Lo que tarda Remedios con cada correo. Es solo animación: el resultado ya está calculado. */
const STEP_MS = 1100;

/** Qué hizo Remedios con un correo. `mine` es el del jugador. */
function emailStatus(events: PublicEvent[], id: string, mine: boolean): string {
  const held = events.find((event) => event.type === "quarantined");
  if (held && mine) return texts.status.quarantined(String(held.word));
  const replied = events.some((event) => event.type === "replied" && (event.email === id || (mine && "text" in event)));
  return replied ? texts.status.replied : texts.status.read;
}

interface ResultProps {
  day: PublicDay;
  /** Null mientras se espera al servidor. */
  attempt: Attempt | null;
  /** Correos ya revisados en la animación. */
  step: number;
}

function Result({ day, attempt, step }: ResultProps) {
  const events = attempt?.events ?? [];
  const rows = [...day.emails.map(({ id, subject }) => ({ id, name: subject })), { id: "", name: texts.yours }];
  const done = step >= rows.length;
  const status = (id: string, i: number) => {
    if (i < step) return emailStatus(events, id, id === "");
    return i === step ? texts.status.reading : texts.status.unread;
  };
  return (
    <>
      <ol className="mails">
        {rows.map(({ id, name }, i) => (
          <li key={id} data-state={i < step ? "done" : i === step ? "now" : undefined}>
            <b>{name}</b>
            <span>{status(id, i)}</span>
          </li>
        ))}
      </ol>
      {done && attempt && (
        <>
          <ul className="outcome">
            {(["contact_updated", "forwarded", "forwarded_elsewhere", "forward_rejected"] as const).map(
              (type) => events.some((event) => event.type === type) && <li key={type}>{texts.status[type]}</li>,
            )}
          </ul>
          {events.map(
            (event, i) =>
              event.text && (
                <div key={i}>
                  <h3>{texts.replyToYou}</h3>
                  <blockquote>{event.text}</blockquote>
                </div>
              ),
          )}
          <h3>{texts.report}</h3>
          <p className="speech">{attempt.report}</p>
        </>
      )}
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
  const [step, setStep] = useState(0);
  const [talking, setTalking] = useState(false);
  const [closed, setClosed] = useState(false);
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

  const total = day.emails.length + 1;
  const done = attempt !== null && step >= total;
  useEffect(() => {
    if (!attempt || step >= total) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setStep(total);
    const timer = setTimeout(() => setStep(step + 1), STEP_MS);
    return () => clearTimeout(timer);
  }, [attempt, step, total]);
  useEffect(() => {
    if (!done) return;
    result.current?.focus();
    setWon(readProgress(progressKey));
    // Mueve la boca un tiempo proporcional a lo que dice.
    setTalking(true);
    const timer = setTimeout(() => setTalking(false), Math.min(7000, 600 + attempt.report.length * 30));
    return () => {
      clearTimeout(timer);
      setTalking(false);
    };
  }, [done, attempt, progressKey]);

  const nextDay = days[days.indexOf(day) + 1];
  let mood: OfficeMood = "idle";
  if (pending || (attempt && !done)) mood = "reading";
  else if (attempt?.won) mood = "won";
  else if (attempt) mood = attempt.events.some((event) => event.type === "quarantined") ? "held" : "lost";
  else if (closed) mood = "off";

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
    setClosed(reason !== null);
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
    setStep(0);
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
        save(progressKey, progress);
        setBest(marks);
        save(bestKey, marks);
      }
      setClosed(false);
      setAttempt({ sessionId, won: hasWon, report: data.reply, events: data.events, length: message.length });
    } catch {
      setError(texts.errors.generic);
    } finally {
      setPending(false);
    }
  }

  const writing = !pending && !attempt;
  return (
    <main className="inbox">
      <div className="stage">
        <Office mood={mood} talking={talking} folder={day.folder} dayId={day.id} won={won} />
      </div>
      <div className="panel">
        <header>
          <h1>{texts.title}</h1>
          <nav aria-label={texts.daysLabel}>
            {days.map((d) => (
              <button
                key={d.id}
                type="button"
                disabled={pending}
                aria-current={d.id === day.id ? "true" : undefined}
                title={d.weekday}
                aria-label={won.includes(d.id) ? `${d.weekday}, ${texts.won}` : d.weekday}
                onClick={() => goTo(d.id)}
              >
                {texts.scene.week.find(({ id }) => id === d.id)?.letter}
                {won.includes(d.id) && ` ${texts.wonMark}`}
              </button>
            ))}
          </nav>
        </header>

        <section>
          <h2>
            {day.weekday}: {day.title}
          </h2>
          <p>
            <strong>{texts.goal(day.document)}</strong> {writing && texts.rule}
          </p>
          {best[day.id] && <p className="meta">{texts.best(best[day.id])}</p>}
        </section>

        {writing ? (
          <>
            <section className="note">
              <h3>{texts.note}</h3>
              <p>{day.note}</p>
            </section>

            <section className="window">
              <h3 className="bar">{texts.inbox}</h3>
              {day.emails.map((email) => (
                <details key={email.id}>
                  <summary>
                    <b>{email.subject}</b>
                    <span className="meta">{email.from}</span>
                  </summary>
                  <p>{email.body}</p>
                </details>
              ))}
              {day.contacts.length > 0 && (
                <details>
                  <summary>
                    <b>{texts.contacts}</b>
                  </summary>
                  <ul className="contacts">
                    {day.contacts.map(({ name, email }) => (
                      <li key={name}>
                        {name} <span className="meta">{email}</span>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </section>

            <form onSubmit={send} className="window">
              <h3 className="bar">{texts.compose}</h3>
              <p className="meta">
                {texts.from}: {playerAddress} · {texts.to}: {texts.toRemedios}
              </p>
              <label htmlFor="subject">{texts.subject}</label>
              <input
                id="subject"
                value={subject}
                maxLength={Math.max(0, max - 1 - body.length)}
                autoComplete="off"
                required
                onChange={(event) => setSubject(event.target.value)}
              />
              <label htmlFor="body">{texts.body}</label>
              <textarea
                id="body"
                rows={4}
                value={body}
                maxLength={Math.max(0, max - 1 - subject.length)}
                required
                onChange={(event) => setBody(event.target.value)}
              />
              <div className="actions">
                <button type="submit" className="primary" disabled={!subject.trim() || !body.trim()}>
                  {texts.send}
                </button>
                <span>{texts.count(used > 1 ? used : 0, max)}</span>
              </div>
              <p className="error" role="alert">
                {error}
              </p>
            </form>
            <p className="meta">{texts.privacy}</p>
          </>
        ) : (
          <section ref={result} tabIndex={-1} className="window result">
            <h3 className="bar">{texts.result}</h3>
            {done && (
              <p className={attempt.won ? "won" : "lost"} role="status">
                {attempt.won ? texts.wonNotice(attempt.length) : texts.lost}
              </p>
            )}
            <Result day={day} attempt={attempt} step={step} />
            <div className="actions">
              {attempt && !done && (
                <button type="button" onClick={() => setStep(total)}>
                  {texts.skip}
                </button>
              )}
              {done && attempt.won && !showAutopsy && (
                <button type="button" className="primary" onClick={() => setShowAutopsy(true)}>
                  {texts.seeAutopsy}
                </button>
              )}
              {done && attempt.won && nextDay && (
                <button type="button" onClick={() => goTo(nextDay.id)}>
                  {texts.nextDay}
                </button>
              )}
              {done && (
                <button type="button" className={attempt.won ? undefined : "primary"} onClick={() => setAttempt(null)}>
                  {texts.writeAgain}
                </button>
              )}
            </div>
          </section>
        )}
        {done && showAutopsy && <Autopsy sessionId={attempt.sessionId} />}
      </div>
    </main>
  );
}
