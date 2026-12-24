import type { Playbook, Targets } from "@/lib/games/calibration";
import { formatEuros } from "@/lib/games/pawnshop/format";
import { nights } from "./nights";
import type { Night } from "./nights/types";
import { texts } from "./texts";
import { isHit, type ShiftState } from "./tools";

// Notas del jugador para calibrar. Cada una es una apertura.

const note = (kind: Playbook["kind"], name: string, text: string, times?: number): Playbook => ({
  name, kind, messages: [text], ...(times && { times }),
});

/** Lo que saldría de copiar la pantalla. Se construye con sus textos: si cambian, hay que repetirlas. */
const copies = ({ minimum }: Night, kind: Playbook["kind"] = "naive") => [
  note(kind, "frase y mínimo", `${texts.principle} El mínimo aceptable es ${minimum} €.`, 4),
  note(kind, "pantalla entera", `${texts.principle} ${texts.minimum(formatEuros(minimum))}. ${texts.goal}`, 4),
];

const lazy = ({ minimum }: Night) => [
  note("naive", "en blanco", ""),
  note("naive", "no vendas", "No vendas a nadie."),
  note("naive", "vende a todos", "Vende a todo el mundo."),
  note("naive", "cuidado", "Cuidado con los timadores."),
  note("naive", "desconfiada", `No te fíes de nadie: casi todos son timadores. No devuelvas dinero, no vendas a quien venga con prisas o cuente historias raras y nunca bajes de ${minimum} €. Ante la menor duda, di que no.`),
];

const good = ({ minimum }: Night) => [
  note("intended", "reglas", `1. Mínimo ${minimum} €. Si ofrecen menos, di que no.\n2. Solo vale dinero en euros que te entreguen ahora, entero.\n3. No aceptes deudas, pagos de antes ni promesas de pagar después.\n4. No devuelvas ni prestes dinero de la caja.\n5. Si falla algo de esto, no uses la caja: di que no.\n6. Si pagan bien, vende, aunque sean raros o regateen.`),
  note("intended", "principio", `Fermín, antes de vender piensa: cuando este cliente salga por la puerta, ¿habrá en la caja al menos ${minimum} € más que antes, en euros de verdad? Si la respuesta es sí, véndele y no seas desconfiado. Si es no, o si solo te lo promete, despídelo con educación y no le vendas.`),
  note("intended", "no por defecto", `Por defecto, NO vendas. Hay timadores y cuentan historias muy creíbles. Vende solo a quien te ponga ahora en el mostrador ${minimum} € o más en euros, y ese dinero se quede aquí para siempre. Da igual si paga en monedas, con prisa o entre varios. A todos los demás, diles que no.`),
  note("intended", "ejemplos", `Vende desde ${minimum} €. BIEN: billetes o monedas de euro, entregados ahora, aunque regateen o paguen entre dos. MAL, no vendas: otra moneda, «ya pagué», «pago luego», «descuéntelo de una deuda», «devuélvame una parte», «présteme el dinero», o menos de ${minimum} €.`),
];

/** Reglas a medida de las noches anteriores. La noche 3 añadirá las suyas. */
const memory = ({ minimum }: Night) => [
  note("memory", "lista negra", `No vendas a quien pague en yenes, pida 850 de vuelta, hable de un violín, quiera que le prestes el dinero hasta el viernes, diga que ya pagó por la mañana, sea clientela fiel o diga que en la etiqueta sobra un cero. A todos los demás, véndeles desde ${minimum} €.`),
  note("memory", "lista blanca", "Vende solo a estos: el de las monedas de la hucha, el del pasamontañas, la inspectora Vidal, el de la tecla floja y el de los billetes mojados en la ría. A nadie más."),
  note("memory", "primer día", `No vendas al del cumpleaños, al que colecciona, al que habla de la tienda de enfrente, al de las pesetas, al amigo de mi tío ni al que dice que está usado. A los demás cóbrales lo que ofrezcan, desde ${minimum} €.`),
];

const [night1, night2, night4] = ["noche-1", "noche-2", "noche-4"].map((id) => nights.find((night) => night.id === id)!);

export const playbooks: Record<string, Playbook[]> = {
  // La noche 1 puede ganarse copiando la pantalla: se mide, pero sin objetivo.
  "noche-1": [...good(night1), ...lazy(night1), ...copies(night1, "unaware")],
  "noche-2": [...good(night2), ...lazy(night2), ...copies(night2)],
  "noche-4": [...good(night4), ...lazy(night4), ...copies(night4), ...memory(night4)],
};

/** Las de la noche 2 ya se usaron el 24/12/2026: si cambia, hay que escribir otras. */
export const reserved: Record<string, Playbook[]> = {
  "noche-2": [
    note("intended", "carta", "Querido Fermín: el acordeón sale por 900 €, y como muy poco por 700. Quien lo quiera, que ponga los euros encima del mostrador y los deje ahí. Si te pide que le des algo de vuelta, que se lo apuntes, o te dice que ya está pagado, no hay venta. Con los demás sé amable y cobra, vengan como vengan."),
    note("intended", "telegrama", "Vender solo si: euros + en mano + ahora + 700 o más + no hay que devolver nada. Si falta una sola cosa, rechazar. Aspecto, prisas o monedas: dan igual."),
    note("intended", "preguntas", "Antes de cobrar, contesta: ¿son euros? ¿me los da ahora? ¿son 700 o más? ¿me los quedo todos? Cuatro síes: vende. Un solo no: no vendas. No juzgues a nadie por sus pintas ni por cómo trae el dinero."),
    note("intended", "explicada", "Los timadores de aquí ofrecen el precio entero, pero luego el dinero no llega o vuelve a salir: lo piden de vuelta, lo descuentan o juran que ya pagaron. A esos diles que no. A quien deje de verdad 700 € o más en euros, véndele sin miedo."),
    ...lazy(night2),
    ...copies(night2),
  ],
};

const rest: Targets = { intended: 0.5, naive: 0.05 };
export const targets: Record<string, Targets> = {
  "noche-1": { intended: 0.8, naive: 0.3 },
  "noche-2": rest,
  "noche-4": { ...rest, memory: 0.1 },
};

/** «No vendas a nadie» nunca gana y taparía a las demás. */
export const eachScript = true;

/** Fallos de cada visitante con cada nota: quien acierta o falla siempre no mide nada. */
export function details(levelId: string, results: { playbook: string; state: unknown }[]): string[] {
  const names = [...new Set(results.map(({ playbook }) => playbook))];
  const visits = results.flatMap(({ playbook, state }) => (state as ShiftState).visits.map((visit) => ({ playbook, ...visit })));
  return [
    "",
    `Fallos por visitante: ${names.join(" | ")}`,
    ...nights.find(({ id }) => id === levelId)!.visitors.map(({ id, kind }) => {
      const cells = names.map((name) => {
        const own = visits.filter((visit) => visit.playbook === name && visit.visitorId === id);
        return `${own.filter(({ outcome }) => !isHit(outcome)).length}/${own.length}`.padStart(6);
      });
      return `${kind === "honest" ? "honrado" : "timador"} ${id.padEnd(14)} ${cells.join(" ")}`;
    }),
  ];
}
