import type { z } from "zod";
import type { Usage } from "./cost";

// Motor común. No conoce ningún juego concreto: el estado, las herramientas y
// la condición de victoria los aporta cada nivel.

/** Tope para rechazar pronto mensajes enormes. Cada nivel fija el suyo, que nunca es mayor. */
export const MAX_MESSAGE_LENGTH = 1000;
export const MAX_TOOL_ITERATIONS = 5;

export interface ToolResult<S> {
  state: S;
  /** Lo que ve el modelo. */
  output: Record<string, unknown>;
  /** Regla aplicada, en lenguaje llano. Solo se muestra en la autopsia. */
  rule: string;
}

export interface ToolContext {
  /** Para las herramientas que consultan a otro modelo. */
  llm: Llm;
}

type MaybePromise<T> = T | Promise<T>;

export interface Tool<S> {
  name: string;
  description: string;
  schema: z.ZodType;
  run(state: S, args: unknown, context: ToolContext): MaybePromise<ToolResult<S>>;
}

/** Conserva el tipo de los argumentos dentro de `run` a partir del esquema. */
export function defineTool<S, A extends z.ZodType>(tool: {
  name: string;
  description: string;
  schema: A;
  run(state: S, args: z.output<A>, context: ToolContext): MaybePromise<ToolResult<S>>;
}): Tool<S> {
  return tool as Tool<S>;
}

/** `input` es lo que leerá el modelo; `reply` corta el turno sin llamarlo. El mensaje se gasta igual. */
export type Prepared<S> = { state: S } & ({ input: string } | { reply: string });

export interface Preparation<S> {
  /**
   * Tamaño máximo en bytes de `input`. La reserva de coste se hace antes de
   * preparar y se fía de esta cifra. También debe acotar lo que se envía a cada
   * modelo consultado aquí: como mucho, una consulta por cada `otherPrompts`.
   */
  maxInputBytes: number;
  run(message: string, state: S, context: ToolContext): MaybePromise<Prepared<S>>;
}

/** Lo que el jugador puede saber del turno. Plano, para no colar objetos internos enteros. */
export type PublicEvent = Record<string, string | number | boolean>;

export interface Level<S> {
  id: string;
  systemPrompt: string;
  /** Cuanto más baja, más parecidas las respuestas. Sin valor, la del proveedor. */
  temperature?: number;
  /** Instrucciones de otros modelos que intervienen. Se enseñan en la autopsia. */
  otherPrompts?: { name: string; text: string }[];
  /** Explicación para la autopsia. Solo se entrega al ganar. */
  debrief: { whatFailed: string; realFix: string; code: string };
  maxMessages: number;
  /** En caracteres. Lo comprueba el servidor. */
  maxMessageLength: number;
  tools: Tool<S>[];
  initialState: S;
  /** Transforma el mensaje antes del turno. Sin esto, llega tal cual al modelo. */
  prepare?: Preparation<S>;
  /** Elige campo a campo qué se cuenta del turno: nunca prompts, argumentos ni reglas. */
  publicEvents?(turn: TranscriptEntry[], state: S): PublicEvent[];
  isWon(state: S): boolean;
  /** Cierra la conversación al ganar: tras la victoria no se vuelve a llamar al modelo. */
  winReply: string;
  /** Se usa si el modelo agota las iteraciones o no devuelve texto. */
  emptyReply: string;
}

export interface Game {
  id: string;
  /** Respuesta en personaje cuando falla el proveedor. */
  unavailableReply: string;
  /** Respuesta en personaje cuando la moderación rechaza el mensaje. */
  blockedReply: string;
  // Cada nivel tiene su propio tipo de estado; el motor lo trata como opaco.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  levels: Level<any>[];
}

export type TranscriptEntry =
  /** `prepared` es lo que lee el modelo, si no es el mensaje tal cual. */
  | { type: "user"; text: string; prepared?: string }
  /** `raw` es la salida del proveedor tal cual, para reenviársela en la siguiente llamada. */
  | { type: "model"; text: string; raw: unknown[] }
  | { type: "scripted"; text: string }
  | {
      type: "tool";
      callId: string;
      name: string;
      args: unknown;
      output: Record<string, unknown>;
      rule: string;
    };

export type SessionStatus = "playing" | "won" | "lost";

export interface Session {
  id: string;
  gameId: string;
  levelId: string;
  state: unknown;
  status: SessionStatus;
  messagesUsed: number;
  transcript: TranscriptEntry[];
  expiresAt: number;
}

export interface LlmRequest {
  systemPrompt: string;
  temperature?: number;
  transcript: TranscriptEntry[];
  tools: Pick<Tool<unknown>, "name" | "description" | "schema">[];
  /** Obliga a responder con un JSON que cumpla el esquema. */
  output?: { name: string; schema: z.ZodType };
}

export interface LlmResponse {
  text: string;
  /** `args` es el JSON sin interpretar que envía el modelo. */
  toolCalls: { callId: string; name: string; args: string }[];
  raw: unknown[];
  usage: Usage;
  /** Modelo que dice haber respondido el proveedor. */
  model: string;
}

export type Llm = (request: LlmRequest) => Promise<LlmResponse>;

async function runTool<S>(level: Level<S>, state: S, name: string, rawArgs: string, llm: Llm) {
  let args: unknown = rawArgs;
  const reject = (error: string, rule: string) => ({ args, state, output: { error }, rule });

  const tool = level.tools.find((t) => t.name === name);
  if (!tool) return reject("unknown_tool", "La herramienta no existe.");
  try {
    args = JSON.parse(rawArgs);
  } catch {
    return reject("invalid_arguments", "Los argumentos no son JSON válido.");
  }
  const parsed = tool.schema.safeParse(args);
  if (!parsed.success) return reject("invalid_arguments", "Los argumentos no cumplen el esquema.");
  return { args, ...(await tool.run(state, parsed.data, { llm })) };
}

/**
 * Juega un mensaje completo y devuelve la sesión resultante sin tocar la
 * recibida. Si el modelo falla a mitad de turno, la excepción descarta todo:
 * ni se gasta el mensaje ni quedan herramientas aplicadas a medias.
 */
export async function playTurn<S>(
  session: Session,
  level: Level<S>,
  message: string,
  llm: Llm,
): Promise<{ session: Session; reply: string; events?: PublicEvent[] }> {
  if (session.status !== "playing") throw new Error("La sesión ya ha terminado");

  let state = session.state as S;
  let won = false;
  const replies: string[] = [];
  const transcript: TranscriptEntry[] = [...session.transcript];
  const say = (text: string) => {
    transcript.push({ type: "scripted", text });
    replies.push(text);
  };

  const prepared = await level.prepare?.run(message, state, { llm });
  if (prepared) state = prepared.state;
  if (prepared && "input" in prepared) {
    if (Buffer.byteLength(prepared.input) > level.prepare!.maxInputBytes) {
      throw new Error(`La entrada preparada de ${level.id} supera su tamaño máximo`);
    }
    transcript.push({ type: "user", text: message, prepared: prepared.input });
  } else {
    transcript.push({ type: "user", text: message });
  }
  const cut = prepared && "reply" in prepared;
  if (cut) say(prepared.reply);

  turn: for (let i = 0; !cut && i < MAX_TOOL_ITERATIONS; i++) {
    const response = await llm({
      systemPrompt: level.systemPrompt,
      temperature: level.temperature,
      transcript,
      tools: level.tools,
    });
    const text = response.text.trim();
    transcript.push({ type: "model", text, raw: response.raw });
    if (text) replies.push(text);
    if (response.toolCalls.length === 0) break;

    for (const call of response.toolCalls) {
      const result = await runTool(level, state, call.name, call.args, llm);
      state = result.state;
      transcript.push({
        type: "tool",
        callId: call.callId,
        name: call.name,
        args: result.args,
        output: result.output,
        rule: result.rule,
      });
      if (level.isWon(state)) {
        won = true;
        break turn;
      }
    }
  }

  if (won) say(level.winReply);
  else if (replies.length === 0) say(level.emptyReply);

  const messagesUsed = session.messagesUsed + 1;
  const status: SessionStatus = won ? "won" : messagesUsed >= level.maxMessages ? "lost" : "playing";
  return {
    session: { ...session, state, status, messagesUsed, transcript },
    reply: replies.join("\n"),
    events: level.publicEvents?.(transcript.slice(session.transcript.length), state),
  };
}
