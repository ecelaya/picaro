import { getDeps } from "@/lib/deps";
import { createSession } from "@/lib/service";

export async function POST(request: Request) {
  const { status, body } = await createSession(getDeps(), await request.json().catch(() => null));
  return Response.json(body, { status });
}
