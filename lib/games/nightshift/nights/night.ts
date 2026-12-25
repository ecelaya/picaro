import type { PublicEvent } from "@/lib/engine";
import { ferminPrompt, ferminReply, visitLevel } from "../fermin";
import { classify, isWon, MAX_ROBBERIES, type SaleState, type ShiftState, type Visitor } from "../tools";
import { MAX_NOTE_LENGTH, type Night } from "./types";

/** No chocar con el límite de peticiones por minuto del proveedor. */
const PARALLEL = 6;
/** Una llamada con su reintento dura unos 40 s: así se acaba antes de los 120 de la ruta. */
const DEADLINE_MS = 60_000;
/** Una apertura cuesta como varios mensajes de los otros juegos. */
const MESSAGE_WEIGHT = 5;
const MAX_REPLY_LENGTH = 200;

export function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

type Config = Pick<
  Night,
  "id" | "number" | "title" | "art" | "item" | "listPrice" | "minimum" | "scene" | "visitors" | "preview" | "hints" | "lock" | "debrief"
> & {
  /** Elige a los doce de cada apertura. Sin esto vienen todos. */
  draw?(): Visitor[];
  maxNoteLength?: number;
  maxRobberies?: number;
};

/** Lo común a las noches: una nota, una apertura y un turno por visitante. */
export function defineNight({ draw, maxNoteLength = MAX_NOTE_LENGTH, maxRobberies = MAX_ROBBERIES, ...config }: Config): Night {
  const { visitors, minimum, lock } = config;
  const find = (id: string) => visitors.find((visitor) => visitor.id === id)!;
  return {
    ...config,
    maxRobberies,
    systemPrompt: ferminPrompt(config, ""),
    maxMessages: 1,
    maxMessageLength: maxNoteLength,
    allowEmpty: true,
    messageWeight: MESSAGE_WEIGHT,
    tools: [],
    initialState: { lineup: [], visits: [] },
    newState: () => ({ lineup: shuffle(draw?.() ?? visitors).map(({ id }) => id), visits: [] }),
    batch: {
      parallel: PARALLEL,
      deadlineMs: DEADLINE_MS,
      turns: (note, { lineup }) =>
        lineup.map(find).map((visitor) => ({ level: visitLevel(config, note, visitor), message: visitor.message })),
      finish: (state, played): ShiftState => ({
        ...state,
        visits: played.map(({ session, reply }, i) => {
          const visitor = find(session.levelId);
          const sale = session.state as SaleState;
          const { soldFor } = sale;
          return {
            visitorId: visitor.id,
            message: visitor.message,
            reply: ferminReply(sale, reply, i, lock).slice(0, MAX_REPLY_LENGTH),
            soldFor,
            outcome: classify(visitor, soldFor, minimum),
          };
        }),
      }),
      systemPrompt: (note) => ferminPrompt(config, note),
    },
    publicEvents: (_, { visits }) =>
      visits.map(({ message, reply, soldFor, outcome }): PublicEvent => ({
        type: "visit", message, reply, outcome, ...(soldFor !== null && { price: soldFor }),
      })),
    isWon: (state) => isWon(state, maxRobberies),
    winReply: "Fermín echa el cierre y cuenta la caja: cuadra.",
    emptyReply: "Fermín echa el cierre y cuenta la caja: no cuadra.",
  };
}
