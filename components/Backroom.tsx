import { formatEuros } from "@/lib/games/pawnshop/format";
import { texts } from "@/lib/games/pawnshop/texts";
import { Rain } from "./Scene";

const t = texts.backroom;

// El local visto desde detrás del mostrador. Lo comparten la trastienda y «Turno de noche».

/** Pared, puerta y escaparate a la calle. */
export function BackWall({ doorSign = t.doorSign, readable = false }: { doorSign?: string; readable?: boolean }) {
  return (
    <>
      <defs>
        <clipPath id="shopfront">
          <rect x="350" y="180" width="560" height="270" />
        </clipPath>
        <linearGradient id="back-light" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffdf94" stopOpacity=".34" />
          <stop offset="1" stopColor="#ffdf94" stopOpacity=".04" />
        </linearGradient>
      </defs>

      <rect width="1000" height="800" fill="#24483f" />
      {Array.from({ length: 13 }, (_, i) => (
        <rect key={i} x={i * 80} width="36" height="500" fill="#2a5248" />
      ))}
      <rect y="490" width="1000" height="110" fill="#1a352e" />
      <rect y="482" width="1000" height="10" fill="#6b3a22" />

      {/* Puerta de la calle */}
      <rect x="110" y="170" width="170" height="322" fill="#6b3a22" />
      <rect x="130" y="190" width="130" height="200" fill="#16283f" />
      <rect x="130" y="405" width="130" height="70" fill="#5a2d1a" />
      <circle cx="248" cy="418" r="7" fill="#d9a441" />
      <g className="door-sign">
        <path d="M168 250 L195 226 L222 250" fill="none" stroke="#efe0bd" strokeWidth="2.5" />
        <rect x="150" y="250" width="90" height="36" fill="#efe0bd" />
        <text x="195" y="274" className="sign small-sign">
          {doorSign}
        </text>
      </g>

      {/* Escaparate: el rótulo se lee al revés desde dentro, salvo con `readable` */}
      <rect x="350" y="180" width="560" height="270" fill="#16283f" />
      <path
        d="M350 450 V360 H420 V320 H500 V382 H590 V300 H680 V372 H770 V336 H840 V384 H910 V450 Z"
        fill="#0c1828"
      />
      <path
        d="M440 340 h12 v16 h-12 Z M612 322 h12 v16 h-12 Z M640 352 h12 v16 h-12 Z M792 356 h12 v16 h-12 Z"
        fill="#f0c766"
      />
      <g clipPath="url(#shopfront)">
        <Rain x={350} y={180} width={580} height={270} count={34} />
      </g>
      <text transform={`translate(630 270) scale(${readable ? 1 : -1} 1)`} className="shopfront reversed">
        {texts.scene.shopfront}
      </text>
      <rect x="350" y="180" width="560" height="270" fill="none" stroke="#6b3a22" strokeWidth="14" />
    </>
  );
}

export function BackCounter() {
  return (
    <>
      {/* El mostrador por dentro */}
      <rect y="566" width="1000" height="30" fill="#8a4b2a" />
      <rect y="566" width="1000" height="6" fill="#b86f42" />
      <rect y="596" width="1000" height="204" fill="#5a2d1a" />
      <rect x="80" y="620" width="200" height="180" fill="#2a1510" />
      <rect x="620" y="620" width="290" height="180" fill="#2a1510" />
    </>
  );
}

export function BackLamp() {
  return (
    <>
      {/* La misma lámpara de la tienda, vista desde el otro lado */}
      <path d="M396 172 L130 800 H830 L524 172 Z" fill="url(#back-light)" />
      <g className="lamp back-lamp">
        <path d="M460 0 V122" stroke="#12221c" strokeWidth="5" />
        <path d="M438 122 H482 L526 172 H394 Z" fill="#a23a4a" />
        <ellipse cx="460" cy="172" rx="66" ry="7" fill="#ffe9b0" />
      </g>
    </>
  );
}

/** La tienda vista desde detrás del mostrador, con Evaristo de espaldas. */
export function Backroom({ paid }: { paid: number }) {
  return (
    <svg
      className="scene-art backroom"
      viewBox="0 0 1000 800"
      preserveAspectRatio="xMidYMax slice"
      role="img"
      aria-label={t.description}
    >
      <BackWall />
      <BackCounter />

      {/* Cajón abierto con tu moneda */}
      <path d="M92 676 H268 L284 720 H76 Z" fill="#3d1c10" />
      <rect x="76" y="720" width="208" height="46" fill="#8a4b2a" />
      <rect x="160" y="737" width="40" height="10" rx="5" fill="#d9a441" />
      <ellipse cx="180" cy="702" rx="26" ry="10" fill="#d9a441" />
      <ellipse cx="180" cy="702" rx="17" ry="6.5" fill="#dfe3e0" />

      {/* La máquina que decide */}
      <path d="M880 700 C930 690 915 610 960 600" stroke="#16191b" strokeWidth="5" fill="none" />
      <rect x="640" y="636" width="240" height="142" rx="8" fill="#c8cdc6" />
      <rect x="654" y="650" width="212" height="106" rx="4" fill="#0f1f19" />
      <text x="668" y="682" className="screen">
        &gt; sell
      </text>
      <text x="668" y="710" className="screen">
        ok: {formatEuros(paid)}
      </text>
      <text x="668" y="738" className="screen">
        &gt; <tspan className="cursor">▮</tspan>
      </text>
      <circle cx="858" cy="767" r="4" fill="#1a7f4b" className="cursor" />

      {/* Evaristo de espaldas */}
      <g className="breath">
        <path d="M270 810 C262 640 300 560 400 530 H520 C620 560 658 640 650 810 Z" fill="#d8cfb8" />
        <path
          d="M322 810 C318 680 342 590 404 540 C430 556 490 556 516 540 C578 590 602 680 598 810 Z"
          fill="#7a2634"
        />
        <path d="M460 556 V810" stroke="#5f1c28" strokeWidth="4" />
        <path d="M384 700 H536" stroke="#54161f" strokeWidth="14" />
        <rect x="444" y="688" width="32" height="24" rx="3" fill="none" stroke="#d9a441" strokeWidth="5" />
        <path d="M424 480 H496 V540 C480 554 440 554 424 540 Z" fill="#c98d6d" />
        <path d="M412 524 C430 542 490 542 508 524 L518 544 C490 562 430 562 402 544 Z" fill="#efe8d6" />
        <path d="M300 600 C268 660 262 730 276 810" className="sleeve" />

        <g className="back-head">
          <ellipse cx="362" cy="396" rx="16" ry="26" fill="#c98d6d" />
          <ellipse cx="558" cy="396" rx="16" ry="26" fill="#c98d6d" />
          <path
            d="M366 370 C362 250 558 250 554 370 L548 430 C540 486 500 506 460 506 C420 506 380 486 372 430 Z"
            fill="#dca283"
          />
          <path
            d="M366 366 C362 400 366 440 378 462 C400 500 520 500 542 462 C554 440 558 400 554 366 C540 412 500 424 460 424 C420 424 380 412 366 366 Z"
            fill="#b9b8b0"
          />
          <path
            d="M392 440 C396 460 404 472 412 480 M436 446 C438 466 442 478 446 486 M484 446 C482 466 478 478 474 486 M528 440 C524 460 516 472 508 480"
            stroke="#97968e"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M372 384 L354 380 M548 384 L566 380"
            stroke="#c9973a"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M416 300 C428 288 446 283 458 284"
            stroke="#f3c9ae"
            strokeWidth="7"
            strokeLinecap="round"
            fill="none"
          />
        </g>

        <path d="M620 610 L676 520" className="sleeve" />
        <g className="scratch">
          <path d="M676 520 L590 392" className="sleeve" />
          <path d="M590 392 L556 342" className="wrist" />
          <ellipse cx="540" cy="318" rx="20" ry="27" transform="rotate(-38 540 318)" fill="#e3ab8c" />
          <path
            d="M530 300 L518 288 M538 294 L528 280 M548 292 L541 278"
            stroke="#e3ab8c"
            strokeWidth="10"
            strokeLinecap="round"
          />
        </g>
      </g>

      <BackLamp />
    </svg>
  );
}
