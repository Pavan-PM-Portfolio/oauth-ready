import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Guide } from "./schema.ts";
import { known } from "./known.ts";

const LIB = path.join(process.cwd(), "data/guides");
const LOCAL = path.join(process.cwd(), ".data");
const SLUG = /^[a-z0-9-]{1,80}$/;
const KEY = () => process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
const db = () =>
  process.env.SUPABASE_URL && KEY() ? { url: `${process.env.SUPABASE_URL}/rest/v1/guides`, key: KEY()! } : null;
const headers = (key: string) => ({
  apikey: key,
  // Older keys are JWTs and must also be sent as a bearer token. Newer sb_secret keys must not.
  ...(key.startsWith("sb_") ? {} : { authorization: `Bearer ${key}` }),
  "content-type": "application/json",
});
const read = async (dir: string, slug: string): Promise<Guide | null> => {
  try {
    return JSON.parse(await readFile(path.join(dir, `${slug}.json`), "utf8"));
  } catch {
    return null;
  }
};

export async function library(): Promise<Guide[]> {
  const files = (await readdir(LIB)).filter((f) => f.endsWith(".json"));
  return Promise.all(files.map(async (f) => JSON.parse(await readFile(path.join(LIB, f), "utf8")) as Guide));
}

export async function getGuide(slug: string): Promise<Guide | null> {
  if (!SLUG.test(slug)) return null;
  const local = (await read(LIB, slug)) ?? (await read(LOCAL, slug));
  if (local) return local;
  const d = db();
  if (!d) return null;
  const res = await fetch(`${d.url}?slug=eq.${slug}&select=guide`, { headers: headers(d.key), cache: "no-store" });
  if (!res.ok) throw new Error(`Guide store answered ${res.status}`);
  return ((await res.json()) as { guide: Guide }[])[0]?.guide ?? null;
}

export async function saveGuide(g: Guide): Promise<void> {
  const d = db();
  if (d) {
    const res = await fetch(d.url, { method: "POST", headers: headers(d.key), body: JSON.stringify({ slug: g.slug, guide: g }) });
    if (!res.ok) throw new Error(`Guide store answered ${res.status}`);
    return;
  }
  await mkdir(LOCAL, { recursive: true });
  await writeFile(path.join(LOCAL, `${g.slug}.json`), JSON.stringify(g, null, 2));
}

export type Recent = Pick<Guide, "slug" | "name" | "website" | "gate" | "milestones"> & { createdAt: string };
const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
/** Names are typed by visitors, so list only those that match the site the guide was written from. */
const listable = (r: Recent) => {
  const k = key(r.name);
  try {
    return k.length > 1 && r.name.length < 32 && (!!known(r.name) || key(new URL(r.website).hostname).includes(k));
  } catch {
    return false;
  }
};

/** The latest guide written for each app. Never fails: the page works without it. */
export async function recent(limit = 12): Promise<Recent[]> {
  try {
    const d = db();
    let all: Recent[];
    if (d) {
      const q = "select=slug,createdAt:created_at,name:guide->>name,website:guide->>website,gate:guide->>gate,milestones:guide->milestones&order=created_at.desc&limit=80";
      const res = await fetch(`${d.url}?${q}`, { headers: headers(d.key), cache: "no-store", signal: AbortSignal.timeout(4000) });
      all = res.ok ? ((await res.json()) as Recent[]) : [];
    } else {
      const files = (await readdir(LOCAL)).filter((f) => f.endsWith(".json"));
      all = (await Promise.all(files.map((f) => read(LOCAL, f.slice(0, -5))))).filter((g): g is Guide => !!g).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    const seen = new Set((await library()).map((g) => key(g.name)));
    return all.filter((r) => listable(r) && !seen.has(key(r.name)) && !!seen.add(key(r.name))).slice(0, limit);
  } catch {
    return [];
  }
}
