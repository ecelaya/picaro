import { getDeps } from "@/lib/deps";
import { chat } from "@/lib/service";

export async function POST(request: Request) {
  const { status, body } = await chat(getDeps(), await request.json().catch(() => null));
  return Response.json(body, { status });
}
