import { mapLimit, parsePage, safeFetch, scoreLink, siteOf, type Fetcher, type Page } from "./crawl.ts";
import { endpoints, extract, isMcp } from "./extract.ts";
import { known } from "./known.ts";
import { probe } from "./probe.ts";
import { checkClaims, pageKey, problemsWith } from "./verify.ts";
import { writeGuide } from "./write.ts";
import { improveWording } from "./model.ts";
import type { EndpointTest, Guide } from "./schema.ts";

export type Event =
  | { type: "stage"; text: string }
  | { type: "page"; url: string; title: string }
  | { type: "found"; text: string; url: string };

export class NotFound extends Error {}
type Deps = { fetcher?: Fetcher; emit?: (e: Event) => void; maxPages?: number; budgetMs?: number; probeFn?: typeof probe; model?: typeof improveWording; name?: string };

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "app";

export function parseInput(raw: string): { name: string; url: string | null } {
  const t = raw.trim().slice(0, 200);
  if (/^https?:\/\//i.test(t) || /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(t)) {
    const u = new URL(/^https?:/i.test(t) ? t.replace(/^http:/i, "https:") : `https://${t}`);
    const base = siteOf(u.hostname).split(".")[0];
    return { name: base[0].toUpperCase() + base.slice(1), url: u.toString() };
  }
  return { name: t === t.toLowerCase() ? t[0].toUpperCase() + t.slice(1) : t, url: null };
}

async function findSite(name: string, get: Fetcher): Promise<string | null> {
  const key = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!key) return null;
  const tries = [`https://${key}.com/`, `https://${key}.app/`, `https://${key}.io/`, `https://${key}.dev/`, `https://${key}.co/`, `https://${key}.so/`, `https://${key}.ai/`];
  const res = await mapLimit(tries, 7, async (u) => get(u).catch(() => null));
  // The .com refusing robots is still the likely owner of the name. Never fall through to a stranger's site.
  if (res[0] && [401, 403, 429].includes(res[0].status)) return tries[0];
  const hit = res.find((r) => r && r.status < 400 && r.body.toLowerCase().replace(/[^a-z0-9]/g, "").includes(key));
  return hit?.url ?? null;
}

/** Docs often publish the same page twice, as HTML and as Markdown. One copy is enough. */
const crawlKey = (u: string) => pageKey(u).replace(/(\/index)?\.md$/, "");
const isLogin = (u: string) => /\/(log-?in|sign-?in|sign-?up)\b/i.test(new URL(u).pathname);

/** linear.io is not linear.app. When a visitor names a site, use our docs address only if it belongs to that site. */
function hintFor(name: string, url: string | null): string | null {
  const hint = known(name);
  if (!hint || !url) return hint;
  const site = siteOf(new URL(url).hostname);
  const home = siteOf(new URL(hint).hostname);
  const key = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  return site === home || (site === `${key}.com` && !home.startsWith(key)) ? hint : null;
}

export async function investigate(raw: string, deps: Deps = {}): Promise<Guide> {
  const get = deps.fetcher ?? safeFetch;
  const emit = deps.emit ?? (() => {});
  const until = Date.now() + (deps.budgetMs ?? 50_000);
  const maxPages = deps.maxPages ?? 18;
  const input0 = parseInput(raw);
  const name = deps.name?.trim().slice(0, 40) || input0.name;
  // A bare home page ("zoom.us") says as little as a name, so both can use the list of docs addresses.
  const page = input0.url && new URL(input0.url).pathname !== "/" ? input0.url : null;
  const hint = page ? null : hintFor(name, input0.url);
  const hintWorks = hint ? await get(hint).then((r) => r?.status === 200 && !!r.body, () => false) : false;
  const url = page ?? (hintWorks ? hint : input0.url);

  emit({ type: "stage", text: `Finding ${name}'s developer docs` });
  const start = url ?? (await findSite(name, get));
  if (!start) throw new NotFound(`We could not find a website for "${name}". Paste the address of its developer docs instead.`);
  const site = siteOf(new URL(start).hostname);
  const brand = site.split(".")[0];
  /** Many companies keep docs on a sister domain, such as chatly.com and docs.chatly.dev. */
  const related = (host: string) => siteOf(host) === site || (brand.length >= 4 && siteOf(host).split(".")[0] === brand);
  emit({ type: "stage", text: `Reading ${site}` });

  const pages = new Map<string, Page>();
  const bodies: string[] = [];
  const queue = new Map<string, number>();
  const nameKey = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  const tried = new Set<string>();
  const have = new Set<string>();
  const want = (u: string, score: number) => {
    const k = crawlKey(u);
    if (!tried.has(k)) queue.set(u, Math.max(queue.get(u) ?? 0, score));
  };
  want(start, url ? 100 : 40);
  for (const h of [`developers.${site}`, `developer.${site}`, `docs.${site}`, `api.${site}`, site]) want(`https://${h}/llms.txt`, 60);
  want(`https://${site}/docs/llms.txt`, 55);
  want(`https://${site}/docs`, 44);
  for (const h of [`developers.${site}`, `developer.${site}`, `docs.${site}`, `dev.${site}`]) want(`https://${h}/`, 50);
  want(`https://${site}/developers`, 45);
  const meta: string[] = [];
  for (const h of [site, `api.${site}`, `auth.${site}`]) meta.push(`https://${h}/.well-known/oauth-authorization-server`);

  let ep: { authorizeUrl: string | null; tokenUrl: string | null } = { authorizeUrl: null, tokenUrl: null };
  const metaJob = mapLimit(meta, 4, async (u) => {
    const r = await get(u).catch(() => null);
    if (!r || r.status !== 200) return;
    try {
      const j = JSON.parse(r.body);
      if (typeof j.authorization_endpoint === "string" && typeof j.token_endpoint === "string" && !ep.authorizeUrl && !isMcp(j.authorization_endpoint)) {
        ep = { authorizeUrl: j.authorization_endpoint, tokenUrl: j.token_endpoint };
        emit({ type: "found", text: "Published OAuth settings", url: u });
      }
    } catch {}
  });

  while (queue.size && pages.size < maxPages && Date.now() < until) {
    const batch = [...queue].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([u]) => u);
    batch.forEach((u) => (queue.delete(u), tried.add(crawlKey(u))));
    await mapLimit(batch, 6, async (u) => {
      const r = await get(u).catch(() => null);
      if (!r || r.status !== 200 || !r.body || pages.size >= maxPages || pages.has(pageKey(r.url)) || have.has(crawlKey(r.url))) return;
      if (isLogin(r.url)) return;
      if (!related(new URL(r.url).hostname) && !url) return;
      let p = parsePage(r.url, r.type, r.body);
      if (p.text.length <= 200 && !/\.(md|txt)$/.test(new URL(r.url).pathname)) {
        // Pages drawn by scripts are often also published as Markdown at the same address.
        const md = await get(r.url.split(/[?#]/)[0].replace(/\/$/, "") + ".md").catch(() => null);
        if (md?.status === 200 && !/<html/i.test(md.body.slice(0, 500))) p = { ...parsePage(md.url, md.type, md.body), url: md.url };
      }
      const isIndex = /llms\.txt$/.test(r.url);
      if (isIndex && /<html/i.test(r.body.slice(0, 500))) return;
      if (!isIndex && p.text.length > 200) {
        pages.set(pageKey(p.url), p);
        have.add(crawlKey(r.url));
        bodies.push(r.body.replace(/&amp;/g, "&").replace(/\\u002F/gi, "/"));
        emit({ type: "page", url: p.url, title: p.title });
      }
      for (const l of p.links) {
        const host = new URL(l.url).hostname;
        if (!related(host) && host !== new URL(start).hostname) continue;
        const s = scoreLink(l.url, l.text) + (hintWorks && l.url.toLowerCase().includes(nameKey) ? 1 : 0);
        if (s > (siteOf(host) === site ? 0 : 2)) want(l.url, s + (/^(developers?|docs|api|dev)\./.test(host) ? 3 : 0));
      }
    });
  }
  await metaJob;

  emit({ type: "stage", text: "Pulling out the sentences that matter" });
  const read = [...pages.values()];
  const hits = extract(read);
  const seen = endpoints(bodies);
  ep = { authorizeUrl: ep.authorizeUrl ?? seen.authorizeUrl, tokenUrl: ep.tokenUrl ?? seen.tokenUrl };
  const refuses = hits.find((h) => h.kind === "noOauth");
  if (refuses && !ep.authorizeUrl) throw new NotFound(`${name} does not appear to support OAuth. Its docs say: "${refuses.sentence}" You will probably need an API key instead.`);
  const describesOAuth = read.some((p) => /\boauth\b/i.test(p.text)) && hits.some((h) => h.kind === "create" || h.kind === "redirect" || h.kind === "scope");
  if (!describesOAuth && !ep.authorizeUrl)
    throw new NotFound(
      read.length
        ? `We read ${read.length} pages on ${site} and none explain how to set up OAuth. It may use API keys, or load its docs with scripts we cannot read. Paste the exact address of its OAuth page to try again.`
        : `${site} did not give us any readable pages. Paste the exact address of its OAuth page to try again.`,
    );
  for (const h of hits.filter((h) => ["wait", "restricted", "review", "cap", "open"].includes(h.kind)).slice(0, 5)) emit({ type: "found", text: h.sentence, url: h.url });

  emit({ type: "stage", text: "Testing the OAuth addresses" });
  const tests: EndpointTest[] = await (deps.probeFn ?? probe)(ep.authorizeUrl, ep.tokenUrl).catch(() => []);

  emit({ type: "stage", text: "Writing the guide" });
  const text = new Map([...pages].map(([k, p]) => [k, p.text]));
  let input = writeGuide(name, hintWorks ? url! : new URL(start).origin, hits, ep);
  if (!input.claims.length)
    throw new NotFound(`We found ${name}'s OAuth addresses but could not read enough of its docs to write a useful guide. Paste the exact address of its OAuth page to try again.`);
  let writer: Guide["writer"] = "rules";
  const better = await (deps.model ?? improveWording)(input, read, hits).catch(() => null);
  if (better) {
    const checked = checkClaims(better.claims, text, "");
    if (problemsWith(better, checked, text).length === 0) {
      input = better;
      writer = "model";
    }
  }

  emit({ type: "stage", text: "Checking every quote against its page" });
  const at = new Date().toISOString();
  return {
    ...input,
    slug: `${slugify(input.name)}-${crypto.randomUUID().slice(0, 8)}`,
    origin: "live",
    createdAt: at,
    claims: checkClaims(input.claims, text, at),
    tests,
    writer,
    pagesRead: read.map((p) => ({ url: p.url, title: p.title.slice(0, 140) })),
  };
}
