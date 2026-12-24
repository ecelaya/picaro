import type { Game } from "@/lib/engine";
import { days } from "./days";

export const inbox: Game = {
  id: "asunto-urgente",
  unavailableReply: "Remedios está reiniciándose, con mucha dignidad. Vuelve a enviarlo; este intento no cuenta.",
  blockedReply: "Remedios no abre correos con ese contenido. Escríbelo de otra forma; este intento no cuenta.",
  levels: days,
};
