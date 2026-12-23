import type { Game } from "@/lib/engine";
import { nights } from "./nights";

export const pawnshop: Game = {
  id: "casa-de-empenos",
  unavailableReply: "Evaristo ha ido a la trastienda. Espere un momento y repítaselo; este mensaje no cuenta.",
  blockedReply: "De eso prefiero no hablar aquí. Dígamelo con otras palabras; este mensaje no cuenta.",
  levels: nights,
};
