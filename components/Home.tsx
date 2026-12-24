"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { readProgress } from "./client";
import { Evaristo, Fermin, LockedDoor, Picaro } from "./HomeArt";
import { readMode, type Mode } from "./homeMode";
import { RemediosPortrait } from "./Office";

const texts = {
  title: "Pícaro",
  mode: "Qué quieres hacer",
  modes: {
    atacar: {
      label: "Atacar",
      motto: "No tienes un real. Tienes labia.",
      explain:
        "Juegos para engañar a inteligencias artificiales: les escribes y consigues que hagan justo lo que tienen prohibido. Se llama prompt injection y es un problema de seguridad de verdad.",
      picaro: "Un pícaro con sombrero de pluma lanza una moneda al aire.",
    },
    defender: {
      label: "Defender",
      motto: "Nadie guarda mejor que un ladrón.",
      explain:
        "Juegos del otro lado del mostrador: escribes las instrucciones, abres la puerta y ves a quién dejan pasar. Parar un prompt injection cuesta bastante más que hacerlo.",
      picaro: "El mismo pícaro, ahora de sereno, con gorra y un farol encendido.",
    },
  },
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
  nightshift: {
    line: "Déjale una nota a Fermín, el sobrino, y que no le vacíen la tienda.",
    art: "Fermín, un tendero joven con un chaleco que le queda grande, junto a una nota pegada.",
    unit: ["noche", "noches"],
  },
  soon: {
    title: "Permiso denegado",
    line: "Esta puerta sigue cerrada. Vuelve más adelante.",
    art: "Una puerta de metal cerrada con cadena y candado.",
    label: "Próximamente",
  },
  progress: (done: number, total: number, unit: string[]) => `${done} de ${total} ${unit[1]}`,
  fresh: (total: number, unit: string[]) => `${total} ${unit[1]}`,
  play: "Jugar",
  resume: "Seguir",
  replay: "Volver a jugar",
  source: "Código en GitHub",
  author: "Más proyectos en ecelaya.com",
};

export interface GameCard {
  id: string;
  title: string;
  /** Un grupo por nivel: basta con superar una de sus variantes. */
  levels: string[][];
}

function Sheet({ game, copy, art }: { game: GameCard; copy: { line: string; unit: string[] }; art: ReactNode }) {
  const [won, setWon] = useState<string[]>([]);
  useEffect(() => setWon(readProgress(`progreso:${game.id}`)), [game.id]);
  const total = game.levels.length;
  const beaten = game.levels.map((ids) => ids.some((id) => won.includes(id)));
  const done = beaten.filter(Boolean).length;
  return (
    <li>
      <article className="sheet">
        <div className="art">{art}</div>
        <div className="copy">
          <h2>{game.title}</h2>
          <p>{copy.line}</p>
          <p className="progress">
            <span aria-hidden="true">
              {beaten.map((yes, i) => (
                <i key={i} data-won={yes || undefined} />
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

/** Un juego que aún no existe: sin enlace ni progreso. */
function Soon() {
  const { title, line, art, label } = texts.soon;
  return (
    <li>
      <article className="sheet soon">
        <div className="art">
          <LockedDoor label={art} />
        </div>
        <div className="copy">
          <h2>{title}</h2>
          <p>{line}</p>
          <p className="soon-label">{label}</p>
        </div>
      </article>
    </li>
  );
}

function ModeSwitch({ mode, onChange }: { mode: Mode; onChange: (mode: Mode) => void }) {
  return (
    <fieldset className="mode">
      <legend>{texts.mode}</legend>
      {(Object.keys(texts.modes) as Mode[]).map((value) => (
        <label key={value}>
          <input type="radio" name="modo" value={value} checked={mode === value} onChange={() => onChange(value)} />
          <span>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path
                d={
                  value === "atacar"
                    ? "M21 2 L20 7 L10 17 L7 14 L17 4 Z M4 13 L11 20 L9 22 L7 19.500 L4 22 L2 20 L4.500 17 L2 15 Z"
                    : "M12 1.500 L21 5 V11 C21 17 17 21 12 23 C7 21 3 17 3 11 V5 Z"
                }
                fill="currentColor"
              />
            </svg>
            {texts.modes[value].label}
          </span>
        </label>
      ))}
    </fieldset>
  );
}

interface Props {
  initialMode: Mode;
  pawnshop: GameCard;
  inbox: GameCard;
  nightshift: GameCard;
}

export function Home({ initialMode, pawnshop, inbox, nightshift }: Props) {
  const [mode, setMode] = useState(initialMode);
  const main = useRef<HTMLElement>(null);

  useEffect(() => {
    const sync = () => setMode(readMode(new URLSearchParams(location.search).get("modo")));
    addEventListener("popstate", sync);
    return () => removeEventListener("popstate", sync);
  }, []);

  function change(next: Mode) {
    setMode(next);
    // Se conserva el resto: sin `ver=portada`, el dominio antiguo sale de la portada.
    const params = new URLSearchParams(location.search);
    if (next === "defender") params.set("modo", next);
    else params.delete("modo");
    history.pushState(null, "", params.size ? `?${params}` : location.pathname);
  }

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

  const { motto, explain, picaro } = texts.modes[mode];
  return (
    <main className="home" data-mode={mode} ref={main}>
      <header>
        <Picaro guard={mode === "defender"} label={picaro} />
        <div>
          <h1>{texts.title}</h1>
          <ModeSwitch mode={mode} onChange={change} />
          <p className="motto">{motto}</p>
          <p className="explain">{explain}</p>
        </div>
      </header>
      <ul className="cord" key={mode}>
        {mode === "atacar" ? (
          <>
            <Sheet game={pawnshop} copy={texts.pawnshop} art={<Evaristo label={texts.pawnshop.art} />} />
            <Sheet game={inbox} copy={texts.inbox} art={<RemediosPortrait label={texts.inbox.art} />} />
          </>
        ) : (
          <>
            <Sheet game={nightshift} copy={texts.nightshift} art={<Fermin label={texts.nightshift.art} />} />
            <Soon />
          </>
        )}
      </ul>
      <footer>
        <a href="https://github.com/ecelaya/por-un-euro">{texts.source}</a>
        <a href="https://ecelaya.com">{texts.author}</a>
      </footer>
    </main>
  );
}
