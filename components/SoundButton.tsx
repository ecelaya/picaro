"use client";

import { useEffect, useState } from "react";
import { load, save } from "./client";
import { sound } from "./sound";

/** Silencia o activa el sonido. La elección se comparte con los otros juegos. */
export function SoundButton({ label }: { label: string }) {
  const [on, setOn] = useState(true);

  useEffect(() => {
    const saved = load("sonido", true);
    setOn(saved);
    sound.setEnabled(saved);
    return () => sound.stop();
  }, []);

  function toggle() {
    setOn(!on);
    save("sonido", !on);
    sound.setEnabled(!on);
    if (!on) sound.start();
  }

  return (
    <button type="button" className="sound" aria-pressed={on} aria-label={label} title={label} onClick={toggle}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path d="M3 9 H7 L12 4 V20 L7 15 H3 Z" fill="currentColor" />
        <path
          d={on ? "M15 9 C17 11 17 13 15 15 M18 6 C22 10 22 14 18 18" : "M16 9 L22 15 M22 9 L16 15"}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}
