import { texts } from "@/lib/games/nightshift/texts";
import type { GoodsArt } from "@/lib/games/nightshift/art";
import { formatEuros } from "@/lib/games/pawnshop/format";
import { BackCounter, BackLamp, BackWall } from "./Backroom";
import { Register } from "./Scene";
import "./scene.css";
import "./nightscene.css";

export type NightMood = "idle" | "reading" | "listening" | "selling" | "refusing" | "won" | "lost";

interface Props {
  mood: NightMood;
  item: string;
  art: GoodsArt;
  price: number;
  note: string;
  /** Los que esperan en la calle y quién está dentro, si hay alguien. Sin esto, ya se han ido todos. */
  shift?: { total: number; inside: number | null };
  /** Lo que marca la caja al cobrar. */
  paid?: number;
}

const t = texts.scene;

// Los objetos se apoyan en (0, 0), el centro de su base.

function Gramophone() {
  return (
    <g>
      <path d="M-66 0 L-58 -52 H58 L66 0 Z" fill="#6b3a22" />
      <path d="M-58 -52 H58 L60 -42 H-60 Z" fill="#8a4b2a" />
      <rect x="-22" y="-32" width="44" height="18" rx="3" fill="#4b2a1c" />
      <ellipse cx="-6" cy="-54" rx="48" ry="9" fill="#16191b" />
      <ellipse cx="-6" cy="-55" rx="13" ry="3" fill="#a23a4a" />
      <path d="M48 -50 C70 -80 62 -112 28 -116" fill="none" stroke="#b57f2a" strokeWidth="9" strokeLinecap="round" />
      <path d="M34 -108 C10 -112 -4 -128 -16 -152 L40 -204 C46 -168 48 -138 34 -108 Z" fill="#c08d3a" />
      <ellipse cx="4" cy="-180" rx="58" ry="44" transform="rotate(-42 4 -180)" fill="#e9bd5c" />
      <ellipse cx="2" cy="-181" rx="45" ry="33" transform="rotate(-42 2 -181)" fill="#8f672a" />
      <ellipse cx="8" cy="-174" rx="21" ry="15" transform="rotate(-42 8 -174)" fill="#4a3310" />
      <path d="M66 -22 H84 V-34" fill="none" stroke="#d9a441" strokeWidth="5" strokeLinecap="round" />
    </g>
  );
}

function Accordion() {
  return (
    <g transform="rotate(-3)">
      <path d="M-46 -118 L-34 -108 L-22 -118 L-10 -108 L2 -118 L14 -108 L26 -118 L38 -108 V-10 L26 0 L14 -10 L2 0 L-10 -10 L-22 0 L-34 -10 L-46 0 Z" fill="#2b2622" />
      <path d="M-34 -108 V-10 M-10 -108 V-10 M14 -108 V-10" stroke="#d9a441" strokeWidth="4" />
      <path d="M-22 -114 V-4 M2 -114 V-4 M26 -114 V-4" stroke="#5b4a40" strokeWidth="3" />
      <rect x="-98" y="-124" width="54" height="126" rx="8" fill="#a23a4a" />
      <rect x="-92" y="-116" width="28" height="110" fill="#fbf5e6" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <path key={i} d={`M-92 ${-98 + i * 18} H-64`} stroke="#2b2622" strokeWidth="1.5" />
      ))}
      {[0, 1, 3, 4].map((i) => (
        <rect key={i} x="-92" y={-102 + i * 18} width="16" height="8" fill="#2b2622" />
      ))}
      <path d="M-56 -108 V-14" stroke="#f0c766" strokeWidth="4" strokeDasharray="9 7" />
      <rect x="36" y="-124" width="50" height="126" rx="8" fill="#a23a4a" />
      {Array.from({ length: 12 }, (_, i) => (
        <circle key={i} cx={49 + (i % 3) * 12} cy={-106 + Math.floor(i / 3) * 22} r="4" fill="#fbf5e6" />
      ))}
      <path d="M86 -108 C108 -84 108 -38 86 -14" fill="none" stroke="#4b2a1c" strokeWidth="7" />
    </g>
  );
}

function Clarinet() {
  return (
    <g>
      <path d="M-46 0 H46 L30 -14 H-30 Z" fill="#5c3220" />
      <path d="M0 -12 V-62" stroke="#5c3220" strokeWidth="8" />
      <g transform="translate(0 -14) rotate(14)">
        <path d="M-9 0 C-9 -26 -8 -34 -7 -44 H7 C8 -34 9 -26 9 0 C22 4 24 10 24 14 H-24 C-24 10 -22 4 -9 0 Z" fill="#16191b" />
        <path d="M-24 14 H24" stroke="#c8cdc6" strokeWidth="4" />
        <rect x="-7" y="-186" width="14" height="146" fill="#16191b" />
        <path d="M-6 -186 L-3 -214 H5 L6 -186 Z" fill="#2b2622" />
        <path d="M-9 -46 H9 M-9 -112 H9 M-9 -186 H9" stroke="#c8cdc6" strokeWidth="6" />
        {[-62, -78, -94, -128, -144, -160].map((y) => (
          <circle key={y} cx="0" cy={y} r="5" fill="#c8cdc6" />
        ))}
        <path d="M9 -62 L15 -92 M-9 -134 L-14 -162 M9 -150 L14 -174" stroke="#e8ebe6" strokeWidth="3.5" strokeLinecap="round" />
      </g>
    </g>
  );
}

const goods = { gramophone: Gramophone, accordion: Accordion, clarinet: Clarinet };

/** Peinados y gorros. Se reparten por orden de llegada, que es al azar: no delatan a nadie. */
const looks = [
  "M-42 44 C-46 -14 46 -14 42 44 C30 22 -30 22 -42 44 Z",
  "M-46 26 C-44 -16 40 -20 44 20 L74 30 H-46 Z",
  "M-44 40 C-52 -22 52 -22 44 40 C48 80 58 100 60 122 H-60 C-58 100 -48 80 -44 40 Z",
  "M-74 22 H-40 L-34 -28 C-20 -36 20 -36 34 -28 L40 22 H74 V32 H-74 Z",
  "M-42 44 C-46 0 -22 -8 -14 -10 C-26 -42 26 -42 14 -10 C22 -8 46 0 42 44 Z",
  "M-46 52 C-74 40 -62 6 -44 6 C-40 -24 -10 -28 0 -18 C12 -30 42 -22 44 6 C62 8 72 40 46 52 Z",
  "M-54 118 C-62 -34 62 -34 54 118 Z",
];

/** Una silueta. (0, 0) es la coronilla. */
export function Person({ index }: { index: number }) {
  return (
    <g className="person">
      <path d="M-98 330 C-100 190 -76 132 -24 116 V90 H24 V116 C76 132 100 190 98 330 Z" />
      <ellipse cy="50" rx="40" ry="50" />
      <path d={looks[index % looks.length]} />
    </g>
  );
}

/** La cola tras el escaparate. Avanza hacia la puerta según van entrando. */
function Queue({ total, inside }: { total: number; inside: number | null }) {
  const gone = inside === null ? 0 : inside + 1;
  return (
    <g clipPath="url(#queue)">
      <clipPath id="queue">
        <rect x="357" y="187" width="546" height="256" />
      </clipPath>
      {Array.from({ length: total }, (_, i) => (
        <g
          key={i}
          className="waiting"
          style={{ transform: `translateX(${384 + (i - gone) * 46}px)`, opacity: i < gone ? 0 : 1 }}
        >
          <g className="arrive" style={{ animationDelay: `${i * 0.12}s` }}>
            <g transform={`translate(0 ${336 + (i % 3) * 7}) scale(.4)`}>
              <Person index={i} />
            </g>
          </g>
        </g>
      ))}
    </g>
  );
}

/** Tu nota, pegada por dentro del mostrador. Los renglones crecen con lo escrito. */
export function PinnedNote({ note }: { note: string }) {
  const letters = note.trim().length;
  const lines = Math.min(7, Math.ceil(letters / 50));
  return (
    <g className="pinned" transform="translate(142 230) rotate(-4 242 410) scale(1.2)">
      <rect x="140" y="336" width="108" height="122" fill="#fbf3d9" />
      <path d="M140 458 H248 L234 446 H154 Z" fill="#d8cda9" opacity=".6" />
      <rect x="172" y="327" width="44" height="18" fill="#e9bd5c" opacity=".85" />
      <text x="194" y="362" className="note-name">{t.noteName}</text>
      {Array.from({ length: lines }, (_, i) => (
        <path
          key={i}
          d={`M152 ${378 + i * 11} q6 -5 12 0 t12 0 t12 0 t12 0${i === lines - 1 ? "" : " t12 0 t12 0"} t12 0`}
          className="scrawl"
        />
      ))}
    </g>
  );
}

/** Fermín a tres cuartos: mira hacia el mostrador, donde se ponen los clientes. */
export function Fermin() {
  return (
    <g className="breath">
      <path d="M284 830 C276 680 316 600 408 566 H514 C608 596 650 680 646 830 Z" fill="#efe8d6" />
      {/* El chaleco de su tío, varias tallas grande */}
      <path d="M306 830 C292 706 318 620 392 576 C396 624 410 668 428 700 L424 830 Z" fill="#7a2634" />
      <path d="M424 830 L428 700 C462 664 496 620 520 572 C606 614 642 706 628 830 Z" fill="#7a2634" />
      <path d="M392 576 C396 624 410 668 428 700 C462 664 496 620 520 572" fill="none" stroke="#54161f" strokeWidth="5" />
      <path d="M428 700 L424 830" stroke="#54161f" strokeWidth="4" />
      <circle cx="438" cy="728" r="6" fill="#d9a441" />
      <circle cx="437" cy="768" r="6" fill="#d9a441" />
      <g transform="rotate(4 546 712)">
        <rect x="494" y="690" width="104" height="42" rx="4" fill="#fbf5e6" />
        <rect x="494" y="690" width="104" height="11" fill="#1a7f4b" />
        <text x="546" y="724" className="sign badge">{t.badge}</text>
      </g>
      <path d="M424 500 H494 V574 C480 598 440 598 424 574 Z" fill="#c98d6d" />
      <path d="M416 556 L432 606 L456 584 Z M500 552 L496 608 L460 584 Z" fill="#fbf5e6" />
      <path d="M446 584 L468 582 L474 600 L462 660 L446 600 Z" fill="#2f6a5a" />

      <g className="f-head">
        <ellipse cx="545" cy="402" rx="19" ry="29" fill="#dca283" />
        <path d="M546 388 C556 394 556 410 546 418" fill="none" stroke="#b9775a" strokeWidth="4" strokeLinecap="round" />
        <path
          d="M362 366 C356 250 548 238 550 372 C551 430 526 484 484 512 C460 526 422 524 402 502 C376 474 364 424 362 366 Z"
          fill="#ecbc99"
        />
        <path d="M514 270 C540 296 550 332 550 372 C551 430 526 484 484 512 C470 520 456 523 442 522 C500 480 526 400 514 270 Z" fill="#d59d7b" opacity=".55" />
        <path
          d="M358 366 C334 268 398 206 474 214 C556 218 594 290 564 384 C552 380 548 364 544 344 C530 336 520 322 514 304 C482 326 424 330 388 312 C376 328 366 344 358 366 Z"
          fill="#5b3520"
        />
        <path d="M456 220 C446 190 466 172 490 176 C476 186 480 204 494 220 Z" fill="#5b3520" />
        <path d="M400 262 C424 240 456 234 484 240" fill="none" stroke="#7d4b2e" strokeWidth="7" strokeLinecap="round" />

        <g className="f-eyes">
          <ellipse cx="398" cy="392" rx="16" ry="20" fill="#fffaf0" />
          <ellipse cx="466" cy="392" rx="21" ry="21" fill="#fffaf0" />
          <g className="f-pupils">
            <circle cx="394" cy="394" r="9" fill="#2b2622" />
            <circle cx="459" cy="394" r="10" fill="#2b2622" />
            <circle cx="391" cy="390" r="3" fill="#fff" />
            <circle cx="456" cy="390" r="3.5" fill="#fff" />
          </g>
        </g>
        <path className="f-brow left" d="M380 356 C388 346 402 344 412 350" />
        <path className="f-brow right" d="M444 350 C456 340 476 342 488 352" />
        <path d="M424 398 C412 418 404 430 414 437 C424 442 434 440 440 434" fill="none" stroke="#b9775a" strokeWidth="5" strokeLinecap="round" />
        <ellipse cx="388" cy="438" rx="13" ry="8" fill="#e08d76" opacity=".5" />
        <ellipse cx="486" cy="440" rx="18" ry="10" fill="#e08d76" opacity=".5" />
        <path className="f-smile" d="M400 462 C416 482 448 482 468 456 C450 464 420 468 400 462 Z" />
        <path className="f-frown" d="M406 482 C418 464 446 462 462 476" />
      </g>

      {/* La mano, sobre el mostrador */}
      <path d="M334 640 C286 676 250 716 246 728 L228 624" className="sleeve" />
      <path d="M228 624 L224 598" className="wrist" />
      <ellipse cx="222" cy="582" rx="24" ry="20" fill="#ecbc99" />
      <path d="M210 572 L200 562 M218 566 L212 554" stroke="#ecbc99" strokeWidth="11" strokeLinecap="round" />
    </g>
  );
}

/** La tienda de noche, desde el lado de Fermín. */
export function NightScene({ mood, item, art, price, note, shift, paid }: Props) {
  const Item = goods[art];
  const inside = shift?.inside ?? null;
  const closed = mood === "idle" || mood === "won" || mood === "lost";
  const answered = mood === "selling" || mood === "refusing";
  return (
    <svg
      className="scene-art night-scene"
      data-mood={mood}
      viewBox="0 0 1000 800"
      preserveAspectRatio="xMidYMax slice"
      role="img"
      aria-label={t.description(item, formatEuros(price))}
    >
      <BackWall readable doorSign={closed ? undefined : t.open} />
      {shift && <Queue {...shift} />}
      {inside !== null && (
        <g key={inside} className="visitor" data-leaving={answered || undefined}>
          <g transform="translate(398 292)">
            <Person index={inside} />
          </g>
        </g>
      )}
      <BackCounter />

      <g key={`item-${inside}`} className="goods" data-sold={mood === "selling" || undefined}>
        <g transform="translate(262 586)">
          <ellipse cy="0" rx="92" ry="10" fill="#2a120a" opacity=".45" />
          <Item />
        </g>
      </g>
      <g className="price-tag">
        <path d="M352 578 L370 558 H474 V602 H370 Z" fill="#efe0bd" />
        <circle cx="370" cy="580" r="4" fill="#5a2d1a" />
        <text x="426" y="588" className="sign">{formatEuros(price)}</text>
      </g>

      <g transform="translate(322 -16)">
        <Register display={paid === undefined ? t.display : formatEuros(paid)} />
      </g>
      <PinnedNote note={note} />

      <g transform="translate(389 122) scale(.85)">
        <Fermin />
      </g>

      <BackLamp />
    </svg>
  );
}
