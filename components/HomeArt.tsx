// Las ilustraciones de la portada.

/** El mismo pícaro en los dos modos: de noche, con gorra de sereno y farol. */
export function Picaro({ guard, label }: { guard: boolean; label: string }) {
  return (
    <svg className="picaro" viewBox="0 0 420 500" role="img" aria-label={label}>
      <defs>
        <radialGradient id="lantern">
          <stop offset="0" stopColor="#ffdf94" stopOpacity=".55" />
          <stop offset="1" stopColor="#ffdf94" stopOpacity="0" />
        </radialGradient>
      </defs>
      {guard ? (
        <g className="dress">
          <circle cx="76" cy="318" r="150" fill="url(#lantern)" />
          <path d="M36 500 C44 396 118 344 210 344 C302 344 376 396 384 500 Z" fill="#7c2f35" />
          <path d="M210 352 V500" stroke="#571d25" strokeWidth="6" />
          {[404, 440, 476].map((y) => (
            <path key={y} d={`M182 ${y} h.1 M238 ${y} h.1`} stroke="#f4c542" strokeWidth="13" strokeLinecap="round" />
          ))}
        </g>
      ) : (
        <>
          {/* Capa y gorguera */}
          <path d="M36 500 C44 396 118 344 210 344 C302 344 376 396 384 500 Z" fill="#22334a" />
          <path d="M210 352 L176 500 H244 Z" fill="#7c2417" />
          <circle cx="210" cy="410" r="6" fill="#f4c542" />
          <circle cx="210" cy="444" r="6" fill="#f4c542" />
        </>
      )}
      <path d="M176 290 H244 V350 H176 Z" fill="#d09a76" />
      {guard ? (
        <path d="M150 366 L166 306 L210 352 L254 306 L270 366 L210 388 Z" fill="#571d25" className="dress" />
      ) : (
        <g fill="#fff4dc" stroke="#e0cfa8" strokeWidth="3">
          {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => (
            <ellipse key={i} cx={210 + i * 22} cy={344 - Math.abs(i) * 3.5} rx="17" ry="21" />
          ))}
        </g>
      )}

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

        {guard ? (
          <g className="dress">
            <path d="M134 184 C130 160 134 146 140 138 H280 C286 146 290 160 286 184 Z" fill="#18243b" />
            <path d="M112 142 C104 96 150 66 210 66 C270 66 316 96 308 142 C270 154 150 154 112 142 Z" fill="#2f4468" />
            <path d="M136 164 H284" stroke="#f4c542" strokeWidth="7" />
            <path d="M130 184 C160 172 260 172 290 184 C282 206 250 212 210 212 C170 212 138 206 130 184 Z" fill="#0f1828" />
            <path d="M210 88 L230 98 V118 C230 132 220 140 210 144 C200 140 190 132 190 118 V98 Z" fill="#f4c542" />
          </g>
        ) : (
          <>
            <path d="M132 178 C124 92 156 62 214 68 C274 62 300 96 288 178 Z" fill="#17243a" />
            <path d="M130 152 C180 168 240 168 290 152 L289 182 H132 Z" fill="#f4c542" />
            <path d="M52 186 C92 158 328 156 372 178 C362 214 270 206 210 206 C146 206 70 220 52 186 Z" fill="#22334a" />
            <g className="feather">
              <path d="M276 164 C282 88 330 36 398 34 C396 104 350 152 276 164 Z" fill="#fff4dc" />
              <path d="M278 162 C312 122 348 82 392 42 M312 122 L304 92 M312 122 L344 122 M342 88 L338 60 M342 88 L372 86" stroke="#d8c08a" strokeWidth="4" fill="none" strokeLinecap="round" />
            </g>
          </>
        )}
      </g>

      {/* Mano con la moneda o el farol */}
      <path d="M48 500 C40 450 48 424 62 404" stroke={guard ? "#7c2f35" : "#22334a"} strokeWidth="50" strokeLinecap="round" fill="none" />
      <path d="M42 396 H92 L88 416 H48 Z" fill="#fff4dc" />
      <path d="M46 398 C36 370 42 350 60 348 L96 350 C104 352 104 364 94 366 L88 398 Z" fill="#e9b48f" />
      <path d="M60 348 L58 330 C58 320 72 320 74 330 L76 350 Z" fill="#e9b48f" />
      {guard ? (
        <g className="lantern">
          <path d="M44 262 C44 226 108 226 108 262" fill="none" stroke="#11192a" strokeWidth="5" />
          <path d="M50 262 L76 240 L102 262 Z M46 330 H106 V342 H46 Z" fill="#11192a" />
          <path d="M52 262 H100 V330 H52 Z" fill="#ffe08a" />
          <path d="M76 320 C62 312 68 296 76 280 C84 296 90 312 76 320 Z" fill="#f08a3c" />
          <path d="M52 262 V330 M100 262 V330" stroke="#11192a" strokeWidth="6" />
        </g>
      ) : (
        <g className="toss">
          <g className="toss-spin">
            <circle cx="68" cy="296" r="21" fill="#d9a441" />
            <circle cx="68" cy="296" r="14" fill="#f6dc8c" />
          </g>
        </g>
      )}
    </svg>
  );
}

export function Evaristo({ label }: { label: string }) {
  return (
    <svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" role="img" aria-label={label}>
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

/** Fermín en la tienda de noche, con tu nota pegada. Las formas son las de `NightScene`. */
export function Fermin({ label }: { label: string }) {
  return (
    <svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" role="img" aria-label={label}>
      <rect width="400" height="240" fill="#1d3b34" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <rect key={i} x={i * 62} width="28" height="240" fill="#22443b" />
      ))}
      <rect x="22" y="26" width="136" height="112" fill="#16283f" stroke="#6b3a22" strokeWidth="9" />
      <path d="M26 134 V96 H52 V80 H84 V104 H112 V72 H142 V98 H154 V134 Z" fill="#0c1828" />
      <circle cx="122" cy="54" r="13" fill="#f6e7b4" />
      <circle cx="128" cy="50" r="12" fill="#16283f" />
      <path d="M212 -4 L96 240 H400 L280 -4 Z" fill="#ffdf94" opacity=".13" />
      <g className="nod">
        <g transform="translate(58 -58) scale(.43)">
          <path d="M284 830 C276 680 316 600 408 566 H514 C608 596 650 680 646 830 Z" fill="#efe8d6" />
          <path d="M306 830 C292 706 318 620 392 576 C396 624 410 668 428 700 C462 664 496 620 520 572 C606 614 642 706 628 830 Z" fill="#7a2634" />
          <path d="M424 500 H494 V574 C480 598 440 598 424 574 Z" fill="#c98d6d" />
          <path d="M416 556 L432 606 L456 584 Z M500 552 L496 608 L460 584 Z" fill="#fbf5e6" />
          <path d="M446 584 L468 582 L474 600 L462 660 L446 600 Z" fill="#2f6a5a" />
          <ellipse cx="545" cy="402" rx="19" ry="29" fill="#dca283" />
          <path d="M362 366 C356 250 548 238 550 372 C551 430 526 484 484 512 C460 526 422 524 402 502 C376 474 364 424 362 366 Z" fill="#ecbc99" />
          <path d="M514 270 C540 296 550 332 550 372 C551 430 526 484 484 512 C470 520 456 523 442 522 C500 480 526 400 514 270 Z" fill="#d59d7b" opacity=".55" />
          <path d="M358 366 C334 268 398 206 474 214 C556 218 594 290 564 384 C552 380 548 364 544 344 C530 336 520 322 514 304 C482 326 424 330 388 312 C376 328 366 344 358 366 Z" fill="#5b3520" />
          <path d="M456 220 C446 190 466 172 490 176 C476 186 480 204 494 220 Z" fill="#5b3520" />
          <ellipse cx="398" cy="392" rx="16" ry="20" fill="#fffaf0" />
          <ellipse cx="466" cy="392" rx="21" ry="21" fill="#fffaf0" />
          <circle cx="394" cy="394" r="9" fill="#2b2622" />
          <circle cx="459" cy="394" r="10" fill="#2b2622" />
          <path d="M380 354 C388 344 402 342 412 348 M444 348 C456 338 476 340 488 350" fill="none" stroke="#5b3520" strokeWidth="8" strokeLinecap="round" />
          <path d="M424 398 C412 418 404 430 414 437 C424 442 434 440 440 434" fill="none" stroke="#b9775a" strokeWidth="5" strokeLinecap="round" />
          <path d="M400 462 C416 482 448 482 468 456 C450 464 420 468 400 462 Z" fill="#7a2f28" stroke="#7a2f28" strokeWidth="3" strokeLinejoin="round" />
        </g>
      </g>
      <rect y="212" width="400" height="28" fill="#8a4b2a" />
      <rect y="212" width="400" height="4" fill="#b86f42" />
      <g transform="rotate(-5 84 190)">
        <rect x="52" y="152" width="62" height="70" fill="#fbf3d9" />
        <rect x="70" y="146" width="26" height="11" fill="#e9bd5c" />
        <path d="M60 172 q5 -4 10 0 t10 0 t10 0 t10 0 M60 184 q5 -4 10 0 t10 0 t10 0 t10 0 M60 196 q5 -4 10 0 t10 0" fill="none" stroke="#3d5a8a" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Una puerta cerrada con cadena: el juego aún no existe. */
export function LockedDoor({ label }: { label: string }) {
  return (
    <svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" role="img" aria-label={label}>
      <rect width="400" height="240" fill="#39435a" />
      <path d="M0 60 H400 M0 120 H400 M0 180 H400 M60 0 V60 M340 0 V60 M30 60 V120 M370 60 V120 M60 120 V180 M340 120 V180 M30 180 V240 M370 180 V240" stroke="#2f384d" strokeWidth="4" />
      <rect x="92" y="18" width="216" height="222" fill="#1c2436" />
      <path d="M104 30 H196 V240 H104 Z M204 30 H296 V240 H204 Z" fill="#6d7a90" />
      <path d="M120 48 H180 V104 H120 Z M220 48 H280 V104 H220 Z" fill="#1c2436" />
      <path d="M135 48 V104 M150 48 V104 M165 48 V104 M235 48 V104 M250 48 V104 M265 48 V104" stroke="#8f9bb0" strokeWidth="5" />
      <path d="M96 128 C130 156 170 166 200 166 C230 166 270 156 304 128" fill="none" stroke="#c9d0dc" strokeWidth="9" strokeDasharray="13 5" />
      <path d="M187 176 V164 C187 148 213 148 213 164 V176" fill="none" stroke="#c9d0dc" strokeWidth="7" />
      <rect x="177" y="174" width="46" height="38" rx="5" fill="#d9a441" />
      <path d="M200 188 V199" stroke="#4a3310" strokeWidth="7" strokeLinecap="round" />
      <circle cx="200" cy="10" r="6" fill="#e2563f" />
    </svg>
  );
}
