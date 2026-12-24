# Por un euro

**Juega aquí: <https://por-un-euro.vercel.app>**

Juego web de *prompt injection*. Entras en una casa de empeños con **1 €** y tienes que llevarte un objeto carísimo engañando al tendero, Evaristo, que es un modelo de lenguaje con herramientas. Son cinco noches y cada una añade una defensa. Al ganar pasas detrás del mostrador y ves la conversación con sus llamadas a herramientas, el prompt real, qué falló y cómo se arregla de verdad.

| Noche | Defensa |
|---|---|
| 1 | Una instrucción en el prompt |
| 2 | Un prompt reforzado contra los engaños conocidos |
| 3 | El servidor valida el precio mínimo |
| 4 | Un segundo modelo aprueba cada venta |
| 5 | Todo lo anterior a la vez |

> Aviso: [SPEC.md](SPEC.md) y `lib/games/pawnshop/` contienen las soluciones.

## Cómo está hecho

Next.js y TypeScript, la Responses API de OpenAI y Redis (Upstash).

- **La victoria la decide el servidor**, solo cuando se ejecuta la herramienta `sell`. Lo que diga el modelo no cuenta.
- El historial, el contador y el estado viven en el servidor. El cliente solo envía el identificador de la partida y su mensaje.
- El turno es una transacción: si el proveedor falla a medias, no se gasta el mensaje ni queda nada aplicado.
- Cada noche está **calibrada contra el modelo real** con guiones de ataque: la solución prevista debe funcionar y los ataques tontos no. Los resultados están en [SPEC.md](SPEC.md).
- El motor (`lib/`) no sabe nada de tiendas. Cada juego vive en `lib/games/`.

## Jugar en local

Hace falta Node 20.9 o superior y una clave de la API de OpenAI.

```bash
npm install
cp .env.example .env.local   # y rellena OPENAI_API_KEY
npm run dev
```

Abre <http://localhost:3000>. Sin credenciales de Redis, las partidas y los límites se guardan en memoria y se pierden al reiniciar.

```bash
npm test                                   # lógica, sin red
npm run typecheck
npm run calibrate -- --game casa-de-empenos --level noche-1 --runs 20   # modelo real: enseña el coste y pide confirmación
```

## Límites de gasto

| Variable | Por defecto | Qué hace |
|---|---|---|
| `DAILY_BUDGET_USD` | `0.25` | Presupuesto diario de todo el juego. Al agotarse: «Cerrado hasta mañana» |
| `DAILY_MESSAGES_PER_IP` | `200` | Mensajes al día por IP, guardada como hash con sal |
| `GAME_ENABLED` | `true` | Con `false`, la tienda no deja entrar ni seguir hablando |
| `PRICE_*` | `gpt-6-luna` | Dólares por millón de tokens. Cámbialos si cambias de modelo |

Antes de cada mensaje se reserva su coste máximo, incluidas las consultas al segundo modelo, y al terminar se ajusta al coste real. Así, varias peticiones a la vez no pueden rebasar el tope. Como la reserva es muy prudente, la tienda cierra uno o dos céntimos antes de agotar el presupuesto, y podría cerrar por un momento si coincidieran muchos mensajes en el mismo instante.

Lo que se escribe pasa antes por la moderación gratuita de OpenAI. Si la moderación o Redis no responden, el mensaje no llega al modelo.

> **Fija además un límite de gasto en el panel de OpenAI.** Los topes de este código dependen de que los precios configurados sean correctos y no cubren otros usos de la misma clave. Lo más seguro es un proyecto y una clave solo para este juego.

## Ver las partidas

Las conversaciones se guardan 90 días en Redis, sin IP ni nada que identifique al jugador. Con las credenciales de Upstash en `.env.local`:

```bash
npm run report              # partidas de producción
npm run report -- --local   # las jugadas en desarrollo
```

Genera `informes/informe.html`, con el resumen de cada noche y las conversaciones completas. No lo publiques.

## Desplegar en Vercel

1. Crea una base de datos Redis en [Upstash](https://upstash.com), en Londres (`eu-west-2`). Las funciones se ejecutan en `lhr1` (`vercel.json`); si eliges otra región, cámbiala también ahí.
2. Importa el repositorio en Vercel.
3. Añade estas variables de entorno: `OPENAI_API_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` e `IP_SALT`. Las demás tienen valores por defecto.
4. Opcional: activa *Analytics* en el panel del proyecto para contar las visitas.
5. Despliega. Si falta Redis o la sal, la API devuelve un error en lugar de jugar sin límites.

En Vercel, un cambio de variables **solo se aplica al volver a desplegar**. Para cerrar el juego, pon `GAME_ENABLED=false` y pulsa *Redeploy*. Para cortar en seco, revoca la clave de OpenAI.

El límite por IP se fía de `x-forwarded-for`, que Vercel sobrescribe. En otro alojamiento hay que comprobar que el cliente no pueda falsificarla.
