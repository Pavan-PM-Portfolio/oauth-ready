import { findCandidates, type Candidate } from "@/lib/find";
import { library } from "@/lib/store";

export const runtime = "nodejs";
export const maxDuration = 30;
const cache = new Map<string, Candidate[]>();

export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().toLowerCase();
  if (q.length < 2 || q.length > 60) return Response.json({ error: "Type 2 to 60 characters." }, { status: 400 });
  let list = cache.get(q);
  if (!list) {
    list = await findCandidates(q, await library());
    if (cache.size > 500) cache.clear();
    if (list.length) cache.set(q, list);
  }
  return Response.json({ candidates: list });
}
