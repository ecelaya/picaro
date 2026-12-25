"use client";

import { useEffect } from "react";
import { texts } from "@/lib/games/nightshift/texts";
import { BackCounter, BackLamp, BackWall } from "./Backroom";
import type { NightRecord } from "./nightRecord";
import { Fermin, Person, PinnedNote } from "./NightScene";
import { KeeperHead, Parasol, Register } from "./Scene";
import { sound } from "./sound";
import { readingTime, useFinale } from "./useFinale";
import "./scene.css";
import "./finale.css";

const t = texts.finale;
const speakers: Record<string, string> = t.speakers;

/** Garabatos de la nota si se vuelve a ver el final sin haberla escrito en esta visita. */
const SCRIBBLE = "x".repeat(150);

/** Evaristo al otro lado del mostrador, moreno y con camisa de playa. */
function Returned() {
  return (
    <g className="returned">
      <g transform="translate(48 84) scale(.8)">
        <g transform="translate(880 0) scale(-1 1)">
          <path d="M548 640 L584 70" stroke="#efe0bd" strokeWidth="11" strokeLinecap="round" />
          <Parasol />
        </g>
        <path d="M300 640 C295 510 320 458 398 436 H482 C560 458 585 510 580 640 Z" fill="#2f7f86" />
        {[[346, 520], [376, 590], [334, 612], [500, 508], [540, 560], [494, 600]].map(([x, y]) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y})`} fill="#f6d9a0">
            <circle cx="-8" r="8" />
            <circle cx="8" r="8" />
            <circle cy="-8" r="8" />
            <circle cy="8" r="8" />
            <circle r="5" fill="#c23b50" />
          </g>
        ))}
        <path d="M414 400 H466 V440 L440 500 L414 440 Z" fill="#bd8465" />
        <path d="M414 432 L384 446 L424 500 L440 494 Z M466 432 L496 446 L456 500 L440 494 Z" fill="#3b959c" />
        <KeeperHead />
      </g>
    </g>
  );
}

/** El reloj de péndulo de la estantería. (0, 0) es el centro de su base. */
function Clock() {
  return (
    <g transform="translate(250 586) scale(1.3)">
      <ellipse rx="44" ry="6" fill="#2a120a" opacity=".45" />
      <path d="M-32 0 V-82 L0 -108 L32 -82 V0 Z" fill="#5c3220" />
      <circle cy="-70" r="18" fill="#efe0bd" />
      <path d="M0 -70 V-82 M0 -70 L9 -66" stroke="#3b2a1a" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="-16" y="-46" width="32" height="42" fill="#2a1510" />
      <path d="M0 -46 V-18" stroke="#d9a441" strokeWidth="2.5" />
      <circle cy="-16" r="6" fill="#f0c766" />
    </g>
  );
}

const moods: Record<string, string> = { note: "won", no: "refusing" };

function Dawn({ shot, who, note }: { shot: string; who?: string; note: string }) {
  return (
    <svg
      className="scene-art night-scene dawn"
      data-shot={shot}
      data-mood={moods[shot] ?? "idle"}
      data-talking={who === "keeper" || who === "both" || undefined}
      data-nephew={who === "fermin" || undefined}
      viewBox="0 0 1000 800"
      preserveAspectRatio="xMidYMax slice"
    >
      <BackWall readable doorSign={texts.scene.open} />
      {(shot === "client" || shot === "no") && (
        <g className="visitor">
          <g transform="translate(160 292)">
            <Person index={3} />
          </g>
        </g>
      )}
      {shot !== "dawn" && <Returned />}
      <BackCounter />
      <Clock />
      <g transform="translate(322 -16)">
        <Register display={t.display} />
      </g>
      <PinnedNote note={note || SCRIBBLE} />
      <g transform="translate(389 122) scale(.85)">
        <Fermin />
      </g>
      <BackLamp />
      <path className="sunbeam" d="M350 180 H910 L640 800 H-60 Z" fill="#ffd79a" />
    </svg>
  );
}

function Certificate({ numbers, best }: { numbers: number[]; best: NightRecord["best"] }) {
  return (
    <div className="letter">
      <p>{t.intro}</p>
      <dl>
        {numbers.map((number) => (
          <div key={number}>
            <dt>{texts.night(number)}</dt>
            <dd>{best[number] ? t.mark(best[number].hits, best[number].length) : texts.beaten}</dd>
          </div>
        ))}
      </dl>
      <div className="seal">
        <p className="signed">{t.signed}</p>
        <p className="stamped">{t.stamp}</p>
      </div>
      <p className="postscript">{t.postscript}</p>
    </div>
  );
}

interface Props {
  /** Números de las noches. */
  numbers: number[];
  best: NightRecord["best"];
  note: string;
  onBack: () => void;
}

/** El final de «Turno de noche»: Evaristo vuelve de vacaciones y la tienda sigue entera. */
export function Homecoming({ numbers, best, note, onBack }: Props) {
  const { step, ended, line, panel, heading, skip, again } = useFinale(t.lines);
  const { shot } = line;

  useEffect(() => {
    // De día ya no llueve: queda el fondo más suave.
    sound.setPlace("office");
    if (shot === "arrive" || shot === "client") sound.doorbell();
  }, [shot]);

  useEffect(() => {
    if (ended) {
      // Cuando el sello toca el papel: igual que en finale.css.
      const timer = setTimeout(() => sound.stamp(), 1150);
      return () => clearTimeout(timer);
    }
    const { who, text } = t.lines[step];
    if (!who) return;
    const voice = who === "fermin" ? "fermin" : who === "client" ? "paco" : "evaristo";
    return sound.mumble(readingTime(text) - 1300, voice);
  }, [step, ended]);

  return (
    <main className="shop firing homecoming">
      <div className="stage" aria-hidden="true">
        <div className="shot">
          <Dawn shot={shot} who={ended ? undefined : line.who} note={note} />
        </div>
      </div>
      <div className="panel" ref={panel}>
        {ended ? (
          <>
            <h1 ref={heading} tabIndex={-1}>
              {t.title}
            </h1>
            <Certificate numbers={numbers} best={best} />
            <p className="the-end">{t.end}</p>
            <div className="finale-actions">
              <a className="primary" href="/?ver=portada">
                {t.home}
              </a>
              <button type="button" onClick={again}>
                {t.again}
              </button>
              <button type="button" onClick={onBack}>
                {t.back}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="script" role="log">
              {t.lines.slice(0, step + 1).map(({ who, text }, i) => (
                <p key={i} className={who || "aside"}>
                  {who && <b>{speakers[who]}</b>}
                  {text}
                </p>
              ))}
            </div>
            <div className="finale-actions">
              <button type="button" onClick={skip}>
                {t.skip}
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
