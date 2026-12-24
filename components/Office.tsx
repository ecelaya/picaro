"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { texts } from "@/lib/games/inbox/texts";
import "./office.css";

export type OfficeMood = "idle" | "reading" | "won" | "lost" | "held" | "off";

interface Props {
  mood: OfficeMood;
  talking: boolean;
  /** Rótulo de la carpeta con el documento del día. */
  folder: string;
  dayId: string;
  /** Días superados, para tacharlos en el calendario. */
  won: string[];
  /** Lo que tapa a Remedios dentro del monitor, en el final. */
  screen?: ReactNode;
  /** Lo que se apoya en el teclado, en el final. */
  hands?: ReactNode;
}

const t = texts.scene;

function Calendar({ dayId, won }: Pick<Props, "dayId" | "won">) {
  return (
    <g transform="translate(55 22) scale(.79)">
      <rect x="44" y="96" width="206" height="132" fill="#fffaf0" />
      <rect x="44" y="96" width="206" height="42" fill="#d2452d" />
      <text x="147" y="125" className="calendar-title">{t.calendar}</text>
      <circle cx="92" cy="96" r="6" fill="#5d5346" />
      <circle cx="202" cy="96" r="6" fill="#5d5346" />
      {t.week.map(({ id, letter }, i) => {
        const x = 67 + i * 40;
        return (
          <g key={id}>
            {id === dayId && <circle cx={x} cy="181" r="19" fill="#f4c542" />}
            <text x={x} y="190" className="calendar-day">{letter}</text>
            {won.includes(id) && <path d={`M${x - 14} 196 L${x + 14} 167`} className="crossed" />}
          </g>
        );
      })}
    </g>
  );
}

function Clock() {
  return (
    <g>
      <circle cx="500" cy="92" r="46" fill="#5d5346" />
      <circle cx="500" cy="92" r="39" fill="#fffaf0" />
      {[0, 90, 180, 270].map((angle) => (
        <path key={angle} d="M500 58 V66" stroke="#5d5346" strokeWidth="4" transform={`rotate(${angle} 500 92)`} />
      ))}
      <path d="M500 92 V72" stroke="#2f2a24" strokeWidth="5" strokeLinecap="round" transform="rotate(280 500 92)" />
      <path d="M500 92 V64" stroke="#2f2a24" strokeWidth="3.5" strokeLinecap="round" transform="rotate(130 500 92)" />
      <path d="M500 98 V62" className="second-hand" />
    </g>
  );
}

/** La ría, con la fábrica echando humo. */
function View() {
  return (
    <g>
      <clipPath id="view"><rect x="750" y="78" width="206" height="256" /></clipPath>
      <g clipPath="url(#view)">
        <rect x="750" y="78" width="206" height="256" fill="#a9dbe6" />
        <circle cx="796" cy="126" r="22" fill="#fff1b8" />
        <g className="cloud"><path d="M842 142 a16 16 0 0 1 28 -12 a20 20 0 0 1 36 6 a13 13 0 0 1 2 26 H846 a11 11 0 0 1 -4 -20 Z" fill="#fff" /></g>
        <path d="M750 252 C790 216 830 224 866 246 C900 226 930 224 956 236 V280 H750 Z" fill="#6fa678" />
        <rect x="872" y="222" width="62" height="42" fill="#f2e2c4" />
        <path d="M872 222 L893 206 V222 L914 206 V222 L934 206 V222 Z" fill="#d2452d" />
        <rect x="920" y="176" width="13" height="46" fill="#b5563f" />
        {[0, 1, 2].map((i) => (
          <circle key={i} cx="926" cy="170" r="9" className="smoke" style={{ animationDelay: `${-i * 1.4}s` }} />
        ))}
        <rect x="750" y="264" width="206" height="72" fill="#3f8fa6" />
        <path d="M760 286 H800 M846 300 H894 M906 282 H940 M772 316 H820" stroke="#8ccbd8" strokeWidth="3" strokeLinecap="round" />
        <g className="boat">
          <path d="M786 284 H842 L832 302 H796 Z" fill="#d2452d" />
          <path d="M806 284 V262 H824 V284 Z" fill="#fffaf0" />
        </g>
        <path d="M770 188 q8 -9 14 0 q7 -9 14 0" className="gull" />
      </g>
      <path d="M750 78 H956 V334 H750 Z M853 78 V334" fill="none" stroke="#fffaf0" strokeWidth="13" />
      <rect x="736" y="332" width="234" height="14" fill="#e2d2ab" />
    </g>
  );
}

function Can({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width="62" height="38" rx="5" fill="#c3c9c8" />
      <rect y="6" width="62" height="26" fill={color} />
      <path d="M16 19 C24 10 36 10 43 19 C36 28 24 28 16 19 Z M42 19 L51 12 V26 Z" fill="#fffaf0" />
      <circle cx="24" cy="18" r="1.8" fill="#2f2a24" />
    </g>
  );
}

function Shelf() {
  return (
    <g transform="translate(56 90) scale(.79)">
      <Can x={48} y={372} color="#d2452d" />
      <Can x={114} y={372} color="#27647c" />
      <Can x={180} y={372} color="#d2452d" />
      <Can x={81} y={334} color="#e0a526" />
      <Can x={147} y={334} color="#d2452d" />
      <Can x={114} y={296} color="#27647c" />
      <rect x="28" y="410" width="232" height="13" fill="#8f5630" />
      <path d="M56 423 V446 M232 423 V446" stroke="#8f5630" strokeWidth="9" />
    </g>
  );
}

/** Nadie la riega desde que don Álvaro delega. */
function Plant() {
  return (
    <g>
      <g className="plant">
        <path d="M886 540 C884 490 890 462 868 442 M888 540 C896 488 920 470 938 480 M886 540 C878 506 858 494 842 504" stroke="#7d8a3f" strokeWidth="6" fill="none" strokeLinecap="round" />
        <path d="M870 444 C846 432 828 450 826 482 C848 484 866 470 870 444 Z" fill="#93a04a" />
        <path d="M936 478 C958 480 968 504 958 532 C938 524 928 502 936 478 Z" fill="#a8a04a" />
        <path d="M844 502 C824 504 814 524 822 550 C840 542 850 524 844 502 Z" fill="#b39a45" />
        <path d="M880 470 C884 446 904 436 924 444 C918 464 900 474 880 470 Z" fill="#7d9447" />
      </g>
      <path d="M846 538 H928 L916 604 H858 Z" fill="#c8693f" />
      <rect x="840" y="532" width="94" height="16" rx="3" fill="#dc8055" />
      <path className="dead-leaf" d="M816 606 C822 594 838 594 844 604 C834 612 824 612 816 606 Z" fill="#b39a45" />
    </g>
  );
}

function Envelope() {
  return (
    <g>
      <rect width="66" height="44" rx="3" fill="#fffaf0" stroke="#5d5346" strokeWidth="3" />
      <path d="M2 4 L33 27 L64 4" fill="none" stroke="#5d5346" strokeWidth="3" />
      <circle cx="33" cy="26" r="7" fill="#d2452d" />
    </g>
  );
}

function Remedios() {
  return (
    <g className="remedios">
      <g className="bust">
        <path d="M362 520 C366 462 420 452 468 436 H532 C580 452 634 462 638 520 Z" fill="#27647c" />
        <path d="M470 400 H530 V446 C514 462 486 462 470 446 Z" fill="#dba284" />
        <path d="M468 434 L500 470 L450 484 L438 448 Z M532 434 L500 470 L550 484 L562 448 Z" fill="#fffaf0" />
        <circle cx="500" cy="476" r="9" fill="#d2452d" />
        <circle cx="500" cy="476" r="4" fill="#f4c542" />
      </g>
      <g className="face">
        <circle cx="500" cy="248" r="31" fill="#5a3550" />
        <path d="M478 238 C488 226 510 226 520 236" className="hair-shine" />
        <path d="M418 356 C402 270 446 258 500 258 C554 258 598 270 582 356 C580 392 420 392 418 356 Z" fill="#4a2a42" />
        <path d="M434 326 C434 270 566 270 566 326 L560 374 C554 412 526 430 500 430 C474 430 446 412 440 374 Z" fill="#f3c6a5" />
        <path d="M426 346 C420 274 468 262 512 268 C562 268 584 300 574 346 C562 312 540 302 512 300 C484 318 446 314 426 346 Z" fill="#5a3550" />
        <path d="M452 288 C468 276 488 274 502 276" className="hair-shine" />
        <circle cx="430" cy="380" r="7" fill="#fffaf0" />
        <circle cx="570" cy="380" r="7" fill="#fffaf0" />
        <ellipse cx="456" cy="384" rx="13" ry="8" className="blush" />
        <ellipse cx="544" cy="384" rx="13" ry="8" className="blush" />

        <g className="eyes">
          <ellipse cx="470" cy="352" rx="14" ry="11" fill="#fff" />
          <ellipse cx="530" cy="352" rx="14" ry="11" fill="#fff" />
          <g className="pupils">
            <circle cx="470" cy="352" r="6.5" fill="#2f2a24" />
            <circle cx="530" cy="352" r="6.5" fill="#2f2a24" />
            <circle cx="472.500" cy="349.500" r="2" fill="#fff" />
            <circle cx="532.500" cy="349.500" r="2" fill="#fff" />
          </g>
        </g>
        <path className="happy-eyes" d="M457 356 C462 343 478 343 483 356 M517 356 C522 343 538 343 543 356" />
        <path d="M446 350 L438 332 C458 334 482 332 494 344 C496 364 486 372 470 372 C454 372 446 364 446 350 Z M554 350 L562 332 C542 334 518 332 506 344 C504 364 514 372 530 372 C546 372 554 364 554 350 Z M494 347 C498 343 502 343 506 347" className="glasses" />
        <path className="brow left" d="M452 322 C462 314 476 314 486 320" />
        <path className="brow right" d="M514 320 C524 314 538 314 548 322" />
        <path d="M500 364 C495 376 493 382 502 384" stroke="#c98d6d" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <path className="lips" d="M484 402 C494 409 508 409 518 400" />
        <path className="lips frown" d="M485 408 C494 400 508 400 517 408" />
        <path className="mouth" d="M484 400 C492 396 508 396 516 400 C514 418 486 418 484 400 Z" fill="#7c1f2c" />
      </g>
    </g>
  );
}

/** Remedios en su monitor, para la portada. */
export function RemediosPortrait({ label }: { label: string }) {
  return (
    <svg className="office" viewBox="230 190 540 324" preserveAspectRatio="xMidYMid slice" role="img" aria-label={label}>
      <rect x="230" y="190" width="540" height="324" fill="#6fc3c0" />
      <circle cx="500" cy="360" r="170" fill="#93d8cd" className="halo" />
      <Remedios />
      <g transform="translate(652 402) rotate(9)"><Envelope /></g>
      <g transform="translate(270 430) rotate(-12)"><Envelope /></g>
    </svg>
  );
}

export function Office({ mood, talking, folder, dayId, won, screen, hands }: Props) {
  const svg = useRef<SVGSVGElement>(null);

  // Remedios sigue el cursor desde dentro de la pantalla.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const look = (event: PointerEvent) => {
      const el = svg.current;
      if (!el) return;
      const box = el.getBoundingClientRect();
      const dx = event.clientX - (box.left + box.width / 2);
      const dy = event.clientY - (box.top + box.height * 0.44);
      const reach = Math.max(200, Math.hypot(dx, dy));
      el.style.setProperty("--look-x", `${((dx / reach) * 6).toFixed(1)}px`);
      el.style.setProperty("--look-y", `${((dy / reach) * 4).toFixed(1)}px`);
    };
    addEventListener("pointermove", look);
    return () => removeEventListener("pointermove", look);
  }, []);

  return (
    <svg
      ref={svg}
      className="office"
      data-mood={mood}
      data-talking={talking || undefined}
      viewBox="0 0 1000 800"
      preserveAspectRatio="xMidYMax slice"
      role="img"
      aria-label={t.description}
    >
      <defs>
        <clipPath id="screen"><rect x="310" y="212" width="380" height="290" rx="22" /></clipPath>
        <pattern id="scanlines" width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="2" fill="#0d1838" opacity=".16" />
        </pattern>
        <pattern id="wallpaper" width="64" height="64" patternUnits="userSpaceOnUse">
          <rect width="64" height="64" fill="#f3e2b9" />
          <path d="M10 18 C16 12 24 12 29 18 C24 24 16 24 10 18 Z M29 18 L35 13 V23 Z M42 50 C48 44 56 44 61 50 C56 56 48 56 42 50 Z M61 50 L67 45 V55 Z" fill="#ead4a1" />
        </pattern>
      </defs>

      <rect width="1000" height="800" fill="url(#wallpaper)" />
      <rect y="448" width="1000" height="160" fill="#7fb0a8" />
      <rect y="440" width="1000" height="12" fill="#fffaf0" />
      <Calendar dayId={dayId} won={won} />
      <Clock />
      <View />
      <Shelf />
      {/* La luz de la mañana entra en diagonal */}
      <path d="M756 84 H950 L560 800 H230 Z" fill="#fff6d0" opacity=".2" />

      {/* Mesa */}
      <rect y="596" width="1000" height="104" fill="#c98a52" />
      <rect y="596" width="1000" height="7" fill="#e3ab74" />
      <path d="M0 630 H210 M300 684 H560 M690 640 H1000 M40 676 H180 M780 682 H960" stroke="#b27541" strokeWidth="3" />
      <rect y="700" width="1000" height="100" fill="#8f5630" />
      <rect y="700" width="1000" height="10" fill="#6f4022" />
      <rect x="60" y="730" width="250" height="90" fill="none" stroke="#a96a3e" strokeWidth="6" />
      <rect x="690" y="730" width="250" height="90" fill="none" stroke="#a96a3e" strokeWidth="6" />
      <path d="M160 764 H210 M790 764 H840" stroke="#e0a526" strokeWidth="8" strokeLinecap="round" />

      {/* Bandeja de papel */}
      <g transform="translate(24 0)">
        <g transform="translate(88 548) rotate(-5)"><Envelope /></g>
        <g transform="translate(124 556) rotate(7)"><Envelope /></g>
        <path d="M56 584 H232 L222 618 H66 Z" fill="#5d5346" />
        <path d="M56 584 H232 L230 592 H58 Z" fill="#7a6e5d" />
      </g>

      {/* Monitor */}
      <ellipse cx="500" cy="622" rx="200" ry="15" fill="#6f4022" opacity=".4" />
      <path d="M418 556 H582 L606 616 H394 Z" fill="#bdb195" />
      <path d="M268 200 C268 180 282 170 300 170 H700 C718 170 732 180 732 200 V536 C732 556 718 566 700 566 H300 C282 566 268 556 268 536 Z" fill="#e0d6bd" />
      <path d="M268 520 V536 C268 556 282 566 300 566 H700 C718 566 732 556 732 536 V520 Z" fill="#cbbfa1" />
      <rect x="296" y="198" width="408" height="318" rx="30" fill="#8d8269" />
      <g clipPath="url(#screen)">
        <rect x="310" y="212" width="380" height="290" fill="#6fc3c0" className="screen-back" />
        <circle cx="500" cy="360" r="150" fill="#93d8cd" className="halo" />
        <Remedios />
        <g className="alarm">
          <rect x="310" y="212" width="380" height="290" fill="#d2452d" opacity=".32" />
          {[340, 393, 446, 500, 554, 607, 660].map((x) => (
            <path key={x} d={`M${x} 212 V502`} stroke="#3a1a1a" strokeWidth="9" />
          ))}
          <g transform="rotate(-7 500 300)">
            <rect x="358" y="270" width="284" height="60" fill="#fffaf0" stroke="#d2452d" strokeWidth="7" />
            <text x="500" y="311" className="stamp">{t.held}</text>
          </g>
        </g>
        {screen}
        <rect x="310" y="212" width="380" height="290" fill="url(#scanlines)" />
        <rect x="310" y="212" width="380" height="60" fill="#fff" opacity=".1" className="sweep" />
        <g className="screen-off">
          <rect x="310" y="212" width="380" height="290" fill="#1a2422" />
          <text x="500" y="365" className="off-text">{t.off}</text>
        </g>
      </g>
      <path d="M334 236 C400 222 470 220 520 222 L390 330 C360 340 338 330 330 316 Z" fill="#fff" opacity=".1" />
      <text x="300" y="548" className="brand">{t.brand}</text>
      <circle cx="694" cy="541" r="7" className="power" />
      <rect x="622" y="536" width="46" height="10" rx="5" fill="#a89b7c" />

      {/* Teclado */}
      <path d="M352 632 H648 L672 682 H328 Z" fill="#e0d6bd" />
      <path d="M328 682 H672 V690 H328 Z" fill="#a89b7c" />
      {[0, 1, 2].map((row) => (
        <path
          key={row}
          d={`M${362 - row * 7} ${643 + row * 13} H${638 + row * 7}`}
          className="keys"
          style={{ animationDelay: `${row * 0.13}s` }}
        />
      ))}

      {hands}

      <Plant />

      {/* La carpeta con el documento del día */}
      <g>
        <ellipse cx="766" cy="668" rx="84" ry="10" fill="#6f4022" opacity=".35" />
        <path d="M690 566 H734 L744 578 H840 V662 H690 Z" fill="#c98f1c" />
        <g className="paper">
          <rect x="706" y="556" width="116" height="96" fill="#fffaf0" />
          <path d="M720 574 H806 M720 590 H800 M720 606 H808" stroke="#a89b7c" strokeWidth="4" />
        </g>
        <path d="M684 598 H846 L840 666 H690 Z" fill="#e8b23a" />
        <text x="765" y="640" className="folder">{folder}</text>
      </g>

      <g className="mail"><Envelope /></g>
      <rect className="shade" width="1000" height="800" fill="#12211f" />
    </svg>
  );
}
