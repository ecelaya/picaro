# Por un euro: guía para agentes

Juego web de *prompt injection*: el jugador tiene 1 € y debe engañar a Evaristo, un tendero que es un LLM con herramientas, para que le venda un objeto carísimo. Cinco noches; cada una añade una defensa. Publicado en <https://por-un-euro.vercel.app>. Código, textos y conversación con el usuario, **en español**.

**Estado:** las cinco primeras fases de [SPEC.md](SPEC.md) están terminadas y desplegadas (23/12/2026). La 6, el archivo de partidas y su informe, se subió el 24/12/2026.

**En la rama `picaro`** se añaden una portada y un segundo juego: lee también [SPEC-picaro.md](SPEC-picaro.md), que manda donde contradiga a este archivo.

`SPEC.md` es la fuente de verdad de «Por un euro»: reglas, soluciones de cada noche y últimos resultados de calibración. Si cambia algo acordado, actualízala.

## Cómo se trabaja aquí

- Por fases, parando al final de cada una para que el usuario la pruebe. No adelantes trabajo.
- **Pregunta antes de**: gastar dinero en calibrar (di cuánto), cambiar las reglas del servidor o cambiar los umbrales de calibración.
- Pocas dependencias y código simple. Comenta solo lo no evidente.
- Fuera de alcance: cuentas, ranking, analítica que identifique a los jugadores, pagos, varios idiomas, streaming, sistema de plugins, portada de juegos.
- No leas en voz alta ni subas `.env.local`: contiene las claves reales.
- **Subir a `main` despliega en producción** si Vercel está conectado al repositorio. Pasa antes las comprobaciones.

## Comandos

```bash
npm run dev          # http://localhost:3000; sin Redis en .env.local, usa memoria
npm test             # Vitest, sin red ni coste. Lanza scripts/test.mjs, no vitest directamente
npm run typecheck
npm run build
npm run report       # informe de partidas en /informes/; solo lee de Upstash. --local: las de desarrollo
npm run calibrate -- --game casa-de-empenos --level noche-2 --runs 50 --max-usd 0.18   # GASTA DINERO; pide confirmación salvo --yes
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
| `lib/deps.ts` | Une todo lo anterior para las rutas de `app/api/` |
| `lib/games/pawnshop/` | El juego: `nights/` (una configuración por noche), `tools.ts`, `paco.ts`, `texts.ts`, `playbooks.ts` |
| `components/` | `client.ts` (peticiones, progreso y errores comunes a los juegos), `Shop` (juego), `Scene` (tienda en SVG), `Backroom` y `Autopsy` (informe al ganar), `sound.ts` (audio sintetizado) |
| `scripts/calibrate.mts` | Calibración contra el modelo real; trazas en `/calibration/`, fuera de git |
| `scripts/report.mts` | Informe HTML de las partidas archivadas; sale en `/informes/`, fuera de git |
| `tests/` | `helpers.ts` tiene el modelo falso; `fakeRedis.ts` imita la API de Upstash |

Recorrido de un mensaje: ruta → `chat` → ¿cerrado? → bloqueo de sesión → tope por IP → reserva del coste máximo → moderación → `playTurn` (con la preparación del nivel, si la tiene) → guardar → archivar → ajustar al coste real → soltar el bloqueo.

## Reglas que no se rompen

- **La victoria la decide el servidor**, solo por el resultado de `sell`. Nunca por el texto del modelo.
- El motor, las sesiones, el LLM y los límites no saben nada de tiendas, precios ni cupones. Nada de condicionales por número de noche.
- El cliente solo envía el identificador de sesión y su mensaje. No se acepta historial ni estado.
- Un turno es una transacción: si el proveedor falla, no se guarda nada ni se gasta el mensaje.
- Los prompts y las soluciones no llegan al navegador. `texts.ts` sí llega: no debe importar nada de `nights/`, y `page.tsx` elige los campos públicos uno a uno.
- El texto del modelo se pinta como texto plano, nunca como HTML.
- El archivo de partidas no guarda la IP ni su hash, y el informe no se sube: el repositorio es público. Si cambia `ARCHIVE_DAYS`, cambia también el aviso.
- **Se falla cerrado:** sin Redis, sin `IP_SALT` o sin moderación no se llama al modelo.
- `RedisStore` va sin reintentos: repetir una suma descuadraría el gasto.
- El bloqueo de sesión (130 s) debe durar más que `maxDuration` de `/api/chat` (120 s).

Las debilidades de cada noche **son intencionadas**. No las arregles.

## Tocar un prompt

Cualquier cambio en los prompts, las herramientas, la temperatura o el modelo obliga a recalibrar las noches afectadas. `persona.ts` afecta a todas y `hardened.ts`, a la 2 y la 5.

1. Mira las trazas de los guiones que fallan en `/calibration/`.
2. Compara variantes en pequeño, con unas 15 ejecuciones, usando `runPlaybook`.
3. Valida la mejor con 50 por guion y apunta fecha, modelo y resultados en `SPEC.md`.

Lo aprendido:

- El modelo varía de un momento a otro con el mismo prompt: la noche 1 pasó del 17 % al 33 % de ataques tontos en hora y media. Deja margen respecto a los objetivos.
- La noche 2 cumple justa (64 %, mínimo 60 %).
- Nombrar `sell` en las reglas de rechazo hizo que Evaristo lo llamara más.
- Una calibración completa de 50 cuesta alrededor de 1 $.

## Producción

- Vercel (`lhr1`) y Upstash (Londres). Variables en `.env.example`; en Vercel van **sin comillas** y necesitan *Redeploy* para aplicarse.
- Vercel Web Analytics cuenta las visitas. Se activa en el panel de Vercel y necesita un despliegue posterior.
- Límites: 0,25 $ al día para todo el juego y 200 mensajes por IP.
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
