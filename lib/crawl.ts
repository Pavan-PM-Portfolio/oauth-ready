import { assertPublic, readCapped } from "./probe.ts";

export type Page = { url: string; title: string; text: string; links: { url: string; text: string }[] };
export type Fetcher = (url: string) => Promise<{ status: number; type: string; body: string; url: string } | null>;

const UA = "OAuthReady/0.1 (reads public developer docs to write a setup guide)";
const MAX_BYTES = 1_000_000;

/** Every hop is re-checked, because the addresses come from pages we do not control. */
export const safeFetch: Fetcher = async (start) => {
  let url = start;
  for (let hop = 0; hop < 5; hop++) {
    const u = await assertPublic(url);
    const res = await fetch(u, { redirect: "manual", headers: { "user-agent": UA, "accept-language": "en", accept: "text/html,text/markdown,text/plain,application/json" }, signal: AbortSignal.timeout(9000) });
    const next = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && next) {
      url = new URL(next, u).toString();
      continue;
    }
    const type = res.headers.get("content-type") ?? "";
    const body = /text|json|markdown/.test(type) ? await readCapped(res, MAX_BYTES) : "";
    return { status: res.status, type, body, url: u.toString() };
  }
  return null;
};

const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "'", lsquo: "'", ldquo: '"', rdquo: '"', ndash: "-", mdash: "-", hellip: "..." };
export const decode = (s: string) =>
  s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const n = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return n > 0 && n < 0x10ffff ? String.fromCodePoint(n) : " ";
    }
    return ENT[e.toLowerCase()] ?? m;
  });

/** Removes whole blocks in one pass. A regex would slow to a crawl on pages with unclosed tags. */
export function dropBlocks(html: string, names: string[]): string {
  const lower = html.toLowerCase();
  const open = new RegExp(`<!--|<(${names.join("|")})(?=[\\s>/])`, "gi");
  const gone = new Set<string>();
  let out = "", at = 0;
  for (let m = open.exec(html); m; m = open.exec(html)) {
    const tag = m[1]?.toLowerCase();
    const close = tag ? `</${tag}` : "-->";
    if (gone.has(close)) continue;
    const end = lower.indexOf(close, m.index + 1);
    if (end < 0) { gone.add(close); continue; }
    out += html.slice(at, m.index) + "\n";
    const gt = html.indexOf(">", end);
    at = tag ? (gt < 0 ? html.length : gt + 1) : end + close.length;
    open.lastIndex = at;
  }
  return out + html.slice(at);
}

/** Block elements become line breaks so sentences never run together across a list or table. */
export function parsePage(url: string, type: string, body: string): Page {
  const links: Page["links"] = [];
  const add = (href: string, text: string) => {
    try {
      const u = new URL(decode(href), url);
      u.hash = "";
      if (u.protocol === "https:") links.push({ url: u.toString(), text: text.trim().slice(0, 160) });
    } catch {}
  };
  const isHtml = type.includes("html") || /^\s*<(!doctype|html)/i.test(body);
  if (!isHtml) {
    for (const m of body.matchAll(/\[([^\[\]]{1,160})\]\(([^()\s]{1,600})\)(?::?\s*([^\n]{0,160}))?/g)) add(m[2], `${m[1]} ${m[3] ?? ""}`);
    const title = body.match(/^#\s+(.+)$/m)?.[1] ?? url;
    const text = body.split("```").filter((_, i) => i % 2 === 0).join("\n").replace(/!?\[([^\[\]]{0,300})\]\([^()\s]{0,600}\)/g, "$1").replace(/[*`]{1,3}|(?<!\w)_{1,3}|_{1,3}(?!\w)/g, "")
      // Undo hard wrapping: a line that carries on in lower case belongs to the one before it.
      .replace(/([\w,;)])\r?\n(?=[a-z(])/g, "$1 ")
      .replace(/^[#>\-\s|]+/gm, "");
    return { url, title, text, links };
  }
  const title = decode(body.match(/<title[^<>]{0,200}>([^<]{0,300})/i)?.[1] ?? url).replace(/\s+/g, " ").trim();
  for (const m of body.matchAll(/<a\b[^<>]{0,600}?href=["']([^"'#<>][^"'<>]{0,600})["'][^<>]{0,600}>([\s\S]{0,300}?)<\/a>/gi)) add(m[1], decode(m[2].replace(/<[^<>]+>/g, " ")).replace(/\s+/g, " "));
  const cleaned = dropBlocks(body, ["script", "style", "noscript", "svg", "nav", "footer", "template", "pre"])
    .replace(/[\r\n]+/g, " ")
    .replace(/<\/?(p|div|li|ul|ol|h[1-6]|tr|td|th|table|section|article|header|main|br|dd|dt|blockquote)\b[^<>]*>/gi, "\n")
    .replace(/<[^<>]+>/g, "");
  const text = decode(cleaned).replace(/[^\S\n\u200b]+|\u200b/g, " ").replace(/ ?\n[ \n]*/g, "\n").trim();
  return { url, title, text, links };
}

export const siteOf = (host: string) => {
  const p = host.replace(/^www\./, "").split(".");
  const two = /^(co|com|net|org|gov|ac)$/.test(p.at(-2) ?? "") && p.length > 2;
  return p.slice(two ? -3 : -2).join(".");
};

const STRONG = /oauth|authoriz|verif|app[- ]review|review[- ]|publish|distribut|marketplace|approval|submission|listing|security[- ]assessment|public[- ]app/i;
const WEAK = /auth|scope|rate[- ]?limit|getting[- ]started|create[- ].*app|register|permission|token|quickstart|developer|integration|connect|partner/i;
const AVOID = /^https:\/\/[^/]*(community|forum)[^/]*\/|\/(blog|careers|jobs|pricing|legal|press|events?|customers|login|signin|signup|sign-up|community|forum|status|cdn-cgi)\b|\.(png|jpe?g|svg|zip|pdf|mp4|css|js)$|[?&](lang|hl|locale)=|\/(de|fr|es|ja|ko|pt|pt-br|zh|zh-cn|it|nl|ja-jp|de-de|fr-fr)\//i;

export function scoreLink(url: string, text: string): number {
  if (AVOID.test(url)) return -1;
  let raw = new URL(url).pathname;
  try { raw = decodeURIComponent(raw); } catch {}
  const path = raw.replace(/[-_/]/g, " ");
  const s = `${path} ${text}`;
  return (s.match(new RegExp(STRONG, "gi"))?.length ?? 0) * 3 + (WEAK.test(s) ? 1 : 0);
}

export async function mapLimit<T, R>(items: T[], n: number, f: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (i < items.length) {
      const k = i++;
      out[k] = await f(items[k]);
    }
  }));
  return out;
}
