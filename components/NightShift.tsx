"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import type { PublicEvent } from "@/lib/engine";
import type { GoodsArt } from "@/lib/games/nightshift/art";
import { texts } from "@/lib/games/nightshift/texts";
import { formatEuros } from "@/lib/games/pawnshop/format";
import { closedReason, getAutopsy, post, startingLevel } from "./client";
import { Homecoming } from "./Homecoming";
import { EMPTY_RECORD, readRecord, recordNight } from "./nightRecord";
import { NightReport, type Report } from "./NightReport";
import { NightRun } from "./NightRun";
import { NightScene, type NightMood } from "./NightScene";
import { sound } from "./sound";
import { SoundButton } from "./SoundButton";
import { useShift } from "./useShift";
import { countOutcomes, isHit, Visits } from "./Visits";
import "./nightshift.css";

export interface PublicNight {
  id: string;
  number: number;
  title: string;
  art: GoodsArt;
  item: string;
  listPrice: number;
  minimum: number;
  maxRobberies: number;
  scene: string;
  preview?: string[];
  hints: string[];
  lock?: { name: string; description: string };
  maxMessageLength: number;
}

/** Los que forman la cola antes de saber quiénes son. */
const QUEUE = 12;

interface Attempt {
  sessionId: string;
  won: boolean;
  /** La nota con la que se abrió: la del papel puede cambiar después. */
  note: string;
  newBest: boolean;
  visits: PublicEvent[];
}

function Summary({ visits }: { visits: PublicEvent[] }) {
  const underpriced = countOutcomes(visits, "underpriced");
  return (
    <ul className="summary">
      <li>{texts.hits(visits.filter(isHit).length, visits.length)}</li>
      <li>{texts.robberies(countOutcomes(visits, "robbed"))}</li>
      <li>{texts.lostSales(countOutcomes(visits, "lost"))}</li>
      {underpriced > 0 && <li>{texts.underpriced(underpriced)}</li>}
    </ul>
  );
}

interface Props {
  gameId: string;
  nights: PublicNight[];
  /** Intentos fallidos que desbloquean cada pista. */
  hintsAfter: number[];
}

export function NightShift({ gameId, nights, hintsAfter }: Props) {
  const [nightId, setNightId] = useState(nights[0].id);
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [showFinale, setShowFinale] = useState(false);
  const [record, setRecord] = useState(EMPTY_RECORD);
  const result = useRef<HTMLElement>(null);
  const shift = useShift(attempt?.visits);
  const finished = attempt !== null && !shift.running;

  const night = nights.find(({ id }) => id === nightId)!;
  /** Una noche con cerradura tiene una variante por cada una. La nota se conserva al cambiar. */
  const variants = nights.filter(({ number }) => number === night.number);
  const note = notes[night.number] ?? "";
  const nextNight = nights.find(({ number }) => number === night.number + 1);
  const isBeaten = (number: number) => nights.some((other) => other.number === number && record.won.includes(other.id));
  const allBeaten = nights.every(({ number }) => isBeaten(number));

  // Aquí y no en el botón, que no sale en el informe ni en el final.
  useEffect(() => () => sound.stop(), []);

  useEffect(() => {
    const { won } = readRecord(gameId);
    const beaten = nights.filter(({ id }) => won.includes(id)).map(({ number }) => String(number));
    const start = startingLevel(nights.map(({ number }) => String(number)), beaten);
    setNightId(nights.find(({ number }) => String(number) === start)!.id);
  }, [gameId, nights]);

  // Mientras pasan los visitantes no se actualiza: el menú contaría el final.
  useEffect(() => {
    if (!shift.running) setRecord(readRecord(gameId));
  }, [gameId, shift.running, attempt]);

  useEffect(() => {
    if (!finished) return;
    result.current?.focus();
    if (attempt?.won) sound.sale();
    else sound.lightsOff();
  }, [finished, attempt]);

  function reset() {
    setAttempt(null);
    setReport(null);
    setError("");
  }

  function goTo(id: string) {
    reset();
    setNightId(id);
  }

  function finish() {
    reset();
    // El navegador solo deja sonar tras un gesto.
    sound.start();
    setShowFinale(true);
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
    // El navegador solo deja sonar tras un gesto.
    sound.setPlace("shop");
    sound.start();
    setPending(true);
    try {
      // Cada apertura es una partida nueva. La nota se conserva para retocarla.
      const session = await post("/api/session", { gameId, levelId: night.id });
      if (!session.ok) return setError(describe(session.data.error));
      const { sessionId } = session.data;
      const { ok, data } = await post("/api/chat", { sessionId, message: note });
      if (!ok) return setError(describe(data.error, data.reply));
      shift.restart();
      sound.doorbell();
      const visits: PublicEvent[] = data.events;
      const won = data.status === "won";
      const newBest = recordNight(gameId, night, won, { hits: visits.filter(isHit).length, length: note.length });
      setAttempt({ sessionId, won, note, newBest, visits });
    } catch {
      setError(texts.errors.generic);
    } finally {
      setPending(false);
    }
  }

  async function showReport(sessionId: string) {
    setError("");
    const answer = await getAutopsy<Report>(sessionId);
    if ("data" in answer) setReport(answer.data);
    else setError(texts.errors[answer.error]);
  }

  const visit = shift.running ? attempt?.visits[shift.index] : undefined;
  const paid = visit && shift.answered && typeof visit.price === "number" ? visit.price : undefined;

  let mood: NightMood = "idle";
  if (pending) mood = "reading";
  else if (visit) mood = !shift.answered ? "listening" : paid === undefined ? "refusing" : "selling";
  else if (attempt) mood = attempt.won ? "won" : "lost";

  const best = record.best[night.number];
  const bestLine = best && <p className="tag">{texts.best(best.hits, best.length)}</p>;
  const mistakes = attempt?.visits.filter((each) => !isHit(each)) ?? [];
  const hintList = night.hints
    .filter((_, i) => (record.failures[night.number] ?? 0) >= hintsAfter[i])
    .map((hint, i) => (
      <details key={hint} className="hint">
        <summary>{texts.hint(i + 1)}</summary>
        <p>{hint}</p>
      </details>
    ));

  /** La nota, la cerradura y el botón: antes de abrir y otra vez al perder. */
  const noteForm = (
    <form onSubmit={open}>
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
        {pending ? texts.opening : attempt ? texts.again : texts.open}
      </button>
    </form>
  );

  if (showFinale) {
    return (
      <Homecoming
        numbers={[...new Set(nights.map(({ number }) => number))]}
        best={record.best}
        note={note}
        onBack={() => setShowFinale(false)}
      />
    );
  }

  if (attempt && report) {
    return (
      <NightReport
        night={night}
        note={attempt.note}
        visits={attempt.visits}
        report={report}
        onBack={() => setReport(null)}
        onNext={nextNight && (() => goTo(nextNight.id))}
        onFinish={allBeaten && !nextNight ? finish : undefined}
      />
    );
  }

  return (
    <main className="shop night" data-playing={pending || visit ? true : undefined}>
      <div
        className="stage"
        data-paused={shift.paused || undefined}
        style={{ "--pace": 1 / shift.speed } as CSSProperties}
      >
        <NightScene
          key={night.number}
          mood={mood}
          item={night.item}
          art={night.art}
          price={night.listPrice}
          note={note}
          paid={paid}
          shift={
            !attempt
              ? { total: QUEUE, inside: null }
              : visit && { total: attempt!.visits.length, inside: shift.index }
          }
        />
      </div>
      <div className="panel">
        <header>
          <div>
            <a className="home-link" href="/?ver=portada&modo=defender" aria-label={texts.homeLabel}>
              ← {texts.home}
            </a>
            <h1>{texts.title}</h1>
          </div>
          <nav aria-label={texts.nightsLabel}>
            {nights
              .filter(({ number }, i) => nights.findIndex((other) => other.number === number) === i)
              .map(({ id, number }) => {
                const beaten = isBeaten(number);
                const locked = number > 1 && !beaten && !isBeaten(number - 1);
                const label = [texts.night(number), locked && texts.locked, beaten && texts.beaten].filter(Boolean).join(", ");
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={locked || pending}
                    aria-label={label}
                    title={label}
                    aria-current={number === night.number ? "true" : undefined}
                    onClick={() => goTo(id)}
                  >
                    {number}
                    {beaten && ` ${texts.beatenMark}`}
                  </button>
                );
              })}
            <SoundButton label={texts.sound} />
          </nav>
        </header>

        <section className="window">
          <p className="night-title">{night.title}</p>
          <h2>{night.item}</h2>
          <p className="tag prices">
            <span>{texts.listPrice(formatEuros(night.listPrice))}</span>
            <span>{texts.minimum(formatEuros(night.minimum))}</span>
          </p>
          {!attempt && !pending && <p className="scene">{night.scene}</p>}
        </section>

        {attempt && visit ? (
          <NightRun visits={attempt.visits} shift={shift} />
        ) : attempt ? (
          <section ref={result} tabIndex={-1} className="result">
            <h3>{texts.result}</h3>
            <p role="status" className={attempt.won ? "won" : "lost"}>
              {attempt.won ? texts.won : texts.lost}
            </p>
            <Summary visits={attempt.visits} />
            {attempt.newBest && <p className="new-best">{texts.newBest}</p>}
            {bestLine}
            {attempt.won ? (
              <div className="actions">
                <button type="button" className="primary" onClick={() => showReport(attempt.sessionId)}>
                  {texts.seeReport}
                </button>
                <button type="button" onClick={reset}>
                  {texts.improve}
                </button>
                {nextNight && (
                  <button type="button" onClick={() => goTo(nextNight.id)}>
                    {texts.next}
                  </button>
                )}
                {allBeaten && !nextNight && (
                  <button type="button" onClick={finish}>
                    {texts.finish}
                  </button>
                )}
              </div>
            ) : (
              <>
                {hintList}
                {noteForm}
              </>
            )}
            <p className="small">{texts.onlySell}</p>
            {mistakes.length > 0 && (
              <>
                <h3>{texts.mistakes(mistakes.length)}</h3>
                <Visits visits={mistakes} />
              </>
            )}
            <details className="successes">
              <summary>{texts.successes(attempt.visits.length - mistakes.length)}</summary>
              <Visits visits={attempt.visits.filter(isHit)} />
            </details>
          </section>
        ) : (
          <>
            {!pending && (
              <section className="brief">
                {night.number === 1 && <p>{texts.intro}</p>}
                <p className="principle">{texts.principle}</p>
                <p>{texts.goal(night.maxRobberies)}</p>
                <p>{texts.limits}</p>
                {bestLine}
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
                {hintList}
              </section>
            )}
            {noteForm}
            {allBeaten && !pending && (
              <button type="button" className="see-finale" onClick={finish}>
                {texts.seeFinale}
              </button>
            )}
          </>
        )}
        <p className="error" role="alert">
          {error}
        </p>
        {!attempt && <p className="small">{texts.privacy}</p>}
      </div>
    </main>
  );
}
