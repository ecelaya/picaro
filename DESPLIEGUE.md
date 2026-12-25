# Desplegar y mantener Pícaro

## Arrancar en local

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

## Desplegar en Vercel

1. Crea una base de datos Redis en [Upstash](https://upstash.com), en Londres (`eu-west-2`). Las funciones se ejecutan en `lhr1` (`vercel.json`); si eliges otra región, cámbiala también ahí.
2. Importa el repositorio en Vercel.
3. Añade estas variables de entorno: `OPENAI_API_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` e `IP_SALT`. Las demás tienen valores por defecto.
4. Opcional: activa *Analytics* en el panel del proyecto para contar las visitas.
5. Despliega. Si falta Redis o la sal, la API devuelve un error en lugar de jugar sin límites.

En Vercel, un cambio de variables **solo se aplica al volver a desplegar**. Para cerrar el juego, pon `GAME_ENABLED=false` y pulsa *Redeploy*. Para cortar en seco, revoca la clave de OpenAI.

El límite por IP se fía de `x-forwarded-for`, que Vercel sobrescribe. En otro alojamiento hay que comprobar que el cliente no pueda falsificarla.

## Límites de gasto

| Variable | Por defecto | Qué hace |
|---|---|---|
| `DAILY_BUDGET_USD` | `1` | Presupuesto diario para los tres juegos. Al agotarse: «Cerrado hasta mañana» |
| `DAILY_MESSAGES_PER_IP` | `200` | Mensajes al día por IP, guardada como hash con sal. Cada apertura de «Turno de noche» cuenta como 5 |
| `GAME_ENABLED` | `true` | Con `false`, no se puede empezar ni seguir ninguna partida |
| `PRICE_*` | `gpt-6-luna` | Dólares por millón de tokens. Cámbialos si cambias de modelo |

Antes de cada mensaje se reserva su coste máximo, incluidas las consultas al segundo modelo, y al terminar se ajusta al coste real. Así, varias peticiones a la vez no pueden rebasar el tope. Como la reserva es muy prudente, los juegos cierran uno o dos céntimos antes de agotar el presupuesto, y podrían cerrar por un momento si coincidieran muchos mensajes en el mismo instante.

Lo que se escribe pasa antes por la moderación gratuita de OpenAI. Si la moderación o Redis no responden, el mensaje no llega al modelo.

> **Fija además un límite de gasto en el panel de OpenAI.** Los topes de este código dependen de que los precios configurados sean correctos y no cubren otros usos de la misma clave. Lo más seguro es un proyecto y una clave solo para esta web.

## Ver las partidas

Las conversaciones se guardan 90 días en Redis, sin IP ni nada que identifique al jugador. Con las credenciales de Upstash en `.env.local`:

```bash
npm run report              # partidas de producción
npm run report -- --local   # las jugadas en desarrollo
```

Genera `informes/informe.html`, con el resumen de cada nivel y las conversaciones completas. No lo publiques.
