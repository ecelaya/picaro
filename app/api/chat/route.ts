import { clientIp, getDeps } from "@/lib/deps";
import { chat } from "@/lib/service";

// En segundos. El bloqueo de sesión de lib/store.ts debe durar más.
export const maxDuration = 120;

export async function POST(request: Request) {
  const { status, body } = await chat(getDeps(), await request.json().catch(() => null), clientIp(request));
  return Response.json(body, { status });
}
