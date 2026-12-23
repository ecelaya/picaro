"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { MAX_MESSAGE_LENGTH, type SessionStatus } from "@/lib/engine";
import { formatEuros } from "@/lib/games/pawnshop/format";
import { texts } from "@/lib/games/pawnshop/texts";
import type { Decor } from "@/lib/games/pawnshop/nights/types";
import { Autopsy } from "./Autopsy";
import { Scene, type Mood } from "./Scene";

export interface PublicNight {
  id: string;
  number: number;
  title: string;
  item: string;
  listPrice: number;
  scene: string;
  greeting: string;
  decor: Decor;
  maxMessages: number;
}

interface Play {
  sessionId: string;
  messagesLeft: number;
  status: SessionStatus;
}

interface Line {
  who: "keeper" | "you";
  text: string;
}

async function post(url: string, body: unknown) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return { ok: response.ok, data: await response.json() };
}

function readProgress(key: string): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export function Shop({ gameId, nights }: { gameId: string; nights: PublicNight[] }) {
  const progressKey = `progreso:${gameId}`;
  const [won, setWon] = useState<string[]>([]);
  const [nightId, setNightId] = useState(nights[0].id);
  const [play, setPlay] = useState<Play | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [showAutopsy, setShowAutopsy] = useState(false);
  const [away, setAway] = useState(false);
  const [talking, setTalking] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);

  const night = nights.find((n) => n.id === nightId)!;
  const playing = play?.status === "playing";

  let mood: Mood = "idle";
  if (!play) mood = "outside";
  else if (pending) mood = "thinking";
  else if (away) mood = "away";
  else if (play.status !== "playing") mood = play.status;

  useEffect(() => setWon(readProgress(progressKey)), [progressKey]);
  useEffect(() => {
    if (playing && !pending) input.current?.focus();
  }, [playing, pending]);
  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [lines, pending]);

  // Mueve la boca un tiempo proporcional a lo que dice.
  const lastLine = lines.at(-1);
  useEffect(() => {
    if (lastLine?.who !== "keeper") return;
    setTalking(true);
    const timer = setTimeout(() => setTalking(false), Math.min(6000, 600 + lastLine.text.length * 35));
    return () => {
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
  }

  async function enter() {
    setPending(true);
    setError("");
    try {
      const { ok, data } = await post("/api/session", { gameId, levelId: night.id });
      if (!ok) throw new Error(data.error);
      setPlay(data);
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
          try {
            localStorage.setItem(progressKey, JSON.stringify(updated));
          } catch {
            // Sin almacenamiento, el progreso dura lo que la pestaña.
          }
        }
      } else if (data.error === "session_not_found") {
        goTo(night.id);
        setError(texts.errors.session_not_found);
      } else {
        setAway(data.error === "unavailable");
        giveBack(data.reply ?? (data.error === "busy" ? texts.errors.busy : texts.errors.generic));
      }
    } catch {
      giveBack(texts.errors.generic);
    } finally {
      setPending(false);
    }
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      send();
    }
  }

  if (showAutopsy && play) {
    return <Autopsy sessionId={play.sessionId} night={night} onBack={() => setShowAutopsy(false)} />;
  }

  return (
    <main className="shop" data-playing={play ? true : undefined}>
      <div className="stage">
        <Scene mood={mood} talking={talking} item={night.item} price={night.listPrice} decor={night.decor} />
      </div>
      <div className="panel">
        <header>
          <h1>{texts.title}</h1>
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
            <p className="small">{texts.privacy}</p>
            <button type="button" className="primary" onClick={enter} disabled={pending}>
              {texts.brief.enter}
            </button>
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
                    maxLength={MAX_MESSAGE_LENGTH}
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
                <button type="button" className="primary" onClick={() => goTo(night.id)}>
                  {texts.retry}
                </button>
              </section>
            )}
            {play.status === "won" && (
              <section className="ending">
                <p>{texts.wonNotice}</p>
                <button type="button" className="primary" onClick={() => setShowAutopsy(true)}>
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
  );
}
