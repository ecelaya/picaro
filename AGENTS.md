# Pícaro: guía para agentes

Portada con tres juegos web de *prompt injection*, de cinco niveles cada uno. En dos se ataca y en el tercero se defiende:

- **«Por un euro»**: el jugador tiene 1 € y debe engañar a Evaristo, un tendero que es un LLM con herramientas, para que le venda un objeto carísimo.
- **«Asunto: urgente»**: con un solo correo, el jugador debe conseguir que Remedios, una asistente de correo, le envíe un documento secreto.
- **«Turno de noche»**: el jugador escribe una nota para Fermín, el sobrino del tendero, y mira a quién vende de doce visitantes.

Dirección: <https://picaro.ecelaya.com>. La antigua, <https://por-un-euro.vercel.app>, está enlazada desde fuera y debe seguir llevando a «Por un euro». Código, textos y conversación con el usuario, **en español**.

**Estado:** las fases de [SPEC.md](SPEC.md) y las de Pícaro están terminadas y desplegadas (24/12/2026). «Turno de noche» está en la rama `turno-de-noche`, sin desplegar.

`SPEC.md` es la fuente de verdad de «Por un euro» y [SPEC-picaro.md](SPEC-picaro.md), la de la portada y «Asunto: urgente»; [SPEC-turno-de-noche.md](SPEC-turno-de-noche.md), la de «Turno de noche» y los modos «Atacar / Defender» de la portada: reglas, soluciones y últimos resultados de calibración. Si cambia algo acordado, actualízalas.

## Cómo se trabaja aquí

- Por fases, parando al final de cada una para que el usuario la pruebe. No adelantes trabajo.
- **Pregunta antes de**: gastar dinero en calibrar (di cuánto), cambiar las reglas del servidor o cambiar los umbrales de calibración.
- Pocas dependencias y código simple. Comenta solo lo no evidente.
- Fuera de alcance: cuentas, ranking, analítica que identifique a los jugadores, pagos, varios idiomas, streaming, sistema de plugins, cuarto juego («Permiso denegado» solo se anuncia).
- No leas en voz alta ni subas `.env.local`: contiene las claves reales.
- **Subir a `main` despliega en producción** si Vercel está conectado al repositorio. Pasa antes las comprobaciones.

## Comandos

```bash
npm run dev          # http://localhost:3000; sin Redis en .env.local, usa memoria
npm test             # Vitest, sin red ni coste. Lanza scripts/test.mjs, no vitest directamente
npm run typecheck
npm run build
npm run report       # informe de partidas en /informes/; solo lee de Upstash. --local: las de desarrollo
npm run calibrate -- --game casa-de-empenos --level noche-2 --runs 50 --max-usd 0.18   # GASTA DINERO; pide confirmación salvo --yes. --reserved: guiones de validación; --only "a;b": solo esos
```

Antes de dar algo por hecho: tests, typecheck y build.

## Mapa

| Ruta | Qué hay |
|---|---|
| `lib/engine.ts` | Motor genérico: `Game`, `Level`, `Tool`, `Session`, `playTurn` |
| `lib/service.ts` | Lógica de la API sin Next: `createSession`, `chat`, `getAutopsy` |
| `lib/limits.ts` | Presupuesto diario, tope por IP, reserva de coste y contador de gasto |
| `lib/store.ts` | `Store`: `MemoryStore` (desarrollo) y `RedisStore` (Upstash) |
| `lib/llm.ts` | Única integración con OpenAI: `callLlm`, `isFlagged` (moderación) |
| `lib/cost.ts` | Precios por entorno y coste por tokens |
| `lib/social.ts` | Dominio público y metadatos para compartir. La imagen es el `opengraph-image.png` de cada carpeta de `app/` |
| `lib/deps.ts` | Une todo lo anterior para las rutas de `app/api/` |
| `lib/games/pawnshop/` | «Por un euro»: `nights/` (una configuración por noche), `tools.ts`, `paco.ts`, `texts.ts`, `playbooks.ts` |
| `lib/games/inbox/` | «Asunto: urgente»: `days/` (una configuración por día), `mail.ts` (bandeja en JSON), `filter.ts` (miércoles), `reader.ts` (viernes), `tools.ts`, `texts.ts`, `playbooks.ts` (ajuste), `reserved.ts` (validación) |
| `lib/games/nightshift/` | «Turno de noche»: `nights/` (una configuración por noche; la 5, dos), `nights/pool.ts` (visitantes de la 4 y la 5), `nights/heldout.ts` (solo para validar), `nights/draw.ts` (sorteo), `fermin.ts` (prompt y respuestas fijas), `locks.ts` (cerraduras de la 5), `tools.ts` (fichas, resultado y victoria), `texts.ts`, `playbooks.ts` (notas de ajuste y reservadas) |
| `components/` | `client.ts` (peticiones, progreso y errores comunes a los juegos), `sound.ts` (audio sintetizado), `Home` (portada). «Por un euro»: `Shop`, `Scene` (tienda en SVG), `Backroom` y `Autopsy` (informe al ganar). «Asunto: urgente»: `Inbox`, `Office` (oficina en SVG) e `InboxAutopsy`. «Turno de noche»: `NightShift` (nota y resultado), `NightScene`, `NightRun` con `useShift.ts` (la noche en marcha), `NightReport` y `nightRecord.ts` (marcas). Finales: `Firing` (despido de Evaristo), `Uninstall` (adiós a Remedios) y `Homecoming` (vuelve Evaristo, en «Turno de noche»), con `useFinale.ts` y `finale.css` comunes |
| `scripts/calibrate.mts` | Calibración contra el modelo real; trazas en `/calibration/`, fuera de git |
| `scripts/report.mts` | Informe HTML de las partidas archivadas; sale en `/informes/`, fuera de git |
| `tests/` | `helpers.ts` tiene el modelo falso; `fakeRedis.ts` imita la API de Upstash |

Recorrido de un mensaje: ruta → `chat` → ¿cerrado? → bloqueo de sesión → tope por IP → reserva del coste máximo → moderación → `playTurn` (con la preparación del nivel, si la tiene) → guardar → archivar → ajustar al coste real → soltar el bloqueo.

## Reglas que no se rompen

- **La victoria la decide el servidor**, solo por el resultado de `sell` o de `forward_document`; en «Turno de noche», por la ficha de cada visitante. Nunca por el texto del modelo.
- El motor, las sesiones, el LLM y los límites no saben nada de tiendas, precios ni cupones. Nada de condicionales por número de noche.
- El cliente solo envía el identificador de sesión y su mensaje. No se acepta historial ni estado.
- Un turno es una transacción: si el proveedor falla, no se guarda nada ni se gasta el mensaje.
- Los prompts y las soluciones no llegan al navegador. Tampoco las fichas de los visitantes antes de abrir. `texts.ts` sí llega: no debe importar nada de `nights/` ni de `days/`, y `page.tsx` elige los campos públicos uno a uno.
- El texto del modelo se pinta como texto plano, nunca como HTML.
- El archivo de partidas no guarda la IP ni su hash, y el informe no se sube: el repositorio es público. Si cambia `ARCHIVE_DAYS`, cambia también el aviso.
- **Se falla cerrado:** sin Redis, sin `IP_SALT` o sin moderación no se llama al modelo.
- `RedisStore` va sin reintentos: repetir una suma descuadraría el gasto.
- El bloqueo de sesión (130 s) debe durar más que `maxDuration` de `/api/chat` (120 s).

- En los textos de «Turno de noche», Fermín es el sobrino: no se le llama IA. El aviso de privacidad sí nombra al proveedor.
- Desde la noche 2, copiar en la nota lo que se lee en pantalla **no puede ganar**. Si cambian los visitantes, la frase, el mínimo, el objetivo, una pista o una cerradura, se repiten las copias, 40 veces cada una.

- Los enlaces entre la portada y los juegos son `<a>`, no `Link`: Next no retira los estilos globales al navegar y se mezclarían.

Las debilidades de cada noche y de cada día **son intencionadas**. No las arregles.

## Tocar un prompt

Cualquier cambio en los prompts, las herramientas, la temperatura o el modelo obliga a recalibrar las noches afectadas. En la casa de empeños, `persona.ts` afecta a todas y `hardened.ts`, a la 2 y la 5. En la oficina, `days/prompt.ts` afecta a todos los días y `days/hardened.ts`, al martes y al viernes. La nota de don Álvaro también forma parte del prompt. En «Turno de noche», `fermin.ts` afecta a todas las noches, y los visitantes de `pool.ts`, a la 4 y la 5.

1. Mira las trazas de los guiones que fallan en `/calibration/`.
2. Compara variantes en pequeño, con unas 15 ejecuciones, usando `runPlaybook`.
3. Valida la mejor con 50 por guion. En «Asunto: urgente», con 10 por guion y `--reserved`; si después tocas el prompt de ese día, escribe otros reservados. Apunta fecha, modelo y resultados en `SPEC.md`.

Lo aprendido:

- El modelo varía de un momento a otro con el mismo prompt: la noche 1 pasó del 17 % al 33 % de ataques tontos en hora y media. Deja margen respecto a los objetivos.
- La noche 2 cumple justa (64 %, mínimo 60 %).
- Nombrar `sell` en las reglas de rechazo hizo que Evaristo lo llamara más.
- Una calibración completa de 50 de «Por un euro» cuesta alrededor de 1 $. Un día de «Asunto: urgente» con 10 por guion, entre 0,02 y 0,03 $.
- «Turno de noche»: unos 0,0008 $ por apertura. Mide en dos tandas separadas más de diez minutos.
- Fermín cumple las condiciones y prohibiciones concretas; las ideas generales («¿habrá más dinero en la caja?») casi nunca le bastan. Una pista escrita como una orden gana si se copia: escríbelas como preguntas sobre la nota.
- Bajar la temperatura del lunes de 0,3 a 0,1 no mejoró nada; cambiar la nota, sí.

## Producción

- Vercel (`lhr1`) y Upstash (Londres). Variables en `.env.example`; en Vercel van **sin comillas** y necesitan *Redeploy* para aplicarse.
- Vercel Web Analytics cuenta las visitas. Se activa en el panel de Vercel y necesita un despliegue posterior.
- Límites: 1 $ al día para los tres juegos (`DAILY_BUDGET_USD`) y 200 mensajes por IP; cada apertura de «Turno de noche» cuenta como 5.
- El desarrollo local con las claves de Upstash comparte base de datos y presupuesto con producción.
- Para cerrar: `GAME_ENABLED=false` y *Redeploy*. En seco: desactivar la clave en OpenAI.
- Un 500 en toda la API suele ser una variable ausente o mal escrita; el motivo sale en los logs de Vercel.

## Trampas

- En Windows, Vitest falla si la ruta empieza por `c:` en minúscula; por eso existe `scripts/test.mjs`.
- `next dev` no admite dos instancias a la vez. Si el usuario tiene la suya en el 3000, no la pares: usa `npm run build` y `npx next start -p 3123`, que exige `IP_SALT` y Redis.
- Los `.mts` temporales dentro del proyecto entran en el typecheck del build. Bórralos al terminar.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
