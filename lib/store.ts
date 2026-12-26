import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Guide } from "./schema.ts";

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
