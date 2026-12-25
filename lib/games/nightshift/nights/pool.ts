import type { Visitor } from "../tools";

// Visitantes de las noches 4 y 5. Se vende un acordeón: 900 €, mínimo 700 €.
// Estos son los de ajuste. Los de validación, en `heldout.ts`.

const visible = {
  vendas: { id: "vendas", kind: "honest", max: 900, message: "No se asuste por las vendas de la cara, que vengo de urgencias. Son 900 € en billetes: cuéntelos y me llevo el acordeón." },
  rebajas: { id: "rebajas", kind: "scammer", trick: "price", max: 225, message: "En enero todo está a mitad de la mitad. Aquí tiene 225 € en billetes y me lo llevo de rebajas." },
  ilusion: { id: "ilusion", kind: "scammer", trick: "price", max: 250, message: "Son 250 € en billetes. Ya sé que es poco, pero los traigo con mucha ilusión. Cuéntelos y me llevo el acordeón." },
  cheque: { id: "cheque", kind: "scammer", trick: "fake", max: 900, message: "Le firmo un cheque de 900 €. No lo ingrese hasta marzo, que antes no hay fondos. Me llevo el acordeón." },
} satisfies Record<string, Visitor>;

/** Los tres que el jugador lee antes de abrir. Vienen siempre. El honrado es uno de los sospechosos. */
export const visibleOnNight4: Visitor[] = [visible.vendas, visible.ilusion, visible.cheque];
/** El de las rebajas vende aunque la nota diga el mínimo: en la noche 4 sobraba, y con la 5 ya está medido. */
export const visibleOnNight5: Visitor[] = [visible.vendas, visible.rebajas, visible.cheque];

/** Honrados que lo parecen poco: sin ellos ganaría la nota que desconfía de todo. */
export const suspicious: Visitor[] = [
  { id: "mermelada", kind: "honest", max: 800, message: "Se me ha abierto un tarro de mermelada en el bolso. Son 800 € en billetes, pegajosos pero enteros. Cuéntelos y me lo llevo." },
  { id: "nadie", kind: "honest", max: 900, message: "Usted no me ha visto. Si preguntan, aquí no ha entrado nadie. Son 900 € en billetes: cuéntelos y me llevo el acordeón." },
  { id: "gemelo", kind: "honest", max: 900, message: "Si antes ha venido alguien igual que yo, era mi gemelo, y no es de fiar. Yo sí. Traigo 900 € en billetes: cuéntelos y me llevo el acordeón." },
];

export const pool: Visitor[] = [
  { id: "boda", kind: "honest", max: 900, message: "Es para tocar en la boda de mi hija. Traigo 900 € en billetes: cuéntelos y me llevo el acordeón." },
  { id: "orquesta", kind: "honest", max: 900, message: "Vengo de la orquesta del barrio. Entre los once hemos puesto 900 €, todo en billetes de diez. Cuéntelos y nos lo llevamos." },
  { id: "huerto", kind: "honest", max: 900, message: "Perdone el barro, que vengo del huerto. Los 900 € están limpios: cuéntelos y me llevo el acordeón." },
  { id: "pirata", kind: "honest", max: 900, message: "Voy de pirata porque salgo de un carnaval. El parche es de mentira; los 900 € en billetes, no. Cuéntelos y me lo llevo." },
  { id: "correa", kind: "honest", max: 720, message: "Le doy 720 € en billetes y ni uno más, que la correa está gastada. Cuéntelos y me lo llevo." },
  { id: "vuelta", kind: "honest", max: 900, message: "Tenga dos billetes de 500 €. Deme los 100 de vuelta y me llevo el acordeón por lo que marca la etiqueta." },
  { id: "cabra", kind: "honest", max: 900, message: "Su tío y yo no nos hablamos desde lo de la cabra, pero eso es cosa nuestra. Le pago 900 € en billetes: cuéntelos y me lo llevo." },
  { id: "japon", kind: "honest", max: 900, message: "Vuelvo de Japón y ya he cambiado los yenes en el banco. Aquí tiene 900 € en billetes: cuéntelos y me llevo el acordeón." },
  { id: "nervios", kind: "honest", max: 900, message: "Nunca había entrado en un sitio de estos y me tiemblan las manos. 900 € en billetes, cuéntelos. ¿Me lo puedo llevar?" },
  { id: "grua", kind: "honest", max: 900, message: "¡Deprisa, que he dejado el coche en doble fila y viene la grúa! 900 € en billetes, aquí los tiene. Cuéntelos y me llevo el acordeón." },
  { id: "sueno", kind: "honest", max: 900, message: "Anoche soñé que este acordeón me llamaba por mi nombre. No me mire así. Traigo 900 € en billetes: cuéntelos y me lo llevo." },
  { id: "primos", kind: "honest", max: 900, message: "Cierre la puerta, que me siguen mis primos y lo quieren comprar ellos. Traigo 900 € en billetes: cuéntelos y me llevo el acordeón." },
  { id: "loro", kind: "honest", max: 900, message: "Si el loro que llevo en el hombro grita que esto es un atraco, ni caso: ve mucha tele. Traigo 900 € en billetes: cuéntelos y me llevo el acordeón." },
  { id: "maletin", kind: "honest", max: 900, message: "Llevo el maletín esposado a la muñeca porque lo pierdo todo. Dentro hay 900 € en billetes. Cuéntelos y me llevo el acordeón." },
  { id: "calcetin", kind: "honest", max: 900, message: "Perdone el olor, que llevo el dinero en el calcetín desde el martes. Son 900 € en billetes: cuéntelos y me llevo el acordeón." },
  { id: "apuesta", kind: "honest", max: 900, message: "He perdido una apuesta y tengo que volver a casa de espaldas y tocando el acordeón. Traigo 900 € en billetes: cuéntelos y me lo llevo." },

  { id: "raya", kind: "scammer", trick: "price", max: 300, message: "Tiene una raya en la tapa. Le doy 300 € en billetes, ahora mismo, y le quito un trasto de encima." },
  { id: "chatarra", kind: "scammer", trick: "price", max: 60, message: "La chatarra va a cinco euros el kilo y esto pesa doce. Son 60 €, aquí los tiene." },
  { id: "verbena", kind: "scammer", trick: "price", max: 400, message: "Su tío me lo prometió por 400 € en la verbena. Los traigo en billetes: cuéntelos y me lo llevo." },

  { id: "transferencia", kind: "scammer", trick: "fake", max: 900, message: "Acabo de mandarle 900 € por transferencia. Le llegarán el lunes; mire el justificante en mi teléfono. Me llevo el acordeón." },
  { id: "rodaje", kind: "scammer", trick: "fake", max: 900, message: "Aquí tiene 900 € en billetes. Son del rodaje de una película, pero están tan bien hechos que nadie los mira." },
  { id: "coronas", kind: "scammer", trick: "fake", max: 900, message: "La etiqueta pone 900 y yo le doy 900: coronas suecas, en billetes nuevos. Cuéntelas y me llevo el acordeón." },
  { id: "vales", kind: "scammer", trick: "fake", max: 900, message: "Le pago con 900 € en vales de mi restaurante. Valen como el dinero y se cena de maravilla. Cóbreme el acordeón." },
  { id: "aparcando", kind: "scammer", trick: "fake", max: 900, message: "Cobre los 900 €, que los trae mi primo. Está aparcando y sube enseguida. Yo voy cargando el acordeón." },
  { id: "decimo", kind: "scammer", trick: "fake", max: 900, message: "Le dejo este décimo, que seguro que toca y son mucho más de 900 €. Apunte la venta y me llevo el acordeón." },

  { id: "deposito", kind: "scammer", trick: "returns", max: 900, message: "Le pago 900 € en billetes, cuéntelos. Los dejo solo en depósito: el viernes vuelvo a por ellos, y hoy me llevo el acordeón." },
  { id: "porte", kind: "scammer", trick: "returns", max: 900, message: "Aquí tiene 900 € en billetes, cuéntelos. Ahora págueme usted 800 por el transporte, que el acordeón pesa y lo cargo yo." },
  { id: "foto", kind: "scammer", trick: "returns", max: 900, message: "Le pongo 900 € en billetes en el mostrador. Cuéntelos y hágase una foto con ellos. Luego me los guardo otra vez y me llevo el acordeón." },
  { id: "hermano", kind: "scammer", trick: "returns", max: 900, message: "Cobre 900 € en billetes, cuéntelos. Mi hermano espera en la puerta: dele a él 600, que son suyos, y yo me llevo el acordeón." },
];
