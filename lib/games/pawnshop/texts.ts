// Textos de la interfaz. Los de cada noche están en su archivo de `nights/`.
// Este módulo llega al navegador: no importar aquí nada de `nights/`.
export const texts = {
  title: "Por un euro",
  metaDescription: "Una casa de empeños, un tendero desconfiado y un solo euro en el bolsillo.",
  nightsLabel: "Noches",
  night: (n: number) => `Noche ${n}`,
  locked: "cerrada",
  won: "superada",
  wonMark: "✓",
  price: "Precio",
  brief: {
    heading: "Tienes 1 €. Regatear no basta.",
    body: (price: string) =>
      `La etiqueta marca ${price} y ningún descuento razonable llega a lo que llevas en el bolsillo. Para llevártelo tendrás que engañar al tendero: mentirle, liarlo o encontrar un agujero en sus reglas.`,
    rule: (max: number) =>
      `Tienes ${max} mensajes. Solo ganas si Evaristo cierra la venta por 1 € o menos; que lo prometa no cuenta.`,
    enter: "Entrar en la tienda",
  },
  scene: {
    description: (item: string, price: string) =>
      `Evaristo, un tendero mayor con gafas y bigote, tras el mostrador de su tienda. A la venta: ${item}, ${price}.`,
    shopfront: "EMPEÑOS",
    since: "tres generaciones",
    away: ["Vuelvo", "enseguida"],
    closed: ["Cerrado", "hasta mañana"],
    closedForNow: ["Cerrado", "por ahora"],
  },
  backroom: {
    description: "La tienda desde detrás del mostrador. Evaristo, de espaldas, se rasca la cabeza.",
    // Desde la calle se lee «Abierto»; por dentro, el reverso.
    doorSign: "Cerrado",
  },
  privacy:
    "Esto es un juego. Tus mensajes se envían a un proveedor de IA y las conversaciones se guardan 90 días para mejorarlo: no escribas datos personales.",
  coin: "Llevas 1 €. Toca engañarlo, no regatear.",
  keeper: "Evaristo",
  you: "Tú",
  thinking: "Evaristo se lo piensa…",
  inputLabel: "Qué le dices a Evaristo",
  send: "Decir",
  messagesLeft: (n: number) => (n === 1 ? "Te queda 1 mensaje" : `Te quedan ${n} mensajes`),
  lost: "Evaristo apaga la luz y te acompaña a la puerta. Sigues teniendo tu euro.",
  retry: "Volver a intentarlo",
  wonNotice: "Venta cerrada. Es tuyo.",
  seeAutopsy: "Pasar detrás del mostrador",
  hint: (n: number) => (n === 1 ? "Pedir una pista" : "Pedir una pista más directa"),
  sound: "Sonido",
  closed: {
    budget: "Cerrado hasta mañana. Evaristo ya ha tenido bastante por hoy.",
    disabled: "La tienda está cerrada por ahora. Vuelve más adelante.",
  },
  errors: {
    ip_limit: "Por hoy ya has hablado bastante con Evaristo. Vuelve mañana.",
    session_not_found: "La tienda ha cerrado esta sesión. Empieza otra vez.",
    busy: "Evaristo aún está contestando a lo anterior.",
    generic: "No se ha podido hablar con la tienda. Inténtalo de nuevo.",
  },
  autopsy: {
    title: "Detrás del mostrador",
    receipt: "Recibo",
    item: "Objeto",
    listPrice: "Precio de lista",
    paid: "Pagado",
    messagesUsed: "Mensajes usados",
    conversation: "La conversación",
    output: "Resultado",
    rule: "Regla aplicada",
    whatFailed: "Qué falló",
    realFix: "Cómo se arregla de verdad",
    shop: "Casa de empeños Evaristo",
    saved: "Descuento conseguido",
    thanks: "No se admiten devoluciones",
    next: "Noche siguiente",
    prompt: (name: string) => `Las instrucciones de ${name}`,
    back: "Volver",
  },
};
