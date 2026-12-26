import { cardOf } from "@/lib/card";
import { getGuide } from "@/lib/store";
export async function GET(req: Request) {
  const g = await getGuide(new URL(req.url).searchParams.get("slug") ?? "");
  return g ? Response.json(cardOf(g)) : Response.json({ error: "Guide not found" }, { status: 404 });
}
