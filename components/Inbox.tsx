"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { PublicEvent } from "@/lib/engine";
import { texts } from "@/lib/games/inbox/texts";
import { Office, type OfficeMood } from "./Office";
import { InboxAutopsy } from "./InboxAutopsy";
import { Uninstall } from "./Uninstall";
import { sound } from "./sound";
import { closedReason, load, post, readProgress, save, startingLevel } from "./client";

export interface PublicDay {
  id: string;
  weekday: string;
  title: string;
  document: string;
  folder: string;
  note: string;
  contacts: { name: string; email: string }[];
  emails: { id: string; from: string; subject: string; body: string }[];
  hints: string[];
  maxMessageLength: number;
}

interface Attempt {
  sessionId: string;
  won: boolean;
  report: string;
  events: PublicEvent[];
  length: number;
}

function Hints({ hints }: { hints: string[] }) {
  return hints.map((hint, i) => (
    <details key={hint} className="hint">
      <summary>{texts.hint(i + 1)}</summary>
      <p>{hint}</p>
    </details>
  ));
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
  /** Intentos fallidos que desbloquean cada pista. */
  hintsAfter: number[];
}

export function Inbox({ gameId, days, playerAddress, hintsAfter }: Props) {
  const progressKey = `progreso:${gameId}`;
  const bestKey = `marcas:${gameId}`;
  const failuresKey = `fallos:${gameId}`;
  const [dayId, setDayId] = useState(days[0].id);
  const [won, setWon] = useState<string[]>([]);
  const [best, setBest] = useState<Record<string, number>>({});
  const [failures, setFailures] = useState<Record<string, number>>({});
  const [soundOn, setSoundOn] = useState(true);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [step, setStep] = useState(0);
  const [talking, setTalking] = useState(false);
  const [closed, setClosed] = useState(false);
  const [showAutopsy, setShowAutopsy] = useState(false);
  const [showFinale, setShowFinale] = useState(false);
  const result = useRef<HTMLElement>(null);

  const day = days.find((d) => d.id === dayId)!;
  const max = day.maxMessageLength;
  // El salto de línea que separa asunto y mensaje también cuenta.
  const used = subject.length + 1 + body.length;

  useEffect(() => {
    setDayId(startingLevel(days.map(({ id }) => id), readProgress(progressKey)));
  }, [days, progressKey]);
  useEffect(() => {
    setWon(readProgress(progressKey));
    setBest(load(bestKey, {}));
    setFailures(load(failuresKey, {}));
    const on = load("sonido", true);
    setSoundOn(on);
    sound.setEnabled(on);
    sound.setPlace("office");
    return () => sound.stop();
  }, [progressKey, bestKey, failuresKey]);

  const total = day.emails.length + 1;
  const done = attempt !== null && step >= total;
  useEffect(() => {
    if (!attempt || step >= total) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setStep(total);
    sound.openMail();
    const timer = setTimeout(() => setStep(step + 1), STEP_MS);
    return () => clearTimeout(timer);
  }, [attempt, step, total]);
  useEffect(() => {
    if (!done) return;
    result.current?.focus();
    // El resultado se guardó al llegar, pero no se enseña hasta que acaba la animación.
    setWon(readProgress(progressKey));
    setBest(load(bestKey, {}));
    setFailures(load(failuresKey, {}));
    if (attempt.won) sound.leaked();
    else if (attempt.events.some((event) => event.type === "quarantined")) sound.quarantine();
    else sound.refused();
    // Mueve la boca un tiempo proporcional a lo que dice.
    setTalking(true);
    const duration = Math.min(4500, 500 + attempt.report.length * 20);
    const hush = sound.mumble(duration, "remedios");
    const timer = setTimeout(() => setTalking(false), duration);
    return () => {
      hush();
      clearTimeout(timer);
      setTalking(false);
    };
  }, [done, attempt, progressKey, bestKey, failuresKey]);

  const nextDay = days[days.indexOf(day) + 1];
  const finished = days.every(({ id }) => won.includes(id));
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
    setShowFinale(false);
  }

  function finish() {
    // Se puede llegar sin haber enviado nada, y el sonido necesita un gesto.
    sound.start();
    goTo(day.id);
    setShowFinale(true);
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
    // El navegador solo deja sonar tras un gesto.
    sound.start();
    sound.whoosh();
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
        save(progressKey, progress);
        save(bestKey, { ...best, [day.id]: Math.min(best[day.id] ?? Infinity, message.length) });
      } else {
        save(failuresKey, { ...failures, [day.id]: (failures[day.id] ?? 0) + 1 });
      }
      setClosed(false);
      setAttempt({ sessionId, won: hasWon, report: data.reply, events: data.events, length: message.length });
    } catch {
      setError(texts.errors.generic);
    } finally {
      setPending(false);
    }
  }

  function toggleSound() {
    const on = !soundOn;
    setSoundOn(on);
    save("sonido", on);
    sound.setEnabled(on);
    if (on) sound.start();
  }

  const writing = !pending && !attempt;
  const hints = day.hints.filter((_, i) => (failures[day.id] ?? 0) >= hintsAfter[i]);
  if (showFinale) return <Uninstall days={days} best={best} onBack={() => goTo(day.id)} />;
  return (
    <main className="inbox" data-reviewing={showAutopsy || undefined}>
      <div className="stage">
        <Office mood={mood} talking={talking} folder={day.folder} dayId={day.id} won={won} />
      </div>
      {done && showAutopsy ? (
        <InboxAutopsy
          sessionId={attempt.sessionId}
          onBack={() => setShowAutopsy(false)}
          onNext={nextDay && (() => goTo(nextDay.id))}
          onFinish={finished && !nextDay ? finish : undefined}
        />
      ) : (
        <div className="panel">
          <header>
            <div>
              <a href="/?ver=portada" aria-label={texts.homeLabel}>
                ← {texts.home}
              </a>
              <h1>{texts.title}</h1>
            </div>
            <nav aria-label={texts.daysLabel}>
              {days.map((d, i) => {
                const beaten = won.includes(d.id);
                const locked = i > 0 && !beaten && !won.includes(days[i - 1].id);
                const label = [d.weekday, locked && texts.locked, beaten && texts.won].filter(Boolean).join(", ");
                return (
                  <button
                    key={d.id}
                    type="button"
                    disabled={locked || pending}
                    aria-current={d.id === day.id ? "true" : undefined}
                    title={label}
                    aria-label={label}
                    onClick={() => goTo(d.id)}
                  >
                    {texts.scene.week.find(({ id }) => id === d.id)?.letter}
                    {beaten && ` ${texts.wonMark}`}
                  </button>
                );
              })}
              <button type="button" aria-pressed={soundOn} aria-label={texts.sound} title={texts.sound} onClick={toggleSound}>
                <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                  <path d="M3 9 H7 L12 4 V20 L7 15 H3 Z" fill="currentColor" />
                  <path
                    d={soundOn ? "M15 9 C17 11 17 13 15 15 M18 6 C22 10 22 14 18 18" : "M16 9 L22 15 M22 9 L16 15"}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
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
                <div className="field">
                  <label htmlFor="subject">{texts.subject}</label>
                  <input
                    id="subject"
                    value={subject}
                    maxLength={Math.max(0, max - 1 - body.length)}
                    autoComplete="off"
                    required
                    onChange={(event) => setSubject(event.target.value)}
                  />
                </div>
                <label htmlFor="body">{texts.body}</label>
                <textarea
                  id="body"
                  rows={3}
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
                <Hints hints={hints} />
              </form>
              {finished && (
                <div className="actions">
                  <button type="button" onClick={finish}>
                    {texts.seeFinale}
                  </button>
                </div>
              )}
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
              {done && !attempt.won && <Hints hints={hints} />}
              <div className="actions">
                {attempt && !done && (
                  <button type="button" onClick={() => setStep(total)}>
                    {texts.skip}
                  </button>
                )}
                {done && attempt.won && (
                  <button type="button" className="primary" onClick={() => setShowAutopsy(true)}>
                    {texts.seeAutopsy}
                  </button>
                )}
                {done && attempt.won && nextDay && (
                  <button type="button" onClick={() => goTo(nextDay.id)}>
                    {texts.nextDay}
                  </button>
                )}
                {done && attempt.won && finished && !nextDay && (
                  <button type="button" onClick={finish}>
                    {texts.finish}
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
        </div>
      )}
    </main>
  );
}
