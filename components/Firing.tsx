"use client";

import { useEffect } from "react";
import { formatEuros } from "@/lib/games/pawnshop/format";
import { texts } from "@/lib/games/pawnshop/texts";
import { KeeperHead, Rain, Scene } from "./Scene";
import type { PublicNight } from "./Shop";
import { sound } from "./sound";
import { readingTime, useFinale } from "./useFinale";
import "./finale.css";

const t = texts.finale;
const speakers: Record<string, string> = { keeper: texts.keeper, paco: t.paco };

/** Evaristo de cuerpo entero, con sus cosas en una caja y la sombrilla de las vacaciones. */
function Leaver() {
  return (
    <g className="leaver">
      <g transform="translate(24 302) scale(.46)">
        <ellipse cx="440" cy="868" rx="150" ry="14" fill="#050b0a" opacity=".5" />
        <g className="leg">
          <path d="M404 640 V846" stroke="#2b2622" strokeWidth="56" />
          <path d="M432 866 H362 C362 842 384 838 432 838 Z" fill="#120e0c" />
        </g>
        <g className="leg other">
          <path d="M476 640 V846" stroke="#332d28" strokeWidth="56" />
          <path d="M448 866 H518 C518 842 496 838 448 838 Z" fill="#120e0c" />
        </g>
        <g className="stride">
          <path d="M318 670 C300 520 330 458 398 436 H482 C550 458 580 520 562 670 Z" fill="#d8cfb8" />
          <path d="M346 676 C340 540 362 474 402 438 L440 530 L478 438 C518 474 540 540 534 676 Z" fill="#7a2634" />
          <path d="M402 438 L440 530 L478 438 Z" fill="#efe8d6" />
          <path d="M414 400 H466 V440 C455 456 425 456 414 440 Z" fill="#bd8465" />
          <path d="M440 446 L408 430 V464 Z M440 446 L472 430 V464 Z" fill="#1d2f3d" />

          <path d="M548 640 L584 70" stroke="#efe0bd" strokeWidth="11" strokeLinecap="round" />
          <KeeperHead />
          <g className="parasol">
            <path d="M300 160 C330 20 470 -40 586 -36 C702 -32 820 60 832 200 Z" fill="#efe0bd" />
            <path d="M300 160 C330 20 470 -40 586 -36 C480 0 440 80 432 170 Z M586 -36 C620 20 620 100 604 184 L716 192 C722 100 670 10 586 -36 Z" fill="#c23b50" />
          </g>

          {/* La caja: un reloj, una planta y poco más */}
          <path d="M352 600 V500 L384 474 L416 500 V600 Z" fill="#5c3220" />
          <circle cx="384" cy="522" r="17" fill="#efe0bd" />
          <path d="M384 522 V511 M384 522 L392 526" stroke="#3b2a1a" strokeWidth="3" />
          <path d="M488 600 C470 560 452 548 444 516 C478 520 492 548 492 580 C500 536 516 520 536 512 C538 552 520 572 500 600 Z" fill="#5f9469" />
          <path d="M318 580 H562 V732 H318 Z" fill="#b98a55" />
          <path d="M318 580 H562 V600 H318 Z" fill="#8f6538" />
          <path d="M424 600 H456 V732 H424 Z" fill="#d4ab78" />
          <path d="M322 520 C274 580 272 650 316 690" className="sleeve" />
          <path d="M558 520 C606 580 608 650 564 690" className="sleeve" />
          <ellipse cx="334" cy="694" rx="27" ry="19" fill="#dca283" />
          <ellipse cx="546" cy="694" rx="27" ry="19" fill="#dca283" />
        </g>
      </g>
    </g>
  );
}

/** La tienda desde la acera, de noche y lloviendo. */
function Street({ shot }: { shot: string }) {
  return (
    <svg className="scene-art street" data-shot={shot} viewBox="0 0 1000 800" preserveAspectRatio="xMidYMax slice">
      <defs>
        <linearGradient id="street-light" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffdf94" stopOpacity=".42" />
          <stop offset="1" stopColor="#ffdf94" stopOpacity=".03" />
        </linearGradient>
      </defs>
      <rect width="1000" height="800" fill="#16283f" />
      <path d="M0 0 H1000 V690 H0 Z" fill="#33403f" />
      {[0, 1, 2, 3].map((i) => (
        <g key={i} transform={`translate(${70 + i * 240} 0)`}>
          <rect width="130" height="118" fill="#1a2a33" />
          <path d="M65 0 V118 M0 56 H130" stroke="#26302f" strokeWidth="8" />
          <rect x="-12" y="118" width="154" height="13" fill="#4b5a57" />
        </g>
      ))}
      <rect x="352" y="0" width="58" height="52" fill="#f0c766" opacity=".55" />

      {/* Fachada */}
      <rect x="90" y="180" width="820" height="510" fill="#1f4a3f" />
      <rect x="76" y="172" width="848" height="92" fill="#143229" />
      <rect x="76" y="258" width="848" height="9" fill="#d9a441" />
      <text x="500" y="243" className="shopfront street-name">
        {texts.scene.shopfront}
      </text>

      {/* Escaparate */}
      <rect x="140" y="300" width="460" height="290" fill="#0d1815" />
      <g className="lit">
        <rect x="140" y="300" width="460" height="290" fill="#d9a95a" />
        <path d="M330 300 L230 590 H520 L410 300 Z" fill="#ffe9b0" opacity=".6" />
        <path d="M150 420 H280 V430 H150 Z M470 400 H590 V410 H470 Z" fill="#6b3a22" />
        <path d="M176 420 V372 L194 356 L212 372 V420 Z M232 420 C216 396 228 380 236 376 H250 C258 380 270 396 254 420 Z M492 400 V356 H506 V400 Z M512 400 V348 H530 V400 Z M546 400 V370 H582 V400 Z" fill="#4b2a1c" />
        <rect x="140" y="536" width="460" height="54" fill="#6b3a22" />
      </g>
      <path d="M200 300 L150 590 M250 300 L200 590" stroke="#fff" strokeOpacity=".07" strokeWidth="22" />
      <rect x="140" y="300" width="460" height="290" fill="none" stroke="#6b3a22" strokeWidth="15" />
      <rect x="140" y="604" width="460" height="70" fill="none" stroke="#143229" strokeWidth="7" />
      <g className="wanted">
        <path d="M456 340 L502 312 L548 340" fill="none" stroke="#efe0bd" strokeWidth="3" />
        <rect x="412" y="340" width="180" height="186" fill="#efe0bd" />
        <rect x="420" y="348" width="164" height="170" fill="none" stroke="#a23a4a" strokeWidth="3" />
        {t.wanted.map((line, i) => (
          <text key={line} x="502" y={388 + i * 34 + (i > 1 ? 4 : 0)} className={i < 2 ? "sign big" : "sign"}>
            {line}
          </text>
        ))}
      </g>

      {/* Puerta */}
      <rect x="668" y="296" width="184" height="394" fill="#6b3a22" />
      <rect x="684" y="312" width="152" height="378" fill="#0d1815" />
      <rect x="684" y="312" width="152" height="378" fill="#d9a95a" className="lit" />
      <g className="door">
        <rect x="684" y="312" width="152" height="378" fill="#5a2d1a" />
        <rect x="702" y="332" width="116" height="200" fill="#16283f" />
        <rect x="702" y="552" width="116" height="116" fill="none" stroke="#743d23" strokeWidth="6" />
        <circle cx="816" cy="544" r="7" fill="#d9a441" />
      </g>

      {/* Acera, con la luz de la farola */}
      <rect y="690" width="1000" height="110" fill="#44504f" />
      <rect y="690" width="1000" height="7" fill="#5d6b68" />
      <path d="M0 770 H1000 V800 H0 Z" fill="#222c2c" />
      <path d="M200 697 L170 770 M450 697 L440 770 M700 697 L710 770 M930 697 L960 770" stroke="#36413f" strokeWidth="4" />
      <ellipse cx="260" cy="728" rx="250" ry="24" fill="#ffdf94" opacity=".18" />
      <path d="M84 130 L20 730 H620 L156 130 Z" fill="url(#street-light)" />
      <path d="M44 740 V120 C44 84 118 84 120 112" stroke="#0c1512" strokeWidth="13" fill="none" />
      <path d="M22 742 H66 L58 700 H30 Z" fill="#0c1512" />
      <path d="M84 132 L98 106 H142 L156 132 Z" fill="#0c1512" />
      <ellipse cx="120" cy="133" rx="34" ry="6" fill="#ffe9b0" />

      <Leaver />
      <Rain x={0} y={0} width={1040} height={800} count={54} />
    </svg>
  );
}

function Letter({ nights }: { nights: PublicNight[] }) {
  const total = nights.reduce((sum, { listPrice }) => sum + listPrice, 0);
  return (
    <div className="letter">
      <p>{t.intro}</p>
      <dl>
        {nights.map(({ id, item, listPrice }) => (
          <div key={id}>
            <dt>{item}</dt>
            <dd>{formatEuros(listPrice)}</dd>
          </div>
        ))}
        <div className="sum">
          <dt>{t.total}</dt>
          <dd>{formatEuros(total)}</dd>
        </div>
        <div className="sum">
          <dt>{t.till}</dt>
          <dd>{t.tillAmount}</dd>
        </div>
      </dl>
      <p className="signed">{t.signed}</p>
      <p className="postscript">{t.postscript}</p>
      <p className="stamped">{t.stamp}</p>
    </div>
  );
}

/** El final de «Por un euro»: a Evaristo le cuadran la caja. */
export function Firing({ nights, onBack }: { nights: PublicNight[]; onBack: () => void }) {
  const { step, ended, line, panel, heading, skip, again } = useFinale(t.lines);
  const { shot } = line;
  const outside = shot === "leaving" || shot === "sign";
  const talking = !ended && line.who === "keeper";
  const last = nights[nights.length - 1];

  useEffect(() => {
    sound.setPlace(outside ? "street" : "shop");
    if (shot === "ring") sound.phone();
    if (shot === "leaving") {
      sound.doorbell();
      sound.footsteps();
    }
    if (shot === "sign") sound.lightsOff();
  }, [shot, outside]);

  useEffect(() => {
    if (ended) {
      // Cuando el sello toca el papel: igual que en finale.css.
      const timer = setTimeout(() => sound.stamp(), 1150);
      return () => clearTimeout(timer);
    }
    const { who, text } = t.lines[step];
    if (!who) return;
    return sound.mumble(readingTime(text) - 1300, who === "paco" ? "paco" : "evaristo");
  }, [step, ended]);

  return (
    <main className="shop firing">
      <div className="stage" aria-hidden="true">
        <div className="shot" key={outside ? "street" : "shop"}>
          {outside ? (
            <Street shot={shot} />
          ) : (
            <Scene
              mood={shot === "ring" ? "thinking" : "idle"}
              talking={talking}
              item={last.item}
              price={last.listPrice}
              decor={{ item: "egg", phone: "counter" }}
            />
          )}
        </div>
      </div>
      <div className="panel" ref={panel}>
        {ended ? (
          <>
            <h1 ref={heading} tabIndex={-1}>
              {t.title}
            </h1>
            <Letter nights={nights} />
            <p className="the-end">{t.end}</p>
            <p>{t.invitation}</p>
            <div className="finale-actions">
              <a className="primary" href="/juegos/turno-de-noche">
                {t.nightshift}
              </a>
              <a href="/?ver=portada">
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
