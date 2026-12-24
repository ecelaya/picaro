// Imitación mínima de la API REST de Upstash: solo las órdenes que usa RedisStore.

type Command = (string | number)[];

export function fakeRedis() {
  const data = new Map<string, { value: string; expiresAt: number }>();
  const alive = (key: string) => {
    const entry = data.get(key);
    return entry && entry.expiresAt > Date.now() ? entry : undefined;
  };

  function run([name, ...args]: Command): unknown {
    const key = String(args[0]);
    switch (String(name).toLowerCase()) {
      case "get":
        return alive(key)?.value ?? null;
      case "set": {
        const options = args.slice(2).map((a) => String(a).toLowerCase());
        const after = (option: string) => Number(options[options.indexOf(option) + 1]);
        if (options.includes("nx") && alive(key)) return null;
        let expiresAt = Infinity;
        if (options.includes("ex")) expiresAt = Date.now() + after("ex") * 1000;
        if (options.includes("pxat")) expiresAt = after("pxat");
        data.set(key, { value: String(args[1]), expiresAt });
        return "OK";
      }
      case "incrby": {
        if (!/^-?\d+$/.test(String(args[1]))) throw new Error("ERR value is not an integer");
        const total = Number(alive(key)?.value ?? 0) + Number(args[1]);
        data.set(key, { value: String(total), expiresAt: alive(key)?.expiresAt ?? Infinity });
        return total;
      }
      case "expire": {
        const entry = alive(key);
        if (entry) entry.expiresAt = Date.now() + Number(args[1]) * 1000;
        return entry ? 1 : 0;
      }
      case "mget":
        return args.map((k) => alive(String(k))?.value ?? null);
      case "scan": {
        // Páginas de dos claves, para ejercitar el cursor. Solo entiende patrones «prefijo*».
        const prefix = String(args[args.findIndex((a) => String(a).toLowerCase() === "match") + 1]).slice(0, -1);
        const from = Number(args[0]);
        const all = [...data.keys()];
        const page = all.slice(from, from + 2).filter((k) => alive(k) && k.startsWith(prefix));
        return [String(from + 2 < all.length ? from + 2 : 0), page];
      }
      case "eval": {
        // Único guion: borrar el bloqueo si el valor coincide.
        const [, , lock, token] = args.map(String);
        return alive(lock)?.value === token && data.delete(lock) ? 1 : 0;
      }
      default:
        throw new Error(`Orden no imitada: ${name}`);
    }
  }

  // El cliente pide las respuestas en base64 para no perder caracteres.
  const encode = (value: unknown): unknown =>
    Array.isArray(value) ? value.map(encode) : typeof value === "string" ? Buffer.from(value).toString("base64") : value;

  function handle(path: string, body: Command | Command[], base64: boolean) {
    const reply = (command: Command) => {
      const result = run(command);
      return { result: base64 ? encode(result) : result };
    };
    return path.includes("multi-exec") || path.includes("pipeline")
      ? (body as Command[]).map(reply)
      : reply(body as Command);
  }

  return { data, handle };
}
