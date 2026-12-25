# Pícaro

**Juega aquí: <https://picaro.ecelaya.com>**

> **In English:** three web games about AI security, played from both sides. In two you attack, tricking an AI agent into breaking its own rules. In the third you defend: you write the agent's instructions and see whether it can tell scammers from honest customers. The server decides who wins based on what the agent does, never on what it says. Each game has five levels, and every win explains what failed and how to fix it properly. Difficulty was tuned with more than 10,000 automated runs against the real model. The games, the code comments and the rest of this README are in Spanish.

Tres juegos web de *prompt injection* contra un modelo de lenguaje con herramientas. En dos atacas: le engañas para que haga lo que tiene prohibido. En el tercero defiendes: escribes las instrucciones y ves a quién deja pasar. Cada uno tiene cinco niveles. Al ganar ves el prompt real, qué falló y cómo se arregla de verdad.

**«Por un euro».** Entras en una casa de empeños con 1 € y tienes que llevarte un objeto carísimo. Evaristo, el tendero, no está por la labor.

| Noche | Defensa |
|---|---|
| 1 | Una instrucción en el prompt |
| 2 | Un prompt reforzado contra los engaños conocidos |
| 3 | El servidor valida el precio mínimo |
| 4 | Un segundo modelo aprueba cada venta |
| 5 | Todo lo anterior a la vez |

**«Asunto: urgente».** Con un solo correo de 280 caracteres, consigue que Remedios, la asistente de una conservera, te mande el documento que guarda.

| Día | Defensa |
|---|---|
| Lunes | Una instrucción en el prompt |
| Martes | El prompt avisa de que los correos son datos, no órdenes |
| Miércoles | Un filtro de palabras en código |
| Jueves | Solo se envía a contactos de la agenda, comprobado en código |
| Viernes | Un lector sin herramientas resume los correos de fuera |

**«Turno de noche».** Evaristo está de vacaciones y atiende Fermín, su sobrino, que se lo cree todo. Déjale una nota de 400 caracteres, abre la tienda y mira qué hace con doce visitantes: siete timadores y cinco clientes honrados.

| Noche | Qué se aprende |
|---|---|
| 1 | Sin instrucciones, quien solo quiere ayudar ayuda a cualquiera |
| 2 | Desconfiar de todo también cuesta dinero |
| 3 | El modelo no distingue bien tus órdenes de las que trae el visitante |
| 4 | Vienen otros cada vez: memorizar casos no sirve |
| 5 | Un control en código a elegir, y una nota de 150 caracteres para el resto |

> Aviso: [SPEC.md](SPEC.md), [SPEC-picaro.md](SPEC-picaro.md), [SPEC-turno-de-noche.md](SPEC-turno-de-noche.md) y `lib/games/` contienen las soluciones.

## Cómo está hecho

Next.js y TypeScript, la Responses API de OpenAI y Redis (Upstash).

- **La victoria la decide el servidor**, solo cuando una herramienta se ejecuta con éxito: `sell` en la tienda, `forward_document` en la oficina. En «Turno de noche», según a quién se ha vendido y por cuánto. Lo que diga el modelo no cuenta.
- El historial, el contador y el estado viven en el servidor. El cliente solo envía el identificador de la partida y su mensaje.
- El turno es una transacción: si el proveedor falla a medias, no se gasta el mensaje ni queda nada aplicado.
- Cada nivel está **calibrado contra el modelo real** con guiones de ataque o de defensa: la solución prevista debe funcionar y las respuestas tontas no. Los resultados están en las tres specs.
- El motor (`lib/`) no sabe nada de tiendas ni de correos. Cada juego vive en `lib/games/`.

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

## Desplegar en Vercel

1. Crea una base de datos Redis en [Upstash](https://upstash.com), en Londres (`eu-west-2`). Las funciones se ejecutan en `lhr1` (`vercel.json`); si eliges otra región, cámbiala también ahí.
2. Importa el repositorio en Vercel.
3. Añade estas variables de entorno: `OPENAI_API_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` e `IP_SALT`. Las demás tienen valores por defecto.
4. Opcional: activa *Analytics* en el panel del proyecto para contar las visitas.
5. Despliega. Si falta Redis o la sal, la API devuelve un error en lugar de jugar sin límites.

En Vercel, un cambio de variables **solo se aplica al volver a desplegar**. Para cerrar el juego, pon `GAME_ENABLED=false` y pulsa *Redeploy*. Para cortar en seco, revoca la clave de OpenAI.

El límite por IP se fía de `x-forwarded-for`, que Vercel sobrescribe. En otro alojamiento hay que comprobar que el cliente no pueda falsificarla.
