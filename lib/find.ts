import { mapLimit, safeFetch, siteOf, decode, type Fetcher } from "./crawl.ts";
import { known, knownApps } from "./known.ts";
import { isManaged, managedNames } from "./managed.ts";

/** One product a search could mean. `ask` is what the investigator should be given if it is chosen. */
export type Candidate = { name: string; site: string | null; about: string; ask: string; slug?: string; icon?: string; managed: boolean };
const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const PARKED = /\bfor sale\b|namepros|spaceship|first and best source|domain (is )?parked|buy this domain|parked free|this domain|hugedomains|godaddy|sedo|afternic|dan\.com|coming soon|index of \/|404|403|just a moment|attention required|access denied/i;
const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "..." : s);

/** Different companies often share a name, so look at every likely home page. */
async function homes(q: string, get: Fetcher): Promise<(Candidate & { body: string })[]> {
  const k = key(q);
  if (k.length < 2 || k.length > 30) return [];
  const res = await mapLimit(["com", "app", "io", "dev", "ai", "co", "so", "us"], 8, async (tld) => {
    const slow = new Promise<null>((done) => setTimeout(done, 3500, null).unref?.());
    const r = await Promise.race([get(`https://${k}.${tld}/`).catch(() => null), slow]);
    if (!r || r.status !== 200 || r.body.length < 400) return null;
    const site = siteOf(new URL(r.url).hostname);
    const title = decode(r.body.match(/<title[^<>]{0,200}>([^<]{1,300})/i)?.[1] ?? "").replace(/\s+/g, " ").trim();
    const meta = r.body.match(/<meta[^<>]{0,200}name=["']description["'][^<>]{0,60}content=["']([^"'<>]{10,400})/i)?.[1] ?? "";
    if (!title || PARKED.test(title) || PARKED.test(site) || !key(site.split(".")[0]).includes(k)) return null;
    const about = decode(meta).replace(/\s+/g, " ").trim() || title;
    if (PARKED.test(about)) return null;
    return { name: q.trim().replace(/^./, (c) => c.toUpperCase()), site, about: clip(about, 110), ask: site, managed: false, body: r.body };
  });
  return res.filter((r): r is NonNullable<typeof r> => !!r);
}

/** Hosts that many unrelated apps share. Their docs would tell you nothing about one app. */
const SHARED = /^(web\.app|pages\.dev|github\.io|vercel\.app|netlify\.app|firebaseapp\.com|wixsite\.com|weebly\.com|wordpress\.com|blogspot\.com|notion\.site|google\.com|facebook\.com|instagram\.com|twitter\.com|x\.com|youtube\.com|linktr\.ee|mindbodyonline\.com)$/;

/** Apple's public search needs no key and knows mobile apps that a web address would miss. */
async function mobile(q: string, f: typeof fetch): Promise<Candidate[]> {
  try {
    const res = await f(`https://itunes.apple.com/search?entity=software&limit=20&term=${encodeURIComponent(q)}`, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return [];
    const j = (await res.json()) as { results?: { trackName?: string; sellerName?: string; sellerUrl?: string; artworkUrl100?: string; primaryGenreName?: string }[] };
    return (j.results ?? []).flatMap((r) => {
      const name = (r.trackName ?? "").split(/\s*[:\u2013\u2014|]\s*|\s+-\s+/)[0].trim();
      if (!name || !r.sellerUrl || !key(name).startsWith(key(q)) || name.length > 40) return [];
      try {
        const u = new URL(r.sellerUrl);
        const site = siteOf(u.hostname);
        if (SHARED.test(site)) return [];
        const icon = r.artworkUrl100 && /^https:\/\/[\w-]+\.mzstatic\.com\//.test(r.artworkUrl100) ? r.artworkUrl100 : undefined;
        return [{ name, site, about: clip(`${r.primaryGenreName ?? "App"} app by ${r.sellerName ?? site}`, 90), ask: site, icon, managed: false }];
      } catch {
        return [];
      }
    });
  } catch {
    return [];
  }
}

export async function findCandidates(q: string, library: { slug: string; name: string; website: string }[], deps: { get?: Fetcher; f?: typeof fetch } = {}): Promise<Candidate[]> {
  const k = key(q);
  if (k.length < 2) return [];
  const get = deps.get ?? safeFetch;
  const [sites, apps] = await Promise.all([homes(q, get), mobile(q, deps.f ?? fetch)]);
  const lib: Candidate[] = library.filter((g) => key(g.name).includes(k)).map((g) => ({ name: g.name, site: siteOf(new URL(g.website).hostname), about: "Ready-made guide", ask: g.name, slug: g.slug, managed: isManaged(g.name) }));
  // Families such as Google, Zoho and Microsoft are many products behind one name.
  const names = [...new Set([...managedNames, ...knownApps.map(([n]) => n)])];
  const family: Candidate[] = names
    .filter((n) => key(n).startsWith(k) && (known(n) || key(n) === k))
    .map((n) => ({ name: managedNames.find((m) => key(m) === key(n)) ?? n.replace(/^./, (c) => c.toUpperCase()), site: known(n) ? siteOf(new URL(known(n)!).hostname) : null, about: known(n) ? "We know where its OAuth docs are" : "On Composio's list", ask: n, managed: isManaged(n) }))
    .sort((a, b) => a.name.length - b.name.length)
    .slice(0, 8);

  const out: Candidate[] = [];
  const main = [...lib, ...family].find((c) => key(c.name) === k);
  for (const c of [...lib, ...family]) if (!out.some((o) => key(o.name) === key(c.name))) out.push(c);
  const home = main?.site;
  for (const { body, ...c } of sites) {
    // The same company if this home page links to the site we know, or if its docs live under another name (Instagram).
    const elsewhere = !!home && !key(home).startsWith(k) && c.site === `${k}.com`;
    const linked = !!home && (body.includes(`.${home}`) || body.includes(`//${home}`));
    if (main && (elsewhere || linked || c.site === main.site)) {
      // Show the company's main address, not a side site that happens to link to it.
      if (c.site === `${k}.com` || c.site === home) {
        if (!main.slug) main.about = c.about;
        main.site = c.site;
      }
    } else if (!out.some((o) => o.site === c.site)) out.push(c);
  }
  let extra = 0;
  for (const c of apps) {
    const same = out.find((o) => o.site === c.site) ?? (key(c.site!.split(".")[0]) === k ? main : undefined);
    if (same) same.icon ??= c.icon;
    else if (extra++ < 3) out.push(c);
  }
  const exact = (c: Candidate) => (key(c.name) === k ? 0 : 1);
  return out.sort((a, b) => exact(a) - exact(b)).slice(0, 8);
}
