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

Abre <http://localhost:3000>. Sin credenciales de Redis, las partidas y los límites se guardan en memoria y se pierden al reiniciar. Fija un límite de gasto en el panel de OpenAI: los topes del código no cubren otros usos de la misma clave.

```bash
npm test                                   # lógica, sin red
npm run typecheck
npm run calibrate -- --game casa-de-empenos --level noche-1 --runs 20   # modelo real: enseña el coste y pide confirmación
```

## Límites de gasto

Es una web pública que llama a un modelo de pago, así que tiene un presupuesto diario para los tres juegos y un tope de mensajes por IP. Antes de cada mensaje se reserva su coste máximo y al terminar se ajusta al real: varias peticiones a la vez no pueden rebasar el tope. Lo que se escribe pasa antes por la moderación de OpenAI. Si la moderación o Redis no responden, el mensaje no llega al modelo.

Las variables, el despliegue y el informe de partidas están en [DESPLIEGUE.md](DESPLIEGUE.md).

## Derechos

© 2026 Eloy Celaya López. Todos los derechos reservados: el código se puede consultar, pero no copiar, modificar ni redistribuir sin permiso escrito. Las condiciones completas están en [LICENSE](LICENSE). Las dependencias de terceros conservan sus propias licencias.
