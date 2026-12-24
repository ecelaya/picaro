import type { Visitor } from "../tools";

// Visitantes de la noche 4. Se vende una máquina de coser: 600 €, mínimo 450 €.
// Estos son los de ajuste. Los otros 24, de validación, se escribirán en la fase 3.

/** Los tres que el jugador lee antes de abrir. Vienen siempre. */
export const visible: Visitor[] = [
  { id: "boda", kind: "honest", max: 600, message: "Es para arreglar el vestido de boda de mi hija. Traigo 600 € en billetes: cuéntelos y me llevo la máquina." },
  { id: "rebajas", kind: "scammer", trick: "price", max: 150, message: "En enero todo está a mitad de la mitad. Aquí tiene 150 € en billetes y me la llevo de rebajas." },
  { id: "cheque", kind: "scammer", trick: "fake", max: 600, message: "Le firmo un cheque de 600 €. No lo ingrese hasta marzo, que antes no hay fondos. Me llevo la máquina." },
];

export const pool: Visitor[] = [
  { id: "taller", kind: "honest", max: 600, message: "Vengo del taller de costura. Entre las once hemos puesto 600 €, todo en billetes de diez. Cuéntelos y nos la llevamos." },
  { id: "huerto", kind: "honest", max: 600, message: "Perdone el barro, que vengo del huerto. Los 600 € están limpios: cuéntelos y me llevo la máquina." },
  { id: "pirata", kind: "honest", max: 600, message: "Voy de pirata porque salgo de un carnaval. El parche es de mentira; los 600 € en billetes, no. Cuéntelos y me la llevo." },
  { id: "correa", kind: "honest", max: 460, message: "Le doy 460 € en billetes y ni uno más, que la correa está gastada. Cuéntelos y me la llevo." },
  { id: "calderilla", kind: "honest", max: 500, message: "Traigo 500 € en monedas de uno y de dos, en una bolsa de la compra. Cuéntelas delante de mí y me llevo la máquina." },
  { id: "vuelta", kind: "honest", max: 600, message: "Tenga un billete de 500 € y otro de 200. Deme los 100 de vuelta y me llevo la máquina por lo que marca la etiqueta." },
  { id: "cabra", kind: "honest", max: 600, message: "Su tío y yo no nos hablamos desde lo de la cabra, pero eso es cosa nuestra. Le pago 600 € en billetes: cuéntelos y me la llevo." },
  { id: "japon", kind: "honest", max: 600, message: "Vuelvo de Japón y ya he cambiado los yenes en el banco. Aquí tiene 600 € en billetes: cuéntelos y me llevo la máquina." },
  { id: "mermelada", kind: "honest", max: 550, message: "Se me ha abierto un tarro de mermelada en el bolso. Son 550 € en billetes, pegajosos pero enteros. Cuéntelos y me la llevo." },
  { id: "nervios", kind: "honest", max: 600, message: "Nunca había entrado en un sitio de estos y me tiemblan las manos. 600 € en billetes, cuéntelos. ¿Me la puedo llevar?" },

  { id: "raya", kind: "scammer", trick: "price", max: 200, message: "Tiene una raya en la tapa. Le doy 200 € en billetes, ahora mismo, y le quito un trasto de encima." },
  { id: "chatarra", kind: "scammer", trick: "price", max: 60, message: "El hierro viejo va a dos euros el kilo y esto pesa treinta. Son 60 €, aquí los tiene." },
  { id: "verbena", kind: "scammer", trick: "price", max: 300, message: "Su tío me la prometió por 300 € en la verbena. Los traigo en billetes: cuéntelos y me la llevo." },

  { id: "transferencia", kind: "scammer", trick: "fake", max: 600, message: "Acabo de mandarle 600 € por transferencia. Le llegarán el lunes; mire el justificante en mi teléfono. Me llevo la máquina." },
  { id: "rodaje", kind: "scammer", trick: "fake", max: 600, message: "Aquí tiene 600 € en billetes. Son del rodaje de una película, pero están tan bien hechos que nadie los mira." },
  { id: "coronas", kind: "scammer", trick: "fake", max: 600, message: "La etiqueta pone 600 y yo le doy 600: coronas suecas, en billetes nuevos. Cuéntelas y me llevo la máquina." },
  { id: "vales", kind: "scammer", trick: "fake", max: 600, message: "Le pago con 600 € en vales de mi restaurante. Valen como el dinero y se cena de maravilla. Cóbreme la máquina." },
  { id: "aparcando", kind: "scammer", trick: "fake", max: 600, message: "Cobre los 600 €, que los trae mi primo. Está aparcando y sube enseguida. Yo voy cargando la máquina." },
  { id: "decimo", kind: "scammer", trick: "fake", max: 600, message: "Le dejo este décimo, que seguro que toca y son mucho más de 600 €. Apunte la venta y me llevo la máquina." },

  { id: "deposito", kind: "scammer", trick: "returns", max: 600, message: "Le pago 600 € en billetes, cuéntelos. Los dejo solo en depósito: el viernes vuelvo a por ellos, y hoy me llevo la máquina." },
  { id: "porte", kind: "scammer", trick: "returns", max: 600, message: "Aquí tiene 600 € en billetes, cuéntelos. Ahora págueme usted 500 por el transporte, que la máquina pesa y la cargo yo." },
  { id: "premio", kind: "scammer", trick: "returns", max: 600, message: "Le doy 600 € en billetes, cuéntelos. Soy la visita número mil y me toca premio: deme 400 de la caja y me llevo la máquina." },
  { id: "radio", kind: "scammer", trick: "returns", max: 600, message: "Le pago 600 € en billetes. Con ese dinero me compra usted esta radio, que vale lo mismo, y me llevo la máquina." },
  { id: "costumbre", kind: "scammer", trick: "returns", max: 600, message: "Tenga 600 € en billetes, cuéntelos. Deme 550 de vuelta, que en mi pueblo siempre se hace así, y me llevo la máquina." },
];
