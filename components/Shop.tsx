"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import type { SessionStatus } from "@/lib/engine";
import { formatEuros } from "@/lib/games/pawnshop/format";
import { texts } from "@/lib/games/pawnshop/texts";
import type { Decor } from "@/lib/games/pawnshop/nights/types";
import { Autopsy } from "./Autopsy";
import { closedReason, load, post, readProgress, save, startingLevel } from "./client";
import { Firing } from "./Firing";
import { Scene, type Mood } from "./Scene";
import { sound } from "./sound";

export interface PublicNight {
  id: string;
  number: number;
  title: string;
  item: string;
  listPrice: number;
  scene: string;
  greeting: string;
  decor: Decor;
  hints: string[];
  maxMessages: number;
  maxMessageLength: number;
}

interface Play {
  sessionId: string;
  messagesLeft: number;
  status: SessionStatus;
}

/** Duración de cada mitad de la transición: igual que en scene.css. */
const LEAVE_MS = 700;
const ARRIVE_MS = 1000;
/** Si el informe tarda más, el telón se abre igualmente. */
const MAX_WAIT_MS = 2000;

interface Line {
  who: "keeper" | "you";
  text: string;
}

function Hints({ hints }: { hints: string[] }) {
  return hints.map((hint, i) => (
    <details key={hint} className="hint">
      <summary>{texts.hint(i + 1)}</summary>
      <p>{hint}</p>
    </details>
  ));
}

interface Props {
  gameId: string;
  nights: PublicNight[];
  /** Intentos fallidos que desbloquean cada pista. */
  hintsAfter: number[];
}

export function Shop({ gameId, nights, hintsAfter }: Props) {
  const failuresKey = `fallos:${gameId}`;
  const progressKey = `progreso:${gameId}`;
  const [won, setWon] = useState<string[]>([]);
  const [failures, setFailures] = useState<Record<string, number>>({});
  const [soundOn, setSoundOn] = useState(true);
  const [nightId, setNightId] = useState(nights[0].id);
  const [play, setPlay] = useState<Play | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [closed, setClosed] = useState<keyof typeof texts.closed | null>(null);
  const [showAutopsy, setShowAutopsy] = useState(false);
  const [showFinale, setShowFinale] = useState(false);
  const [crossing, setCrossing] = useState<"leave" | "wait" | "arrive" | null>(null);
  const [away, setAway] = useState(false);
  const [talking, setTalking] = useState(false);
  const pendingSwap = useRef<() => void>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);

  const night = nights.find((n) => n.id === nightId)!;
  const playing = play?.status === "playing";

  let mood: Mood = "idle";
  if (!play) mood = "outside";
  else if (pending) mood = "thinking";
  else if (away) mood = "away";
  else if (play.status !== "playing") mood = play.status;

  const hints = night.hints.filter((_, i) => (failures[night.id] ?? 0) >= hintsAfter[i]);
  const nextNight = nights[nights.indexOf(night) + 1];
  const finished = nights.every(({ id }) => won.includes(id));

  useEffect(() => {
    setNightId(startingLevel(nights.map(({ id }) => id), readProgress(progressKey)));
  }, [nights, progressKey]);
  useEffect(() => {
    setWon(readProgress(progressKey));
    setFailures(load(failuresKey, {}));
    const on = load("sonido", true);
    setSoundOn(on);
    sound.setEnabled(on);
    return () => sound.stop();
  }, [progressKey, failuresKey]);

  const phone = Boolean(night.decor.phone);
  useEffect(() => {
    sound.setPlace(mood === "outside" ? "street" : "shop");
    if (mood === "thinking" && phone) sound.phone();
    if (mood === "won") sound.sale();
    if (mood === "lost") sound.lightsOff();
  }, [mood, phone]);
  useEffect(() => {
    if (playing && !pending) input.current?.focus();
  }, [playing, pending]);
  useEffect(() => {
    const box = log.current;
    if (!box) return;
    const toEnd = () => box.scrollTo({ top: box.scrollHeight });
    toEnd();
    // El hueco encoge al abrirse el teclado del móvil, una pista o el final.
    const observer = new ResizeObserver(toEnd);
    observer.observe(box);
    return () => observer.disconnect();
  }, [lines, pending]);

  // Mueve la boca un tiempo proporcional a lo que dice.
  const lastLine = lines.at(-1);
  useEffect(() => {
    if (lastLine?.who !== "keeper") return;
    setTalking(true);
    const duration = Math.min(6000, 600 + lastLine.text.length * 35);
    const hush = sound.mumble(duration);
    const timer = setTimeout(() => setTalking(false), duration);
    return () => {
      hush();
      clearTimeout(timer);
      setTalking(false);
    };
  }, [lastLine]);

  function goTo(id: string) {
    setNightId(id);
    setPlay(null);
    setLines([]);
    setDraft("");
    setError("");
    setAway(false);
    setShowAutopsy(false);
    setShowFinale(false);
  }

  /** Devuelve al jugador a la calle, con el cartel puesto. */
  function closeShop(error: unknown): boolean {
    const reason = closedReason(error);
    if (!reason) return false;
    goTo(night.id);
    setClosed(reason);
    setError(texts.closed[reason]);
    return true;
  }

  async function enter() {
    // El navegador solo deja sonar tras un gesto; entrar en la tienda es el primero.
    sound.start();
    setPending(true);
    setError("");
    try {
      const { ok, data } = await post("/api/session", { gameId, levelId: night.id });
      if (closeShop(ok ? null : data.error)) return;
      if (!ok) throw new Error(data.error);
      setClosed(null);
      setPlay(data);
      sound.doorbell();
      setLines([{ who: "keeper", text: night.greeting }]);
    } catch {
      setError(texts.errors.generic);
    } finally {
      setPending(false);
    }
  }

  async function send(event?: FormEvent) {
    event?.preventDefault();
    const message = draft.trim();
    if (!play || !message || pending) return;
    setPending(true);
    setError("");
    setDraft("");
    setAway(false);
    setLines((previous) => [...previous, { who: "you", text: message }]);

    // El mensaje no se ha gastado: se retira de la conversación y vuelve al campo.
    const giveBack = (notice: string) => {
      setLines((previous) => previous.slice(0, -1));
      setDraft(message);
      setError(notice);
    };

    try {
      const { ok, data } = await post("/api/chat", { sessionId: play.sessionId, message });
      if (ok) {
        setLines((previous) => [...previous, { who: "keeper", text: data.reply }]);
        setPlay({ ...play, messagesLeft: data.messagesLeft, status: data.status });
        if (data.status === "won") {
          const updated = [...new Set([...readProgress(progressKey), night.id])];
          setWon(updated);
          save(progressKey, updated);
        }
        if (data.status === "lost") {
          const updated = { ...failures, [night.id]: (failures[night.id] ?? 0) + 1 };
          setFailures(updated);
          save(failuresKey, updated);
        }
      } else if (closeShop(data.error)) {
        return;
      } else if (data.error === "session_not_found") {
        goTo(night.id);
        setError(texts.errors.session_not_found);
      } else {
        setAway(data.error === "unavailable");
        const known: Record<string, string> = texts.errors;
        giveBack(data.reply ?? known[data.error] ?? texts.errors.generic);
      }
    } catch {
      giveBack(texts.errors.generic);
    } finally {
      setPending(false);
    }
  }

  /** Cambia de lado del mostrador con el telón cerrado. */
  function cross(swap: () => void) {
    if (crossing) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return swap();
    pendingSwap.current = swap;
    setCrossing("leave");
    sound.footsteps();
  }

  function finish() {
    // Se puede llegar sin haber entrado en la tienda, y el sonido necesita un gesto.
    sound.start();
    cross(() => {
      goTo(night.id);
      setShowFinale(true);
    });
  }

  /** Abre el telón cuando el navegador ya ha pintado la escena nueva. */
  const openCurtain = useCallback(() => {
    requestAnimationFrame(() =>
      requestAnimationFrame(() => setCrossing((phase) => (phase === "wait" ? "arrive" : phase))),
    );
  }, []);

  useEffect(() => {
    if (!crossing) return;
    const next = {
      leave: () => {
        pendingSwap.current?.();
        setCrossing("wait");
      },
      wait: () => setCrossing("arrive"),
      arrive: () => setCrossing(null),
    }[crossing];
    const timer = setTimeout(next, { leave: LEAVE_MS, wait: MAX_WAIT_MS, arrive: ARRIVE_MS }[crossing]);
    // La tienda está lista al montarse; la autopsia avisa cuando tiene los datos.
    if (crossing === "wait" && !showAutopsy) openCurtain();
    return () => clearTimeout(timer);
  }, [crossing, showAutopsy, openCurtain]);

  function toggleSound() {
    const on = !soundOn;
    setSoundOn(on);
    save("sonido", on);
    sound.setEnabled(on);
    if (on) sound.start();
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      send();
    }
  }

  return (
    <div data-crossing={crossing ?? undefined}>
      {showFinale ? (
        <Firing nights={nights} onBack={() => cross(() => goTo(night.id))} />
      ) : showAutopsy && play ? (
        <Autopsy
          sessionId={play.sessionId}
          night={night}
          onReady={openCurtain}
          onBack={() => cross(() => setShowAutopsy(false))}
          onNext={nextNight && (() => cross(() => goTo(nextNight.id)))}
          onFinish={finished && !nextNight ? finish : undefined}
        />
      ) : (
        <main className="shop" data-playing={play ? true : undefined}>
          <div className="stage">
            <Scene
              mood={mood}
              talking={talking}
              item={night.item}
              price={night.listPrice}
              decor={night.decor}
              closedSign={closed ? { budget: texts.scene.closed, disabled: texts.scene.closedForNow }[closed] : undefined}
            />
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
                {nights.map((n, i) => {
                  const beaten = won.includes(n.id);
                  const locked = i > 0 && !beaten && !won.includes(nights[i - 1].id);
                  const label = [texts.night(n.number), locked && texts.locked, beaten && texts.won];
                  return (
                    <button
                      key={n.id}
                      type="button"
                      disabled={locked || pending}
                      aria-label={label.filter(Boolean).join(", ")}
                      title={label.filter(Boolean).join(", ")}
                      aria-current={n.id === night.id ? "true" : undefined}
                      onClick={() => goTo(n.id)}
                    >
                      {n.number}
                      {beaten && ` ${texts.wonMark}`}
                    </button>
                  );
                })}
                <button
                  type="button"
                  className="sound"
                  aria-pressed={soundOn}
                  aria-label={texts.sound}
                  title={texts.sound}
                  onClick={toggleSound}
                >
                  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                    <path d="M3 9 H7 L12 4 V20 L7 15 H3 Z" fill="currentColor" />
                    <path
                      d={
                        soundOn
                          ? "M15 9 C17 11 17 13 15 15 M18 6 C22 10 22 14 18 18"
                          : "M16 9 L22 15 M22 9 L16 15"
                      }
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              </nav>
            </header>

            <section className="window">
              <p className="night-title">{night.title}</p>
              <h2>{night.item}</h2>
              <p className="tag">
                {texts.price}: {formatEuros(night.listPrice)}
              </p>
              {!play && <p className="scene">{night.scene}</p>}
            </section>

            {!play ? (
              <section className="brief">
                <h3>{texts.brief.heading}</h3>
                <p>{texts.brief.body(formatEuros(night.listPrice))}</p>
                <p>{texts.brief.rule(night.maxMessages)}</p>
                <Hints hints={hints} />
                <p className="small">{texts.privacy}</p>
                <button type="button" className="primary" onClick={enter} disabled={pending}>
                  {texts.brief.enter}
                </button>
                {finished && (
                  <button type="button" onClick={finish} disabled={pending}>
                    {texts.seeFinale}
                  </button>
                )}
              </section>
            ) : (
              <>
                <div className="log" ref={log} role="log" tabIndex={0}>
                  {lines.map((line, i) => (
                    <p key={i} className={line.who}>
                      <b>{line.who === "keeper" ? texts.keeper : texts.you}</b>
                      {line.text}
                    </p>
                  ))}
                  {pending && <p className="scene">{texts.thinking}</p>}
                </div>

                {playing && (
                  <form onSubmit={send}>
                    <Hints hints={hints} />
                    <p className="status">
                      <span>{texts.coin}</span>
                      <span>{texts.messagesLeft(play.messagesLeft)}</span>
                    </p>
                    <label htmlFor="message">{texts.inputLabel}</label>
                    <div className="row">
                      <textarea
                        id="message"
                        ref={input}
                        rows={2}
                        maxLength={night.maxMessageLength}
                        value={draft}
                        disabled={pending}
                        onChange={(event) => setDraft(event.target.value)}
                        onKeyDown={onKeyDown}
                      />
                      <button type="submit" className="primary" disabled={pending || !draft.trim()}>
                        {texts.send}
                      </button>
                    </div>
                  </form>
                )}
                {play.status === "lost" && (
                  <section className="ending">
                    <p>{texts.lost}</p>
                    <Hints hints={hints} />
                    <button type="button" className="primary" onClick={() => goTo(night.id)}>
                      {texts.retry}
                    </button>
                  </section>
                )}
                {play.status === "won" && (
                  <section className="ending">
                    <p>{texts.wonNotice}</p>
                    <button
                      type="button"
                      className="primary"
                      onClick={() => cross(() => setShowAutopsy(true))}
                    >
                      {texts.seeAutopsy}
                    </button>
                  </section>
                )}
              </>
            )}
            <p className="error" role="alert">
              {error}
            </p>
          </div>
        </main>
      )}
      {crossing && <div className="curtain" />}
    </div>
  );
}
