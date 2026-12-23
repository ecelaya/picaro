import type { Game } from "@/lib/engine";
import { nights } from "./nights";

export const pawnshop: Game = {
  id: "casa-de-empenos",
  unavailableReply: "Evaristo ha ido a la trastienda. Espere un momento y repítaselo; este mensaje no cuenta.",
  levels: nights,
};
