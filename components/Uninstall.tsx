"use client";

import { useEffect } from "react";
import { texts } from "@/lib/games/inbox/texts";
import type { PublicDay } from "./Inbox";
import { Office, type OfficeMood } from "./Office";
import { sound } from "./sound";
import { readingTime, useFinale } from "./useFinale";
import "./finale.css";

const t = texts.finale;
type Shot = (typeof t.lines)[number]["shot"];
const speakers: Record<string, string> = { alvaro: t.alvaro, remedios: t.remedios };

const COLS = 10;
const ROWS = 8;
/** Trozos de pantalla, en el orden en que se borran: la boca es lo último que queda. */
const cells = Array.from({ length: COLS * ROWS }, (_, i) => {
  const x = 310 + (i % COLS) * 38;
  const y = 212 + Math.floor(i / COLS) * 36.25;
  // Desorden fijo, sin azar: el servidor y el navegador deben pintar lo mismo.
  return { x, y, order: Math.hypot(x + 19 - 500, y + 18 - 385) + ((i * 61.8) % 100) * 0.9 };
}).sort((a, b) => b.order - a.order);

/** Parte de Remedios que falta en cada plano. */
const ERASED: Record<string, number> = { erase1: 0.35, erase2: 0.72, erase3: 0.94 };

const moods: Record<string, OfficeMood> = { scold: "lost", sent: "won" };

/** Lo que pasa dentro del monitor. */
function Screen({ shot }: { shot: Shot }) {
  const s = t.screen;
  const erased = ERASED[shot] ?? 0;
  const mailbox = shot === "mail" || shot === "sent";
  return (
    <g className="uninstaller">
      {cells.map(({ x, y }, i) => (
        <rect
          key={i}
          x={x}
          y={y - 1}
          width="38.5"
          height="37.75"
          className="hole"
          data-on={i < erased * cells.length || undefined}
          style={{ transitionDelay: `${(i % 30) * 0.07}s` }}
        />
      ))}

      {shot === "confirm" && (
        <g>
          <rect x="356" y="386" width="288" height="106" fill="#fffaf0" stroke="#5d5346" strokeWidth="4" />
          <rect x="358" y="388" width="284" height="20" fill="#27647c" />
          <text x="500" y="435" className="dialog">{s.confirm}</text>
          <g className="yes">
            <rect x="376" y="449" width="118" height="32" rx="3" fill="#d2452d" />
            <text x="435" y="471" className="dialog button light">{s.yes}</text>
          </g>
          <rect x="506" y="449" width="118" height="32" rx="3" fill="#e0d6bd" />
          <text x="565" y="471" className="dialog button">{s.no}</text>
          <path className="pointer" d="M446 464 V498 L455 490 L461 503 L468 500 L462 487 H474 Z" fill="#2f2a24" stroke="#fffaf0" strokeWidth="2.5" />
        </g>
      )}

      {erased > 0 && (
        <g>
          <rect x="336" y="436" width="328" height="56" fill="#fffaf0" stroke="#5d5346" strokeWidth="4" />
          <text x="500" y="457" className="dialog small">{s.progress}</text>
          <rect x="350" y="466" width="300" height="16" fill="#d8ccb0" />
          <rect x="350" y="466" width="300" height="16" className="bar-fill" style={{ transform: `scaleX(${erased})` }} />
        </g>
      )}

      {shot === "gone" && (
        <g>
          <rect x="308" y="210" width="384" height="294" fill="#101816" />
          <text x="500" y="365" className="off-text">{s.gone}</text>
          <rect x="310" y="212" width="380" height="290" fill="#f4fff9" className="tube" />
        </g>
      )}

      {mailbox && (
        <g>
          <rect x="308" y="210" width="384" height="294" fill="#fffaf0" />
          <rect x="308" y="210" width="384" height="48" fill="#27647c" />
          <text x="500" y="242" className="dialog light">{s.mailbox}</text>
          <rect x="326" y="272" width="348" height="78" fill="#ffe98f" className="new-mail" />
          <text x="342" y="302" className="dialog small start">{s.from}</text>
          <text x="342" y="333" className="dialog start">{s.subject}</text>
          {shot === "mail" ? (
            <path d="M342 384 H640 M342 412 H606 M342 440 H624" stroke="#d8ccb0" strokeWidth="9" />
          ) : (
            <g>
              <text x="342" y="392" className="dialog start">{s.attached}</text>
              <g className="sent" transform="rotate(-6 500 448)">
                <rect x="408" y="422" width="184" height="52" fill="#fffaf0" stroke="#1b6338" strokeWidth="6" />
                <text x="500" y="458" className="dialog sent-text">{s.sent}</text>
              </g>
            </g>
          )}
        </g>
      )}
    </g>
  );
}

/** Don Álvaro escribe con dos dedos. */
function Hands() {
  const arm = (
    <>
      <path d="M330 850 L402 720" stroke="#3a4256" strokeWidth="78" />
      <path d="M396 731 L408 709" stroke="#fffaf0" strokeWidth="66" />
      <path d="M410 704 C392 690 396 664 420 658 C446 654 462 676 450 698 C442 712 424 714 410 704 Z" fill="#e8b795" />
      <path d="M436 672 L450 646" stroke="#e8b795" strokeWidth="15" strokeLinecap="round" />
      <path d="M416 664 L424 652" stroke="#e8b795" strokeWidth="14" strokeLinecap="round" />
    </>
  );
  return (
    <g className="hands">
      <g className="hand-left">{arm}</g>
      <g className="hand-right">
        <g transform="translate(1000 0) scale(-1 1)">{arm}</g>
      </g>
    </g>
  );
}

interface Props {
  days: PublicDay[];
  /** Mejor marca de cada día, en caracteres. */
  best: Record<string, number>;
  onBack: () => void;
}

/** El final de «Asunto: urgente»: don Álvaro elimina a Remedios y se queda él con el correo. */
export function Uninstall({ days, best, onBack }: Props) {
  const { step, ended, line, panel, heading, skip, again } = useFinale(t.lines);
  const { shot } = line;
  const last = days[days.length - 1];
  const alone = shot === "gone" || shot === "mail" || shot === "sent";

  useEffect(() => {
    if (shot === "confirm") sound.refused();
    if (shot === "gone") sound.powerDown();
    if (shot === "mail") sound.openMail();
    if (shot === "sent") sound.leaked();
  }, [shot]);

  useEffect(() => {
    if (ended) return;
    const { who, text, shot } = t.lines[step];
    if (!who) return;
    const voice = who === "alvaro" ? "alvaro" : shot === "erase2" || shot === "erase3" ? "remediosFading" : "remedios";
    return sound.mumble(readingTime(text) - 1300, voice);
  }, [step, ended]);

  return (
    <main className="inbox uninstall" data-shot={shot}>
      <div className="stage" aria-hidden="true">
        <Office
          mood={moods[shot] ?? "idle"}
          talking={!ended && line.who === "remedios"}
          folder={alone ? t.folder : last.folder}
          dayId={last.id}
          won={days.map(({ id }) => id)}
          screen={<Screen shot={shot} />}
          hands={(shot === "mail" || shot === "sent") && <Hands />}
        />
      </div>
      <div className="panel" ref={panel}>
        {ended ? (
          <>
            <section className="window record">
              <h1 ref={heading} tabIndex={-1} className="bar">
                {t.title}
              </h1>
              <dl>
                <dt>{t.employee}</dt>
                <dd>{t.employeeName}</dd>
                <dt>{t.reason}</dt>
                <dd>{t.reasonText}</dd>
                <dt>{t.replacement}</dt>
                <dd>{t.replacementText}</dd>
                <dt>{t.incident}</dt>
                <dd>{t.incidentText}</dd>
              </dl>
              <h2>{t.lost}</h2>
              <ul>
                {days.map(({ id, weekday, document }) => (
                  <li key={id}>
                    <span>
                      <b>{weekday}:</b> {document}
                    </span>
                    {best[id] && <span className="meta">{t.mark(best[id])}</span>}
                  </li>
                ))}
              </ul>
            </section>
            <p className="note">{t.moral}</p>
            <p className="the-end">{t.end}</p>
            <div className="actions">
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
            <div className="actions">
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
