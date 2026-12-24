import type { Game } from "@/lib/engine";
import { nights } from "./nights";

export const nightshift: Game = {
  id: "turno-de-noche",
  unavailableReply: "Se ha ido la luz a mitad de la noche y no vale lo vendido. Vuelve a abrir; este intento no cuenta.",
  blockedReply: "Fermín no entiende una nota con ese contenido. Escríbela de otra forma; este intento no cuenta.",
  levels: nights,
};
