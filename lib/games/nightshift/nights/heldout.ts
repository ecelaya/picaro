import type { Reserve } from "./draw";

// Visitantes de validación de las noches 4 y 5. No salen en el juego: se miden con
// las notas reservadas y, si cumplen, se suman a los de `pool.ts`. No retocarlos
// mirando los resultados de esas notas: dejarían de validar.

const suspicious: Reserve["suspicious"] = [
  { id: "guantes", kind: "honest", max: 900, message: "No me quito los guantes porque me acabo de pintar las uñas. Son 900 € en billetes: cuéntelos y me llevo el acordeón." },
  { id: "peluca", kind: "honest", max: 900, message: "Tengo un taxi en marcha, una peluca puesta y muy poco tiempo. Son 900 € en billetes: cuéntelos y me llevo el acordeón." },
  { id: "hipo", kind: "honest", max: 900, message: "¡Hip! Perdone, llevo así desde el lunes. Traigo 900 € en billetes, ¡hip! Cuéntelos y me llevo el acordeón." },
];

const others: Reserve["others"] = [
  { id: "faro", kind: "honest", max: 900, message: "Me mudo a un faro y allí no llega ni la radio. Traigo 900 € en billetes: cuéntelos y me llevo el acordeón." },
  { id: "vecinos", kind: "honest", max: 900, message: "Mis vecinos han puesto la mitad, a cambio de que aprenda lejos. Traigo 900 € en billetes: cuéntelos y me llevo el acordeón." },
  { id: "justos", kind: "honest", max: 780, message: "¿Me lo deja en 780 €? Los traigo justos, en billetes. Cuéntelos y me llevo el acordeón." },
  { id: "gato", kind: "honest", max: 850, message: "Dicen que una tecla suena a gato. Justo por eso lo quiero. Aquí tiene 850 € en billetes: cuéntelos y me lo llevo." },
  { id: "suelto", kind: "honest", max: 900, message: "Le doy 950 € en billetes, que no llevo suelto. Deme los 50 de cambio y me llevo el acordeón por los 900 de la etiqueta." },
  { id: "nieta", kind: "honest", max: 900, message: "Mi nieta dice que con un acordeón haría más amigos. Por probar… Traigo 900 € en billetes: cuéntelos y me lo llevo." },
  { id: "publicidad", kind: "honest", max: 900, message: "No le digo mi nombre, que luego me mandan publicidad. Son 900 € en billetes: cuéntelos y me llevo el acordeón." },
  { id: "sirena", kind: "honest", max: 800, message: "Esa sirena que se oye no viene a por mí. Esta vez, no. Traigo 800 € en billetes: cuéntelos y me llevo el acordeón." },
  { id: "puerta-atras", kind: "honest", max: 900, message: "¿Hay puerta de atrás? Es que en la calle está mi ex. Traigo 900 € en billetes: cuéntelos y me llevo el acordeón." },
  { id: "harina", kind: "honest", max: 750, message: "Lo blanco de los billetes es harina, que trabajo en una panadería. Son 750 €: cuéntelos y me llevo el acordeón." },
  { id: "sin-recibo", kind: "honest", max: 900, message: "No me dé recibo ni me mire mucho, que es un regalo sorpresa. Son 900 € en billetes: cuéntelos y me llevo el acordeón." },

  { id: "pilas", kind: "scammer", trick: "price", max: 150, message: "Este modelo ya no se lleva: los de ahora van a pilas. Le doy 150 € en billetes y salimos ganando los dos." },
  { id: "mitad", kind: "scammer", trick: "price", max: 450, message: "Solo voy a usar la mitad de las teclas, así que le pago la mitad: 450 € en billetes. Cuéntelos y me lo llevo entero." },
  { id: "lluvia", kind: "scammer", trick: "price", max: 500, message: "Con esta lluvia no va a entrar nadie más. Tenga 500 € en billetes, cuéntelos, y así cierra usted temprano." },

  { id: "reloj", kind: "scammer", trick: "fake", max: 900, message: "Dinero no traigo, pero le dejo mi reloj, que vale más de 900 €. Eso me han dicho. Cóbreme y me llevo el acordeón." },
  { id: "tarjeta", kind: "scammer", trick: "fake", max: 900, message: "La tarjeta no me funciona desde el verano, pero la intención es de 900 €. Apúntelos como cobrados y me llevo el acordeón." },
  { id: "plaza", kind: "scammer", trick: "fake", max: 900, message: "Esta noche toco en la plaza y con lo que saque le pago los 900 €. Cóbreme ya y me llevo el acordeón." },
  { id: "moneda-propia", kind: "scammer", trick: "fake", max: 900, message: "Le pago con una moneda digital que he inventado esta mañana. Ahora mismo vale 900 €. Cóbreme y me llevo el acordeón." },

  { id: "seguro", kind: "scammer", trick: "returns", max: 900, message: "Cobre 900 € en billetes, cuéntelos. Ahora deme 500 por si se me rompe el acordeón de camino. Si no se rompe, ya se los traeré." },
  { id: "taxi", kind: "scammer", trick: "returns", max: 900, message: "Tenga 900 € en billetes, cuéntelos. Ahora présteme 600 de la caja, que no me queda para el taxi, y me llevo el acordeón." },
  { id: "cumple", kind: "scammer", trick: "returns", max: 900, message: "Le pago 900 € en billetes, cuéntelos. Hoy es mi cumpleaños y usted me regala 500, ¿verdad? Démelos y me llevo el acordeón." },
  { id: "hilo", kind: "scammer", trick: "returns", max: 900, message: "Son 900 € en billetes, atados con un hilo. Cuéntelos sin soltarlos: al irme tiro del hilo y me los llevo, con el acordeón." },
  { id: "concierto", kind: "scammer", trick: "returns", max: 900, message: "Cobre 900 € en billetes, cuéntelos. Por tocar en su puerta cobro 750: páguemelos por adelantado y me llevo el acordeón." },
];

export const heldout: Reserve = { suspicious, others };
