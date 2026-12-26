import { investigate, NotFound } from "@/lib/investigate";
import { saveGuide } from "@/lib/store";

export const runtime = "nodejs";
export const maxDuration = 180;

/** Best effort on serverless, where each instance counts for itself. */
const hits = new Map<string, number[]>();
let day = "";
let today = 0;
function limited(ip: string): boolean {
  const now = Date.now();
  const d = new Date(now).toISOString().slice(0, 10);
  if (d !== day) [day, today] = [d, 0];
  const mine = (hits.get(ip) ?? []).filter((t) => now - t < 3_600_000);
  if (mine.length >= 10 || today >= Number(process.env.DAILY_GENERATION_LIMIT || 60)) return true;
  hits.set(ip, [...mine, now]);
  if (hits.size > 5000) hits.clear();
  today++;
  return false;
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { app?: unknown } | null;
  const app = typeof body?.app === "string" ? body.app.trim() : "";
  if (app.length < 2 || app.length > 200) return Response.json({ error: "Enter an app name or website, up to 200 characters." }, { status: 400 });
  if (limited(req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local")) return Response.json({ error: "That's a lot of guides in one hour. Try again later, or open one from the library." }, { status: 429 });

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(c) {
      let open = true;
      const send = (o: object) => { if (open) try { c.enqueue(enc.encode(JSON.stringify(o) + "\n")); } catch { open = false; } };
      try {
        const g = await investigate(app, { emit: send });
        send({ type: "stage", text: "Saving your share link" });
        await saveGuide(g);
        send({ type: "done", slug: g.slug });
      } catch (e) {
        if (!(e instanceof NotFound)) console.error("generate failed", e);
        send({ type: "error", text: e instanceof NotFound ? e.message : "Something went wrong while writing this guide. Try again in a minute." });
      }
      if (open) c.close();
    },
  });
  return new Response(stream, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" } });
}
