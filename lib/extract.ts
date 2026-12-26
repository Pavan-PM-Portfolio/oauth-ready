import type { Page } from "./crawl.ts";

export type Kind = "noOauth" | "wait" | "restricted" | "review" | "open" | "listing" | "cap" | "create" | "redirect" | "scope" | "token" | "material" | "admin" | "cost" | "pkce";
export type Hit = { kind: Kind; sentence: string; url: string; title: string; weight: number; days?: [number, number] };

/** Statements about test set-ups say nothing about real customers. */
const TEST_ONLY = /\b(sandbox|test(ing)?|development|developer|dev|demo|trial|custom|private|internal|credentials?)\b/i;
/** "No review if only your own team uses it" does not open the app to customers. */
const ONLY_YOU = /\bonly (be )?used by\b|\b(have|has|with) a role\b|\byour own (account|data|business|organi[sz]ation|workspace)\b/i;
/** "Verify the state parameter" and similar are code or DNS chores, not an app review. */
const NOT_APP_REVIEW = /\bverif\w*\b[^.]{0,50}\b(state|domain|tokens?|signatures?|emails?|webhooks?|redirect|certificate|dns|identity|payloads?|requests?|callback|id_token|nonce)\b|\b(domain|email|dns|identity|signature|token) (verification|ownership)\b/i;
const NOT_NEEDED = /\b(review|verification|approval|certification|listing|publishing|submission)\b[^.]{0,40}\b(is|are) (optional|not (required|needed|necessary))\b/i;
const APP = "(apps?|applications?|integrations?|connectors?|oauth clients?|submissions?|listings?)";
const REVIEWED = "(review(ed)?|verif(y|ied|ication)|approv(al|ed)|security assessment|certif(ied|ication)|audit(ed)?)";
const TOPIC = /\b(app|apps|application|applications|integration|integrations|client|scope|scopes|oauth|connection|connections|submission|listing)\b/i;

const RULES: [Kind, RegExp, RegExp?][] = [
  ["noOauth", /\b((do|does) not|don't|doesn't|no) (currently |yet )?(support|offer|provide|use)( for)? oauth\b|\boauth( 2\.0)? is not (currently |yet )?(supported|available|offered)\b/i],
  ["open", /\b(without (special |being |any |prior )?(approval|review|listed|verification)|available to all developers|(does|do) not (need|require) (a |any )?(review|approval|verification)|(listing|publishing|submission)[^.]{0,40}\bis optional)\b/i],
  ["open", NOT_NEEDED],
  ["restricted", /\b(only (available|open|accessible) to [^.]{0,50}(partner|registered|approved|enterprise|select)|(only|limited|restricted|exclusive)( \w+)? to [^.]{0,30}(approved|certified|registered|select|strategic) (partners?|companies|organi[sz]ations)|approved partners? only|must (be|become) an? [^.]{0,30}partner|invite[- ]only|by invitation|(join|apply to|part of) (the|our) [^.]{0,30}partner program|not (currently )?accepting new)\b/i],
  ["cap", /\b(up to|limited to|limit of|maximum of|no more than|cap(ped)? (of|at))\s+\d[\d,]*\s+(\w+[- ]){0,3}(users?|installs?|installations?|accounts?|customers?|workspaces?|organi[sz]ations?|merchants?|tenants?|stores?|shops?|teams?|sites?)\b/i],
  ["review", new RegExp(`\\b${APP}\\b[^.]{0,80}\\b(must|needs? to|required to|ha(s|ve) to|requires?|until|before|will be|are|is|undergo(es)?)\\b[^.]{0,60}\\b${REVIEWED}\\b|\\b(must|need to|required to|have to)\\b[^.]{0,60}\\b${REVIEWED}\\b[^.]{0,60}\\b${APP}\\b|\\bwe (manually )?(review|approve|verify) (all|every|each) ${APP}`, "i")],
  ["listing", /\b(submit|submitting|submission|list(ed|ing)?|publish(ed|ing)?)\b[^.]{0,80}\b(marketplace|app store|app directory|app gallery|integration directory)\b/i],
  ["material", /\b(privacy policy|demo video|screencast|screen recording|test account|test credentials|terms of service|support (email|url))\b/i, /\b(must|required?|provide|include|need|prepare|submit)\b/i],
  ["create", /\b(create|creating|register|registering)\b[^.]{0,40}\b(oauth|developer|public|new|your|an?)\b[^.]{0,20}\b(app|application|client|integration|connection)\b/i],
  ["redirect", /\b(redirect|callback) ur[il]s?\b/i, /\b(must|exact(ly)?|match(es)?|https|add|register|allow|specify|enter)\b/i],
  ["scope", /\bscopes?\b/i, /\b(only|minimum|least|necessary|sensitive|restricted|additional|need)\b/i],
  ["token", /\b(access|refresh) tokens?\b/i, /\b(expires?|valid for|lifetime|lifespan|rotat(e|ed|ing)|new refresh token)\b/i],
  ["admin", /\b(admins?|administrators?|owners?)\b/i, /\b(approve|install|authori[sz]e|permission to|only)\b/i],
  ["cost", /(\bfee\b|\bpaid plan\b|\$\d|\benterprise plan\b)/i, /\b(developer|oauth|review|submission|app)\b/i],
  ["pkce", /\bPKCE\b/],
];

const UNIT = { day: 1, week: 7, month: 30 } as const;
export function waitIn(s: string): [number, number] | null {
  if (!/\b(review|approv|verif|hear back|turnaround|submission|submitted)/i.test(s) || NOT_APP_REVIEW.test(s)) return null;
  // A deadline for you, or a rolling limit, is not how long the provider takes.
  if (/\brolling\b|\bday (limit|window|period)\b|\b(must|need to|have to)\b[^.]{0,60}\bwithin\b/i.test(s)) return null;
  if (/\b(expires?|trial|dns|support tickets?|payout|retention|refund|notice|inactiv|lifetime|valid for|deprecat|billing|renew|once a year|every \d+)\b/i.test(s)) return null;
  const all = [...s.matchAll(/\b(\d{1,3})(?:\s*(?:-|to|\u2013|and)\s*(\d{1,3}))?[\s-]+(business |working |calendar )?(day|week|month)s?\b/gi)];
  if (!all.length) return null;
  const ranges = all.map((m) => {
    const u = UNIT[m[4].toLowerCase() as keyof typeof UNIT] * (/business|working/i.test(m[3] ?? "") ? 1.4 : 1);
    const hi = Number(m[2] ?? m[1]);
    return [m[2] ? Math.round(Number(m[1]) * u) : 0, Math.round(hi * u)] as [number, number];
  });
  const best = ranges.sort((a, b) => b[1] - a[1])[0];
  return best[1] > 0 && best[1] <= 365 ? best : null;
}

export function sentences(text: string): string[] {
  return text
    .split(/\n+/)
    .flatMap((l) => l.split(/(?<=[.!?])\s+(?=[A-Z"'(])/))
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter((s) => {
      const n = s.split(" ").length;
      return n >= 6 && n <= 48 && !/[{}<>;]|=>|\?$/.test(s) && /[a-z]/.test(s);
    });
}

export function extract(pages: Page[]): Hit[] {
  const hits: Hit[] = [];
  const seen = new Set<string>();
  for (const p of pages) {
    const onTopic = /oauth|authori|review|verif|publish|distribut|marketplace|submi|approv|listing/i.test(p.url + p.title) ? 3 : 0;
    for (const s of sentences(p.text)) {
      const key = s.toLowerCase();
      if (seen.has(key)) continue;
      const push = (kind: Kind, days?: [number, number]) => {
        seen.add(key);
        hits.push({ kind, sentence: s, url: p.url, title: p.title, days, weight: onTopic + (/\b(must|required|only|before|until)\b/i.test(s) ? 2 : 0) + (TOPIC.test(s) ? 1 : 0) + (s.split(" ").length <= 28 ? 1 : 0) });
      };
      const w = waitIn(s);
      if (w) {
        push("wait", w);
        continue;
      }
      const r = RULES.find(([k, a, b]) => {
        if (!a.test(s) || (b && !b.test(s))) return false;
        if ((k === "open" || k === "cap") && TEST_ONLY.test(s)) return false;
        if (k === "open" && ONLY_YOU.test(s)) return false;
        // Sales partner programmes have their own entry rules, which say nothing about OAuth.
        if (k === "restricted" && /partners?[./]/i.test(p.url) && !/^https:\/\/(developers?|docs|api|dev)\./i.test(p.url)) return false;
        if (k === "review" && (NOT_APP_REVIEW.test(s) || NOT_NEEDED.test(s) || TEST_ONLY.test(s))) return false;
        return true;
      });
      if (r) push(r[0]);
    }
  }
  return hits.sort((a, b) => b.weight - a.weight);
}

/** Collect plain URLs first, then look at their endings, so long paths cost nothing extra. */
export function endpoints(bodies: string[]): { authorizeUrl: string | null; tokenUrl: string | null } {
  const count = new Map<string, number>();
  for (const b of bodies)
    for (const m of b.matchAll(/https:\/\/[\w.\-~/]{5,200}/g)) {
      const u = m[0].replace(/[./]+$/, "");
      count.set(u, (count.get(u) ?? 0) + 1);
    }
  const pick = (...tests: RegExp[]) => {
    for (const t of tests) {
      const hit = [...count].filter(([u]) => t.test(u) && !/example|localhost|your[-_]|\/docs?\/|\/reference\//i.test(u)).sort((a, b) => b[1] - a[1])[0];
      if (hit) return hit[0];
    }
    return null;
  };
  return {
    authorizeUrl: pick(/(oauth|oidc|connect|login).*\/(authorize|authorization|auth)$/i, /\/authorize$/i),
    tokenUrl: pick(/\/(access_token|accessToken|token)$/i, /oauth[\w./]*access$/i),
  };
}
