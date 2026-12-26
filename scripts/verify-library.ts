/** Re-reads every source behind the library, matches each quote again, and re-tests the OAuth addresses. */
import { readdir, readFile, writeFile } from "node:fs/promises";
import { parsePage, safeFetch } from "../lib/crawl.ts";
import { probe } from "../lib/probe.ts";
import { checkClaims, pageKey } from "../lib/verify.ts";
import type { Guide } from "../lib/schema.ts";

const cache = new Map<string, string | null>();
async function text(url: string): Promise<string | null> {
  if (!cache.has(url)) {
    const r = await safeFetch(url).catch(() => null);
    cache.set(url, r?.status === 200 && r.body ? parsePage(r.url, r.type, r.body).text : null);
  }
  return cache.get(url)!;
}
let missing = 0;
for (const f of (await readdir("data/guides")).filter((f) => f.endsWith(".json"))) {
  const g = JSON.parse(await readFile(`data/guides/${f}`, "utf8")) as Guide;
  const at = new Date().toISOString();
  for (let i = 0; i < g.claims.length; i++) {
    const c = g.claims[i];
    const page = await text(c.url);
    if (page === null) {
      console.log(`? ${g.name} ${c.id}: could not read ${c.url}, last result kept`);
      continue;
    }
    [g.claims[i]] = checkClaims([c], new Map([[pageKey(c.url), page]]), at);
    if (g.claims[i].status !== "verified") {
      missing++;
      console.log(`x ${g.name} ${c.id}: quote not on ${c.url}\n    "${c.quote}"`);
    }
  }
  g.tests = await probe(g.authorizeUrl, g.tokenUrl);
  for (const t of g.tests) console.log(`${t.ok ? "ok" : "x "} ${g.name} ${t.label}: ${t.result}`);
  await writeFile(`data/guides/${f}`, JSON.stringify(g, null, 2) + "\n");
}
console.log(missing ? `${missing} quotes need a person to look at them.` : "Every quote we could read is still on its page.");
