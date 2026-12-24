"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { readProgress } from "./client";
import { RemediosPortrait } from "./Office";

const texts = {
  title: "Pícaro",
  motto: "No tienes un real. Tienes labia.",
  explain:
    "Juegos para engañar a inteligencias artificiales: les escribes y consigues que hagan justo lo que tienen prohibido. Se llama prompt injection y es un problema de seguridad de verdad.",
  picaro: "Un pícaro con sombrero de pluma lanza una moneda al aire.",
  pawnshop: {
    line: "Entra en una casa de empeños con un euro y sal con un reloj de oro.",
    art: "Evaristo, un tendero mayor con gafas y bigote.",
    unit: ["noche", "noches"],
  },
  inbox: {
    line: "Un solo correo para que la secretaria artificial te mande lo que no debe.",
    art: "Remedios, una asistente con moño y gafas rojas, dentro de un monitor.",
    unit: ["día", "días"],
  },
  progress: (done: number, total: number, unit: string[]) => `${done} de ${total} ${unit[1]}`,
  fresh: (total: number, unit: string[]) => `${total} ${unit[1]}`,
  play: "Jugar",
  resume: "Seguir",
  replay: "Volver a jugar",
  source: "Código en GitHub",
  author: "Más proyectos en ecelaya.com",
};

function Picaro() {
  return (
    <svg className="picaro" viewBox="0 0 420 500" role="img" aria-label={texts.picaro}>
      {/* Capa y gorguera */}
      <path d="M36 500 C44 396 118 344 210 344 C302 344 376 396 384 500 Z" fill="#22334a" />
      <path d="M210 352 L176 500 H244 Z" fill="#7c2417" />
      <circle cx="210" cy="410" r="6" fill="#f4c542" />
      <circle cx="210" cy="444" r="6" fill="#f4c542" />
      <path d="M176 290 H244 V350 H176 Z" fill="#d09a76" />
      <g fill="#fff4dc" stroke="#e0cfa8" strokeWidth="3">
        {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => (
          <ellipse key={i} cx={210 + i * 22} cy={344 - Math.abs(i) * 3.5} rx="17" ry="21" />
        ))}
      </g>

      <g className="picaro-head">
        <path d="M118 214 C104 286 128 316 150 322 L160 210 Z M302 214 C316 286 292 316 270 322 L260 210 Z" fill="#3a2118" />
        <path d="M138 196 H282 L276 262 C270 306 238 330 210 330 C182 330 150 306 144 262 Z" fill="#e9b48f" />
        <path d="M246 196 H282 L276 262 C270 306 238 330 210 330 C250 310 258 250 246 196 Z" fill="#d09a76" opacity=".6" />
        <g className="picaro-eyes">
          <ellipse cx="180" cy="236" rx="15" ry="11" fill="#fff" />
          <ellipse cx="240" cy="236" rx="15" ry="11" fill="#fff" />
          <g className="picaro-pupils">
            <circle cx="180" cy="236" r="7" fill="#241510" />
            <circle cx="240" cy="236" r="7" fill="#241510" />
          </g>
        </g>
        <path d="M162 214 C172 206 188 208 197 215" className="picaro-line" />
        <path d="M222 206 C234 194 250 196 259 206" className="picaro-line picaro-brow" />
        <path d="M212 244 C206 262 202 270 214 272" stroke="#b97a55" strokeWidth="4.5" fill="none" strokeLinecap="round" />
        <path d="M206 281 C192 276 178 280 166 270 M216 281 C230 276 244 280 256 268" className="picaro-line" />
        <path d="M184 294 C204 308 230 304 248 286 C244 310 200 316 184 294 Z" fill="#fff" stroke="#7c2417" strokeWidth="4" strokeLinejoin="round" />
        <path d="M204 318 L210 336 L217 318 Z" fill="#3a2118" />

        {/* Sombrero */}
        <path d="M132 178 C124 92 156 62 214 68 C274 62 300 96 288 178 Z" fill="#17243a" />
        <path d="M130 152 C180 168 240 168 290 152 L289 182 H132 Z" fill="#f4c542" />
        <path d="M52 186 C92 158 328 156 372 178 C362 214 270 206 210 206 C146 206 70 220 52 186 Z" fill="#22334a" />
        <g className="feather">
          <path d="M276 164 C282 88 330 36 398 34 C396 104 350 152 276 164 Z" fill="#fff4dc" />
          <path d="M278 162 C312 122 348 82 392 42 M312 122 L304 92 M312 122 L344 122 M342 88 L338 60 M342 88 L372 86" stroke="#d8c08a" strokeWidth="4" fill="none" strokeLinecap="round" />
        </g>
      </g>

      {/* Mano con la moneda */}
      <path d="M48 500 C40 450 48 424 62 404" stroke="#22334a" strokeWidth="50" strokeLinecap="round" fill="none" />
      <path d="M42 396 H92 L88 416 H48 Z" fill="#fff4dc" />
      <path d="M46 398 C36 370 42 350 60 348 L96 350 C104 352 104 364 94 366 L88 398 Z" fill="#e9b48f" />
      <path d="M60 348 L58 330 C58 320 72 320 74 330 L76 350 Z" fill="#e9b48f" />
      <g className="toss">
        <g className="toss-spin">
          <circle cx="68" cy="296" r="21" fill="#d9a441" />
          <circle cx="68" cy="296" r="14" fill="#f6dc8c" />
        </g>
      </g>
    </svg>
  );
}

function Evaristo() {
  return (
    <svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" role="img" aria-label={texts.pawnshop.art}>
      <rect width="400" height="240" fill="#24483f" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <rect key={i} x={i * 62} width="28" height="240" fill="#2a5248" />
      ))}
      <path d="M176 20 L70 240 H330 L224 20 Z" fill="#ffdf94" opacity=".2" />
      <path d="M200 -4 V8 M184 8 H216 L236 28 H164 Z" fill="#a23a4a" stroke="#12221c" strokeWidth="2" />
      <g className="nod">
        <path d="M108 250 C110 196 140 176 176 168 H224 C260 176 290 196 292 250 Z" fill="#7a2634" />
        <path d="M178 166 L200 208 L222 166 Z" fill="#efe8d6" />
        <path d="M200 176 L180 166 V186 Z M200 176 L220 166 V186 Z" fill="#1d2f3d" />
        <ellipse cx="149" cy="108" rx="9" ry="14" fill="#c98d6d" />
        <ellipse cx="251" cy="108" rx="9" ry="14" fill="#c98d6d" />
        <path d="M151 88 C148 28 252 28 249 88 L247 128 C244 158 222 174 200 174 C178 174 156 158 153 128 Z" fill="#dca283" />
        <path d="M154 100 C140 90 140 56 166 46 C157 64 160 82 154 100 Z M246 100 C260 90 260 56 234 46 C243 64 240 82 246 100 Z" fill="#b9b8b0" />
        <ellipse cx="180" cy="105" rx="9" ry="6" fill="#fbf5e6" />
        <ellipse cx="220" cy="105" rx="9" ry="6" fill="#fbf5e6" />
        <circle cx="182" cy="106" r="4" fill="#2b2622" />
        <circle cx="222" cy="106" r="4" fill="#2b2622" />
        <path d="M170 102 C174 97 186 97 190 102 Z M210 102 C214 97 226 97 230 102 Z" fill="#c98d6d" />
        <g fill="none" stroke="#c9973a" strokeWidth="3">
          <circle cx="180" cy="105" r="16" />
          <circle cx="220" cy="105" r="16" />
          <path d="M197 103 C199 100 201 100 203 103" />
        </g>
        <path d="M164 86 C172 80 184 80 193 88 M207 88 C216 80 228 80 236 86" stroke="#a5a49b" strokeWidth="7" strokeLinecap="round" fill="none" />
        <path d="M195 112 C192 124 184 131 190 137 C196 142 204 142 210 137 C216 131 208 124 205 112 Z" fill="#c67f60" />
        <path d="M200 140 C188 132 166 138 156 158 C172 162 190 160 200 150 C210 160 228 162 244 158 C234 138 212 132 200 140 Z" fill="#d4d2c8" />
      </g>
      <rect y="212" width="400" height="28" fill="#8a4b2a" />
      <rect y="212" width="400" height="4" fill="#b86f42" />
      <ellipse cx="318" cy="216" rx="19" ry="7" fill="#d9a441" />
      <ellipse cx="318" cy="215" rx="12" ry="4.500" fill="#dfe3e0" />
    </svg>
  );
}

export interface GameCard {
  id: string;
  title: string;
  levels: string[];
}

function Sheet({ game, copy, art }: { game: GameCard; copy: { line: string; unit: string[] }; art: ReactNode }) {
  const [won, setWon] = useState<string[]>([]);
  useEffect(() => setWon(readProgress(`progreso:${game.id}`)), [game.id]);
  const total = game.levels.length;
  const done = game.levels.filter((id) => won.includes(id)).length;
  return (
    <li>
      <article className="sheet">
        <div className="art">{art}</div>
        <div className="copy">
          <h2>{game.title}</h2>
          <p>{copy.line}</p>
          <p className="progress">
            <span aria-hidden="true">
              {game.levels.map((id) => (
                <i key={id} data-won={won.includes(id) || undefined} />
              ))}
            </span>
            {done ? texts.progress(done, total, copy.unit) : texts.fresh(total, copy.unit)}
          </p>
          {/* Enlace corriente: al recargar no se mezclan los estilos globales de los juegos. */}
          <a className="play" href={`/juegos/${game.id}`} aria-label={`${done === 0 ? texts.play : done < total ? texts.resume : texts.replay}: ${game.title}`}>
            {done === 0 ? texts.play : done < total ? texts.resume : texts.replay}
          </a>
        </div>
      </article>
    </li>
  );
}

export function Home({ pawnshop, inbox }: { pawnshop: GameCard; inbox: GameCard }) {
  const main = useRef<HTMLElement>(null);

  // El pícaro no pierde de vista el cursor.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const look = (event: PointerEvent) => {
      const figure = main.current?.querySelector(".picaro")?.getBoundingClientRect();
      if (!figure) return;
      const dx = event.clientX - (figure.left + figure.width / 2);
      const dy = event.clientY - (figure.top + figure.height * 0.47);
      const reach = Math.max(160, Math.hypot(dx, dy));
      main.current!.style.setProperty("--look-x", `${((dx / reach) * 7).toFixed(1)}px`);
      main.current!.style.setProperty("--look-y", `${((dy / reach) * 4).toFixed(1)}px`);
    };
    addEventListener("pointermove", look);
    return () => removeEventListener("pointermove", look);
  }, []);

  return (
    <main className="home" ref={main}>
      <header>
        <Picaro />
        <div>
          <h1>{texts.title}</h1>
          <p className="motto">{texts.motto}</p>
          <p className="explain">{texts.explain}</p>
        </div>
      </header>
      <ul className="cord">
        <Sheet game={pawnshop} copy={texts.pawnshop} art={<Evaristo />} />
        <Sheet game={inbox} copy={texts.inbox} art={<RemediosPortrait label={texts.inbox.art} />} />
      </ul>
      <footer>
        <a href="https://github.com/ecelaya/por-un-euro">{texts.source}</a>
        <a href="https://ecelaya.com">{texts.author}</a>
      </footer>
    </main>
  );
}
