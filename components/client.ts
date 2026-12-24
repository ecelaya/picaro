// Lo que comparten las pantallas de los juegos: peticiones, progreso y errores.

export async function post(url: string, body: unknown) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return { ok: response.ok, data: await response.json() };
}

/** Devuelve el informe o el nombre del error. */
export async function getAutopsy<T>(
  sessionId: string,
): Promise<{ data: T } | { error: "session_not_found" | "generic" }> {
  try {
    const response = await fetch(`/api/autopsy?sessionId=${encodeURIComponent(sessionId)}`);
    if (response.ok) return { data: await response.json() };
    return { error: response.status === 404 ? "session_not_found" : "generic" };
  } catch {
    return { error: "generic" };
  }
}

/** Motivo del cierre si el error de la API significa que no se puede jugar. */
export function closedReason(error: unknown): "budget" | "disabled" | null {
  if (error === "closed_budget") return "budget";
  return error === "closed_disabled" ? "disabled" : null;
}

/** Sin almacenamiento o con datos rotos, se juega igual: solo se pierde el recuerdo. */
export function load<T>(key: string, fallback: T): T {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? "null") as T) ?? fallback;
  } catch {
    return fallback;
  }
}

export function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

/** Nivel con el que se abre un juego: el primero sin superar o, si no queda ninguno, el último. */
export function startingLevel(ids: string[], won: string[]): string {
  return ids.find((id) => !won.includes(id)) ?? ids[ids.length - 1];
}

export function readProgress(key: string): string[] {
  const saved = load<unknown>(key, []);
  return Array.isArray(saved) ? saved : [];
}
