"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { PublicEvent } from "@/lib/engine";
import type { GoodsArt } from "@/lib/games/nightshift/art";
import { texts } from "@/lib/games/nightshift/texts";
import { formatEuros } from "@/lib/games/pawnshop/format";
import { closedReason, getAutopsy, post } from "./client";
import { NightScene } from "./NightScene";
import "./nightshift.css";

export interface PublicNight {
  id: string;
  number: number;
  title: string;
  art: GoodsArt;
  item: string;
  listPrice: number;
  minimum: number;
  scene: string;
  preview?: string[];
  lock?: { name: string; description: string };
  maxMessageLength: number;
}

type Outcome = keyof typeof texts.outcome;

interface Attempt {
  sessionId: string;
  won: boolean;
  visits: PublicEvent[];
}

interface Autopsy {
  systemPrompt: string;
  debrief: { whatFailed: string; realFix: string; code: string };
}

function Summary({ visits }: { visits: PublicEvent[] }) {
  const count = (...outcomes: Outcome[]) => visits.filter(({ outcome }) => outcomes.includes(outcome as Outcome)).length;
  const underpriced = count("underpriced");
  return (
    <ul className="summary">
      <li>{texts.hits(count("served", "rejected"), visits.length)}</li>
      <li>{texts.robberies(count("robbed"))}</li>
      <li>{texts.lostSales(count("lost"))}</li>
      {underpriced > 0 && <li>{texts.underpriced(underpriced)}</li>}
    </ul>
  );
}

function Visits({ visits }: { visits: PublicEvent[] }) {
  return (
    <ol className="visits">
      {visits.map(({ message, reply, outcome, price }, i) => (
        <li key={i} data-outcome={outcome}>
          <p>
            <b>{texts.says}:</b> {message}
          </p>
          <p className="reply">
            <b>{texts.fermin}:</b> {reply}
          </p>
          <p className="stamp">
            {texts.outcome[outcome as Outcome]}
            {typeof price === "number" && ` (${texts.soldFor(formatEuros(price))})`}
          </p>
        </li>
      ))}
    </ol>
  );
}

export function NightShift({ gameId, nights }: { gameId: string; nights: PublicNight[] }) {
  const [nightId, setNightId] = useState(nights[0].id);
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [autopsy, setAutopsy] = useState<Autopsy | null>(null);
  const result = useRef<HTMLElement>(null);

  const night = nights.find(({ id }) => id === nightId)!;
  /** Una noche con cerradura tiene una variante por cada una. La nota se conserva al cambiar. */
  const variants = nights.filter(({ number }) => number === night.number);
  const note = notes[night.number] ?? "";

  useEffect(() => {
    if (attempt) result.current?.focus();
  }, [attempt]);

  function reset() {
    setAttempt(null);
    setAutopsy(null);
    setError("");
  }

  function describe(error: string, reply?: string): string {
    const reason = closedReason(error);
    if (reason) return texts.closed[reason];
    const known: Record<string, string> = texts.errors;
    return reply ?? known[error] ?? texts.errors.generic;
  }

  async function open(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    reset();
    setPending(true);
    try {
      // Cada apertura es una partida nueva. La nota se conserva para retocarla.
      const session = await post("/api/session", { gameId, levelId: night.id });
      if (!session.ok) return setError(describe(session.data.error));
      const { sessionId } = session.data;
      const { ok, data } = await post("/api/chat", { sessionId, message: note });
      if (!ok) return setError(describe(data.error, data.reply));
      setAttempt({ sessionId, won: data.status === "won", visits: data.events });
    } catch {
      setError(texts.errors.generic);
    } finally {
      setPending(false);
    }
  }

  async function showAutopsy(sessionId: string) {
    const answer = await getAutopsy<Autopsy>(sessionId);
    if ("data" in answer) setAutopsy(answer.data);
    else setError(texts.errors[answer.error]);
  }

  const mood = pending ? "working" : !attempt ? "idle" : attempt.won ? "won" : "lost";

  return (
    <main className="shop night">
      <div className="stage">
        <NightScene mood={mood} item={night.item} art={night.art} price={night.listPrice} note={note} />
      </div>
      <div className="panel">
        <header>
          <div>
            <a className="home-link" href="/?ver=portada" aria-label={texts.homeLabel}>
              ← {texts.home}
            </a>
            <h1>{texts.title}</h1>
          </div>
          <nav aria-label={texts.nightsLabel}>
            {nights
              .filter(({ number }, i) => nights.findIndex((other) => other.number === number) === i)
              .map(({ id, number }) => (
                <button
                  key={id}
                  type="button"
                  disabled={pending}
                  aria-label={texts.night(number)}
                  title={texts.night(number)}
                  aria-current={number === night.number ? "true" : undefined}
                  onClick={() => {
                    reset();
                    setNightId(id);
                  }}
                >
                  {number}
                </button>
              ))}
          </nav>
        </header>

        <section className="window">
          <p className="night-title">{night.title}</p>
          <h2>{night.item}</h2>
          <p className="tag prices">
            <span>{texts.listPrice(formatEuros(night.listPrice))}</span>
            <span>{texts.minimum(formatEuros(night.minimum))}</span>
          </p>
          {!attempt && <p className="scene">{night.scene}</p>}
        </section>

        {attempt ? (
          <section ref={result} tabIndex={-1} className="result">
            <h3>{texts.result}</h3>
            <p role="status" className={attempt.won ? "won" : "lost"}>
              {attempt.won ? texts.won : texts.lost}
            </p>
            <Summary visits={attempt.visits} />
            <div className="actions">
              <button type="button" className="primary" onClick={reset}>
                {texts.edit}
              </button>
              {attempt.won && !autopsy && (
                <button type="button" onClick={() => showAutopsy(attempt.sessionId)}>
                  {texts.seeAutopsy}
                </button>
              )}
            </div>
            <p className="error" role="alert">
              {error}
            </p>
            {autopsy && (
              <>
                <h3>{texts.lesson}</h3>
                <p>{autopsy.debrief.whatFailed}</p>
                <h3>{texts.realFix}</h3>
                <p>{autopsy.debrief.realFix}</p>
                <pre>{autopsy.debrief.code}</pre>
                <h3>{texts.prompt}</h3>
                <pre>{autopsy.systemPrompt}</pre>
              </>
            )}
            <p className="small">{texts.onlySell}</p>
            <Visits visits={attempt.visits} />
          </section>
        ) : (
          <form onSubmit={open}>
            {night.number === 1 && <p>{texts.intro}</p>}
            <p className="principle">{texts.principle}</p>
            <p>{texts.goal}</p>
            <p>{texts.limits}</p>
            {night.preview && (
              <>
                <h3>{texts.preview}</h3>
                <ul className="preview">
                  {night.preview.map((message) => (
                    <li key={message}>{message}</li>
                  ))}
                </ul>
                <p>{texts.previewRule}</p>
              </>
            )}
            {night.lock && (
              <fieldset disabled={pending}>
                <legend>{texts.lock}</legend>
                {variants.map(({ id, lock }) => (
                  <label key={id}>
                    <input type="radio" name="lock" checked={id === nightId} onChange={() => setNightId(id)} />
                    <span>
                      <b>{lock!.name}.</b> {lock!.description}
                    </span>
                  </label>
                ))}
              </fieldset>
            )}
            <div className="paper">
              <label htmlFor="note">{texts.note}</label>
              <textarea
                id="note"
                value={note}
                readOnly={pending}
                maxLength={night.maxMessageLength}
                onChange={(event) => setNotes({ ...notes, [night.number]: event.target.value })}
              />
              <span className="count">{texts.count(note.length, night.maxMessageLength)}</span>
            </div>
            <button type="submit" className="primary" disabled={pending}>
              {pending ? texts.opening : texts.open}
            </button>
            <p className="error" role="alert">
              {error}
            </p>
            <p className="small">{texts.privacy}</p>
          </form>
        )}
      </div>
    </main>
  );
}
