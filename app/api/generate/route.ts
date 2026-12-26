import { investigate, NotFound } from "@/lib/investigate";
import { ipOf, limited } from "@/lib/limit";
import { cardOf } from "@/lib/card";
import { saveGuide } from "@/lib/store";

export const runtime = "nodejs";
export const maxDuration = 180;

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { app?: unknown; name?: unknown } | null;
  const app = typeof body?.app === "string" ? body.app.trim() : "";
  const name = typeof body?.name === "string" ? body.name.replace(/[^\p{L}\p{N} .&+'-]/gu, "").trim().slice(0, 40) : "";
  if (app.length < 2 || app.length > 200) return Response.json({ error: "Enter an app name or website, up to 200 characters." }, { status: 400 });
  if (limited(ipOf(req))) return Response.json({ error: "That's a lot of guides in one hour. Try again later, or open one from the library." }, { status: 429 });

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(c) {
      let open = true;
      const send = (o: object) => { if (open) try { c.enqueue(enc.encode(JSON.stringify(o) + "\n")); } catch { open = false; } };
      try {
        const g = await investigate(app, { emit: send, name: name || undefined });
        send({ type: "stage", text: "Saving your share link" });
        await saveGuide(g);
        send({ type: "done", card: cardOf(g) });
      } catch (e) {
        if (!(e instanceof NotFound)) console.error("generate failed", e);
        send({ type: "error", text: e instanceof NotFound ? e.message : "Something went wrong while writing this guide. Try again in a minute." });
      }
      if (open) c.close();
    },
  });
  return new Response(stream, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" } });
}
