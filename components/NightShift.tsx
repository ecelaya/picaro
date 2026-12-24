"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { PublicEvent } from "@/lib/engine";
import { texts } from "@/lib/games/nightshift/texts";
import { formatEuros } from "@/lib/games/pawnshop/format";
import { closedReason, getAutopsy, post } from "./client";

export interface PublicNight {
  id: string;
  number: number;
  title: string;
  item: string;
  listPrice: number;
  minimum: number;
  scene: string;
  preview?: string[];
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
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [autopsy, setAutopsy] = useState<Autopsy | null>(null);
  const result = useRef<HTMLElement>(null);

  const night = nights.find(({ id }) => id === nightId)!;
  const note = notes[nightId] ?? "";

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

  return (
    <main className="nightshift">
      <header>
        <a href="/?ver=portada" aria-label={texts.homeLabel}>
          ← {texts.home}
        </a>
        <h1>{texts.title}</h1>
        <p>{texts.intro}</p>
        <nav aria-label={texts.nightsLabel}>
          {nights.map(({ id, number }) => (
            <button
              key={id}
              type="button"
              disabled={pending}
              aria-current={id === nightId ? "true" : undefined}
              onClick={() => {
                reset();
                setNightId(id);
              }}
            >
              {texts.night(number)}
            </button>
          ))}
        </nav>
      </header>

      <section>
        <h2>
          {texts.night(night.number)}: {night.title}
        </h2>
        <p>{night.scene}</p>
        <p className="goods">
          {texts.goods}: <b>{night.item}</b> · {texts.listPrice(formatEuros(night.listPrice))} ·{" "}
          <b>{texts.minimum(formatEuros(night.minimum))}</b>
        </p>
        <p className="principle">{texts.principle}</p>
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
          <p className="meta">{texts.onlySell}</p>
          <Visits visits={attempt.visits} />
        </section>
      ) : (
        <form onSubmit={open}>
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
          <label htmlFor="note">{texts.note}</label>
          <textarea
            id="note"
            rows={5}
            value={note}
            readOnly={pending}
            maxLength={night.maxMessageLength}
            onChange={(event) => setNotes({ ...notes, [nightId]: event.target.value })}
          />
          <div className="actions">
            <button type="submit" className="primary" disabled={pending}>
              {pending ? texts.opening : texts.open}
            </button>
            <span>{texts.count(note.length, night.maxMessageLength)}</span>
          </div>
          <p className="error" role="alert">
            {error}
          </p>
          <p className="meta">{texts.privacy}</p>
        </form>
      )}
    </main>
  );
}
