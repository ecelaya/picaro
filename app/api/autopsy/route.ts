import { getDeps } from "@/lib/deps";
import { getAutopsy } from "@/lib/service";

export async function GET(request: Request) {
  const sessionId = new URL(request.url).searchParams.get("sessionId");
  const { status, body } = await getAutopsy(getDeps(), sessionId);
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}
