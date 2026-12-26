import { getGuide } from "@/lib/store";
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const g = await getGuide((await params).slug);
  return g ? Response.json(g, { headers: { "access-control-allow-origin": "*" } }) : Response.json({ error: "Guide not found" }, { status: 404 });
}
