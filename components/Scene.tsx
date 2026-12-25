"use client";

import { useEffect, useRef } from "react";
import { formatEuros } from "@/lib/games/pawnshop/format";
import { texts } from "@/lib/games/pawnshop/texts";
import type { Decor } from "@/lib/games/pawnshop/nights/types";
import "./scene.css";

export type Mood = "outside" | "idle" | "thinking" | "away" | "won" | "lost";

interface Props {
  mood: Mood;
  talking: boolean;
  item: string;
  price: number;
  decor: Decor;
  /** Cartel colgado en el escaparate cuando no se puede entrar. */
  closedSign?: string[];
}

const t = texts.scene;

function Watch() {
  return (
    <g>
      <path d="M632 602 L648 560 H692 L708 602 Z" fill="#3b1d16" />
      <path d="M670 470 C700 440 745 455 742 500 C740 540 760 585 730 606" className="chain" />
      <circle cx="670" cy="482" r="9" fill="none" stroke="#d9a441" strokeWidth="5" />
      <rect x="663" y="487" width="14" height="14" fill="#b57f2a" />
      <circle cx="670" cy="545" r="47" fill="#b57f2a" />
      <circle cx="670" cy="545" r="42" fill="#e9bd5c" />
      <circle cx="670" cy="545" r="35" fill="#f6ecd2" />
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d="M670 514 V520" stroke="#3b2a1a" strokeWidth="2.5" transform={`rotate(${i * 30} 670 545)`} />
      ))}
      <path d="M670 545 V526" className="hand" transform="rotate(305 670 545)" />
      <path d="M670 545 V518" className="hand" transform="rotate(48 670 545)" />
      <path d="M670 552 V516" className="second-hand" />
      <circle cx="670" cy="545" r="3.5" fill="#3b2a1a" />
    </g>
  );
}

function Ring() {
  return (
    <g>
      <path d="M612 560 L624 484 H716 L728 560 Z" fill="#6e1f2d" />
      <path d="M624 552 L633 494 H707 L716 552 Z" fill="#a23a4a" />
      <circle cx="670" cy="548" r="25" fill="none" stroke="#b57f2a" strokeWidth="9" />
      <circle cx="670" cy="548" r="25" fill="none" stroke="#f0c766" strokeWidth="5" />
      <path d="M650 506 L660 495 H680 L690 506 L670 531 Z" fill="#1f9d6b" />
      <path d="M660 495 L664 506 H676 L680 495 Z" fill="#7fe0b4" />
      <path d="M650 506 H690 L670 531 Z" fill="#157a52" opacity=".5" />
      <path d="M606 560 H734 V604 H606 Z" fill="#541522" />
      <path d="M606 560 H734 V568 H606 Z" fill="#c25a6a" />
      <path d="M700 478 L704 490 L716 494 L704 498 L700 510 L696 498 L684 494 L696 490 Z" className="sparkle" />
    </g>
  );
}

function Violin() {
  return (
    <g>
      <path d="M612 604 L636 396" stroke="#5c3220" strokeWidth="5" strokeLinecap="round" />
      <path d="M619 598 L642 402" stroke="#efe0bd" strokeWidth="2" />
      <g transform="rotate(7 670 604)">
        <path
          d="M670 474 C702 474 714 494 705 513 C699 526 699 534 708 545 C724 568 712 604 670 604 C628 604 616 568 632 545 C641 534 641 526 635 513 C626 494 638 474 670 474 Z"
          fill="#a4502a"
        />
        <path d="M670 482 C694 482 703 497 697 511 C690 528 690 536 699 549 C711 570 700 596 670 596 Z" fill="#8a3d1e" opacity=".6" />
        <path d="M648 526 C642 536 654 544 648 556 M692 526 C698 536 686 544 692 556" className="f-hole" />
        <path d="M664 398 H676 L679 528 H661 Z" fill="#2a1510" />
        <path d="M661 566 H679 L675 596 H665 Z" fill="#2a1510" />
        <path d="M656 552 H684" stroke="#efe0bd" strokeWidth="5" />
        <path d="M667 400 V568 M673 400 V568" stroke="#efe0bd" strokeWidth="1" />
        <path d="M655 398 H685 M656 410 H684" stroke="#2a1510" strokeWidth="5" strokeLinecap="round" />
        <circle cx="670" cy="386" r="10" fill="#5c3220" />
        <circle cx="670" cy="386" r="4" fill="#a4502a" />
      </g>
    </g>
  );
}

function Painting() {
  return (
    <g>
      <path d="M612 606 L640 452 M728 606 L700 452" stroke="#5c3220" strokeWidth="8" strokeLinecap="round" />
      <rect x="600" y="440" width="140" height="154" fill="#b57f2a" />
      <rect x="607" y="447" width="126" height="140" fill="#e9bd5c" />
      <rect x="614" y="454" width="112" height="126" fill="#1d1a16" />
      <path d="M630 580 C632 548 650 538 670 538 C690 538 708 548 710 580 Z" fill="#39302a" />
      <path d="M641 497 C636 462 704 462 699 497 L704 528 C690 520 650 520 636 528 Z" fill="#f2ead6" />
      <ellipse cx="670" cy="505" rx="18" ry="23" fill="#e2b493" />
      <path d="M646 540 C654 528 686 528 694 540 C686 552 654 552 646 540 Z" fill="#fbf5e6" />
      <path d="M661 503 H666 M674 503 H679" stroke="#2b2622" strokeWidth="3" strokeLinecap="round" />
      <path d="M665 517 C668 519 672 519 675 516" stroke="#a23a4a" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <circle cx="670" cy="558" r="5" fill="#d9a441" />
      <path d="M604 594 H736" stroke="#5c3220" strokeWidth="9" />
    </g>
  );
}

function Egg() {
  return (
    <g>
      <path d="M640 606 H700 L690 590 H650 Z" fill="#b57f2a" />
      <path d="M632 572 C636 594 704 594 708 572" fill="none" stroke="#d9a441" strokeWidth="6" />
      <path d="M670 452 C706 452 726 508 726 536 C726 570 702 588 670 588 C638 588 614 570 614 536 C614 508 634 452 670 452 Z" fill="#2b6a8f" />
      <path d="M690 460 C712 480 726 512 726 536 C726 570 702 588 670 588 C700 572 716 520 690 460 Z" fill="#1d4a66" />
      <path d="M616 520 C640 532 700 532 724 520 M615 548 C640 562 700 562 725 548" className="egg-band" />
      <path d="M632 488 L652 526 L670 474 L688 526 L708 488" className="egg-band thin" />
      {[634, 658, 682, 706].map((x) => (
        <circle key={x} cx={x} cy="541" r="5.5" fill="#c23b50" />
      ))}
      <path d="M660 456 L670 438 L680 456 Z" fill="#f0c766" />
      <path d="M644 478 C638 492 634 502 632 514" stroke="#a8d4e6" strokeWidth="5" strokeLinecap="round" fill="none" />
      <path d="M700 478 L704 490 L716 494 L704 498 L700 510 L696 498 L684 494 L696 490 Z" className="sparkle" />
    </g>
  );
}

function Phone() {
  return (
    <g>
      <path d="M180 610 L198 556 H278 L296 610 Z" fill="#1d1a16" />
      <circle cx="238" cy="581" r="20" fill="#efe0bd" />
      <circle cx="238" cy="581" r="8" fill="#a23a4a" />
      <g className="handset">
        <path d="M184 552 C186 520 290 520 292 552 L270 554 C264 542 212 542 206 554 Z" fill="#2b2622" />
      </g>
    </g>
  );
}

const items = { watch: Watch, violin: Violin, ring: Ring, painting: Painting, egg: Egg };

export function Register({ display = "1,00" }: { display?: string }) {
  return (
    <g className="register">
      <rect x="196" y="452" width="92" height="42" rx="5" fill="#7d5a21" />
      <rect x="203" y="458" width="78" height="30" fill="#12221c" />
      <text x="242" y="481" className="display">{display}</text>
      <path d="M176 560 L194 494 H290 L308 560 Z" fill="#c08d3a" />
      {[0, 1, 2].map((row) =>
        [0, 1, 2, 3].map((col) => (
          <circle key={`${row}${col}`} cx={212 + col * 20 - row * 1.5} cy={508 + row * 18} r="6.5" fill="#f6ecd2" />
        )),
      )}
      <path d="M306 540 V480" stroke="#7d5a21" strokeWidth="7" strokeLinecap="round" />
      <circle cx="306" cy="476" r="9" fill="#a23a4a" />
      <rect x="168" y="560" width="148" height="50" rx="3" fill="#8f672a" />
      <g className="drawer">
        <rect x="178" y="572" width="128" height="30" rx="2" fill="#6b4a1b" />
        <rect x="228" y="583" width="28" height="7" rx="3" fill="#f0c766" />
      </g>
    </g>
  );
}

function Shelf() {
  return (
    <g>
      {/* Jarrón, reloj de péndulo, cámara y libros */}
      <path d="M622 292 C600 262 612 236 630 228 V212 H650 V228 C668 236 680 262 658 292 Z" fill="#3f6f86" />
      <path d="M609 262 C625 270 655 270 671 262" stroke="#a8c9d4" strokeWidth="4" fill="none" />
      <path d="M700 292 V210 L732 184 L764 210 V292 Z" fill="#5c3220" />
      <circle cx="732" cy="222" r="18" fill="#efe0bd" />
      <path d="M732 222 V210 M732 222 L741 226" stroke="#3b2a1a" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="716" y="246" width="32" height="42" fill="#2a1510" />
      <g className="pendulum">
        <path d="M732 246 V274" stroke="#d9a441" strokeWidth="2.5" />
        <circle cx="732" cy="276" r="6" fill="#f0c766" />
      </g>
      <rect x="792" y="248" width="76" height="44" rx="5" fill="#2b2622" />
      <rect x="814" y="238" width="30" height="12" fill="#2b2622" />
      <circle cx="830" cy="270" r="16" fill="#7e8a8a" />
      <circle cx="830" cy="270" r="10" fill="#20353c" />
      <path d="M892 292 V222 H908 V292 Z M928 292 V230 H946 V292 Z" fill="#a23a4a" />
      <path d="M908 292 V212 H928 V292 Z" fill="#c08d3a" />
      <path d="M948 292 L966 226 L982 230 L966 292 Z" fill="#3f6f86" />
      <rect x="586" y="292" width="414" height="14" fill="#6b3a22" />
      <rect x="586" y="306" width="414" height="8" fill="#0d1f1a" opacity=".5" />
    </g>
  );
}

export function Rain({ x, y, width, height, count }: { x: number; y: number; width: number; height: number; count: number }) {
  // Reparto fijo, sin azar: el servidor y el navegador deben pintar lo mismo.
  return Array.from({ length: count }, (_, i) => {
    const left = x + ((i * 61.8) % 100) * (width / 100);
    return (
      <path
        key={i}
        d={`M${left.toFixed(1)} ${y - 40} l-6 34`}
        className="drop"
        style={{
          ["--fall" as string]: `${height + 60}px`,
          animationDelay: `${-((i * 0.37) % 1.4).toFixed(2)}s`,
          animationDuration: `${(0.9 + (i % 5) * 0.12).toFixed(2)}s`,
        }}
      />
    );
  });
}

/** La cabeza de Evaristo. Va dentro de un `.scene-art` de 1000 × 800, que le da los gestos. */
export function KeeperHead() {
  return (
    <g className="head">
      <ellipse cx="357" cy="314" rx="15" ry="23" fill="#c98d6d" />
      <ellipse cx="523" cy="314" rx="15" ry="23" fill="#c98d6d" />
      <path d="M360 280 C356 180 524 180 520 280 L516 345 C512 396 476 425 440 425 C404 425 368 396 364 345 Z" fill="#dca283" />
      <path d="M440 205 C524 200 522 260 520 280 L516 345 C512 396 476 425 440 425 C490 400 500 340 494 280 C490 240 475 215 440 205 Z" fill="#c98d6d" opacity=".5" />
      <path d="M366 300 C340 286 340 226 384 212 C370 240 374 270 366 300 Z M514 300 C540 286 540 226 496 212 C510 240 506 270 514 300 Z" fill="#b9b8b0" />
      <path d="M408 236 C428 230 452 230 472 236 M402 250 C426 243 454 243 478 250" className="wrinkle" />
      <path d="M404 222 C410 212 424 207 434 208" stroke="#f3c9ae" strokeWidth="6" strokeLinecap="round" fill="none" />

      <g className="eyes">
        <ellipse cx="408" cy="308" rx="15" ry="10" fill="#fbf5e6" />
        <ellipse cx="472" cy="308" rx="15" ry="10" fill="#fbf5e6" />
        <g className="pupils">
          <circle cx="408" cy="308" r="6.5" fill="#2b2622" />
          <circle cx="472" cy="308" r="6.5" fill="#2b2622" />
        </g>
      </g>
      <path className="lids" d="M392 304 C398 294 418 294 424 304 Z M456 304 C462 294 482 294 488 304 Z" fill="#c98d6d" />
      <g fill="#fff" fillOpacity=".1" stroke="#c9973a" strokeWidth="4.5">
        <circle cx="408" cy="308" r="27" />
        <circle cx="472" cy="308" r="27" />
        <path d="M435 304 C438 299 442 299 445 304 M381 304 L362 298 M499 304 L518 298" fill="none" />
      </g>
      <path className="brow left" d="M382 278 C396 264 416 264 430 276" />
      <path className="brow right" d="M450 276 C464 264 484 264 498 278" />
      <path d="M432 318 C428 338 414 350 424 360 C434 368 448 368 456 360 C466 350 452 338 448 318 Z" fill="#c67f60" />
      <path className="mouth" d="M418 390 C430 384 450 384 462 390 C456 410 424 410 418 390 Z" fill="#4a1a18" />
      <path className="moustache" d="M440 364 C420 350 382 362 366 396 C392 402 422 398 440 382 C458 398 488 402 514 396 C498 362 460 350 440 364 Z" fill="#d4d2c8" />
    </g>
  );
}

/** La sombrilla de las vacaciones de Evaristo. `finale.css` la abre y la cierra. */
export function Parasol() {
  return (
    <g className="parasol">
      <path d="M300 160 C330 20 470 -40 586 -36 C702 -32 820 60 832 200 Z" fill="#efe0bd" />
      <path d="M300 160 C330 20 470 -40 586 -36 C480 0 440 80 432 170 Z M586 -36 C620 20 620 100 604 184 L716 192 C722 100 670 10 586 -36 Z" fill="#c23b50" />
    </g>
  );
}

export function Scene({ mood, talking, item, price, decor, closedSign }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const Item = items[decor.item];

  // Evaristo sigue el cursor con la mirada.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const look = (event: PointerEvent) => {
      const el = svg.current;
      if (!el) return;
      const box = el.getBoundingClientRect();
      const dx = event.clientX - (box.left + box.width * 0.44);
      const dy = event.clientY - (box.top + box.height * 0.35);
      const reach = Math.hypot(dx, dy) || 1;
      const strength = Math.min(1, reach / 200);
      el.style.setProperty("--look-x", `${((dx / reach) * 7 * strength).toFixed(1)}px`);
      el.style.setProperty("--look-y", `${((dy / reach) * 4 * strength).toFixed(1)}px`);
    };
    addEventListener("pointermove", look);
    return () => removeEventListener("pointermove", look);
  }, []);

  return (
    <svg
      ref={svg}
      className="scene-art"
      data-mood={mood}
      data-talking={talking || undefined}
      data-closed={closedSign ? true : undefined}
      viewBox="0 0 1000 800"
      preserveAspectRatio="xMidYMax slice"
      role="img"
      aria-label={t.description(item, formatEuros(price))}
    >
      <defs>
        <linearGradient id="light" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffdf94" stopOpacity=".34" />
          <stop offset="1" stopColor="#ffdf94" stopOpacity=".04" />
        </linearGradient>
        <clipPath id="pane"><rect x="50" y="150" width="190" height="240" /></clipPath>
      </defs>

      <g className="room">
        <rect width="1000" height="800" fill="#24483f" />
        {Array.from({ length: 13 }, (_, i) => (
          <rect key={i} x={i * 80} width="36" height="470" fill="#2a5248" />
        ))}
        <rect y="462" width="1000" height="140" fill="#1a352e" />
        <rect y="456" width="1000" height="9" fill="#6b3a22" />

        {/* Ventana a la calle */}
        <rect x="50" y="150" width="190" height="240" fill="#16283f" />
        <path d="M50 390 V318 H92 V290 H136 V332 H176 V276 H240 V390 Z" fill="#0c1828" />
        <path d="M104 304 h9 v12 h-9 Z M194 294 h9 v12 h-9 Z M212 320 h9 v12 h-9 Z" fill="#f0c766" />
        <g clipPath="url(#pane)"><Rain x={50} y={150} width={200} height={240} count={16} /></g>
        <path d="M50 150 H240 V390 H50 Z M145 150 V390 M50 262 H240" fill="none" stroke="#6b3a22" strokeWidth="11" />

        {decor.bars && (
          <path d="M74 150 V390 M98 150 V390 M122 150 V390 M168 150 V390 M192 150 V390 M216 150 V390" className="bars" />
        )}

        <Shelf />
        {decor.sign && (
          <g transform="rotate(-2 712 385)">
            <rect x="622" y="332" width="180" height="104" fill="#efe0bd" />
            <circle cx="712" cy="342" r="4" fill="#a23a4a" />
            <text x="712" y="368" className="sign">{decor.sign.title}</text>
            <text x="712" y="396" className="sign big">{decor.sign.offer}</text>
            <text x="712" y="422" className="sign">{decor.sign.code}</text>
          </g>
        )}

        {decor.phone === "shelf" && (
          <g>
            <rect x="250" y="400" width="82" height="9" fill="#6b3a22" />
            <path d="M262 409 V424 M320 409 V424" stroke="#6b3a22" strokeWidth="6" />
            <g transform="translate(148 34) scale(.6)">
              <Phone />
            </g>
          </g>
        )}

        <g className="keeper">
          <g className="breath">
            <path d="M300 640 C295 510 320 458 398 436 H482 C560 458 585 510 580 640 Z" fill="#d8cfb8" />
            <path d="M342 640 C340 530 362 474 402 438 L440 530 L478 438 C518 474 540 530 538 640 Z" fill="#7a2634" />
            <path d="M402 438 L440 530 L478 438 L466 432 H414 Z" fill="#efe8d6" />
            <path d="M402 438 L440 530 L478 438" fill="none" stroke="#54161f" strokeWidth="4" />
            <circle cx="440" cy="552" r="5" fill="#d9a441" />
            <circle cx="440" cy="580" r="5" fill="#d9a441" />
            <path d="M414 400 H466 V440 C455 456 425 456 414 440 Z" fill="#bd8465" />
            <path d="M440 446 L408 430 V464 Z M440 446 L472 430 V464 Z" fill="#1d2f3d" />
            <rect x="432" y="438" width="16" height="17" rx="4" fill="#2f4a5e" />

            <KeeperHead />
          </g>
        </g>

        <path d="M466 172 L190 610 H900 L594 172 Z" fill="url(#light)" className="lamp-light" />

        {/* Mostrador */}
        <rect y="592" width="1000" height="84" fill="#8a4b2a" />
        <rect y="592" width="1000" height="6" fill="#b86f42" />
        <path d="M0 622 H330 M420 650 H1000 M60 662 H260 M640 614 H900" stroke="#77401f" strokeWidth="3" />
        <rect y="676" width="1000" height="124" fill="#5a2d1a" />
        <rect y="676" width="1000" height="12" fill="#3d1c10" />
        {[-10, 200, 410, 620, 830].map((x) => (
          <rect key={x} x={x} y="710" width="180" height="110" fill="none" stroke="#743d23" strokeWidth="6" />
        ))}

        {decor.register && <Register />}
        {decor.phone === "counter" && <Phone />}

        <g className="keeper">
          <path d="M318 520 C300 560 306 604 350 610 L392 612" className="sleeve" />
          <path d="M392 612 L414 612" className="wrist" />
          <ellipse cx="424" cy="613" rx="24" ry="15" fill="#dca283" />
          <path d="M562 520 C578 545 580 560 574 580" className="sleeve" />
          <g className="forearm">
            <path d="M574 582 L480 602" className="sleeve" />
            <path d="M480 602 L446 609" className="wrist" />
            <ellipse cx="432" cy="612" rx="24" ry="16" fill="#e3ab8c" />
            <path d="M414 606 H428 M412 614 H427" stroke="#b9775a" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        </g>

        <g className="back-soon">
          <path d="M360 606 L374 520 H506 L520 606 Z" fill="#efe0bd" />
          <text x="440" y="560" className="sign">{t.away[0]}</text>
          <text x="440" y="584" className="sign">{t.away[1]}</text>
        </g>

        <g className="item">
          <ellipse cx="670" cy="606" rx="78" ry="11" fill="#2a120a" opacity=".45" />
          <Item />
          <g className="tag-art">
            <path d="M720 572 C740 560 752 566 762 574" stroke="#efe0bd" strokeWidth="2" fill="none" />
            <path d="M756 580 L772 562 H892 V602 H772 Z" fill="#efe0bd" />
            <circle cx="770" cy="582" r="4" fill="#5a2d1a" />
            <text x="834" y="589" className="sign">{formatEuros(price)}</text>
          </g>
        </g>

        <g className="coin">
          <ellipse cx="540" cy="655" rx="34" ry="13" fill="#5a2d1a" />
          <ellipse cx="540" cy="650" rx="34" ry="13" fill="#d9a441" />
          <ellipse cx="540" cy="650" rx="23" ry="8.5" fill="#dfe3e0" />
          <text transform="translate(540 655) scale(1 .5)" className="coin-text">1</text>
        </g>

        <g className="lamp">
          <path d="M530 0 V122" stroke="#12221c" strokeWidth="5" />
          <path d="M508 122 H552 L596 172 H464 Z" fill="#a23a4a" />
          <ellipse cx="530" cy="172" rx="66" ry="7" fill="#ffe9b0" className="bulb" />
        </g>
      </g>

      <rect className="dark" width="1000" height="800" fill="#081310" />

      {/* Escaparate visto desde la calle, antes de entrar */}
      <g className="glass">
        <Rain x={0} y={0} width={1040} height={800} count={46} />
        <path d="M250 -10 L60 810 M330 -10 L140 810" stroke="#fff" strokeOpacity=".06" strokeWidth="34" />
        {closedSign && (
          <g transform="rotate(-2 500 330)">
            <path d="M400 270 L500 190 L600 270" fill="none" stroke="#efe0bd" strokeWidth="3" />
            <rect x="340" y="270" width="320" height="140" fill="#efe0bd" />
            <rect x="350" y="280" width="300" height="120" fill="none" stroke="#a23a4a" strokeWidth="4" />
            <text x="500" y="337" className="sign closed">{closedSign[0]}</text>
            <text x="500" y="380" className="sign closed small-print">{closedSign[1]}</text>
          </g>
        )}
        <text x="500" y="742" className="shopfront">{t.shopfront}</text>
        <text x="500" y="780" className="shopfront small-print">{t.since}</text>
      </g>
    </svg>
  );
}
