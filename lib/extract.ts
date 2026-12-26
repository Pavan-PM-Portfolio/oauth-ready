import type { Page } from "./crawl.ts";

export type Kind = "noOauth" | "wait" | "restricted" | "review" | "open" | "listing" | "cap" | "create" | "redirect" | "scope" | "token" | "material" | "admin" | "cost" | "pkce";
export type Hit = { kind: Kind; sentence: string; url: string; title: string; weight: number; days?: [number, number] };

/** Statements about test set-ups say nothing about real customers. */
const TEST_ONLY = /\b(sandbox|test(ing)?|development|developer|dev|demo|trial|custom|private|internal|credentials?)\b/i;
/** "No review if only your own team uses it" does not open the app to customers. */
const ONLY_YOU = /\bonly (be )?used by\b|\b(have|has|with) a role\b|\byour own (account|data|business|organi[sz]ation|workspace)\b/i;
/** "Verify the state parameter" and similar are code or DNS chores, not an app review. */
const NOT_APP_REVIEW = /\bverif\w*\b[^.]{0,50}\b(state|domain|tokens?|signatures?|emails?|webhooks?|redirect|certificate|dns|identity|payloads?|requests?|callback|id_token|nonce)\b|\b(domain|email|dns|identity|signature|token) (verification|ownership)\b/i;
/** Picking scopes for your own app, or a plan that includes one feature, is not a gate on OAuth. */
const NOT_A_GATE = /\bscopes?\b[^.]{0,40}\b(requested|selected|explicitly)\b|\bscopes that are\b|\benterprise plan\b/i;
const UNVERIFIED_BUSINESS = /^if\b[^.]{0,80}\bunverified\b/i;
const NOT_NEEDED = /\b(review|verification|approval|certification|listing|publishing|submission)\b[^.]{0,12}\b(is|are) (optional|not (required|needed|necessary))\b/i;
const APP = "(apps?|applications?|integrations?|connectors?|oauth clients?|submissions?|listings?)";
const GATES = new Set<Kind>(["open", "restricted", "review", "cap"]);
/** The plain rule for everyone beats a conditional or a side note. */
const FIRM = /\b(all|every|each|public|production|published)\b[^.]{0,60}\b(apps?|applications?|clients?|integrations?)\b[^.]{0,80}\b(must|needs? to|requires?|undergo)\b|\bapp review\b[^.]{0,30}\b(required|mandatory)\b/i;
/** "No review if only your own team uses it" also says that everyone else is reviewed. */
const IMPLIED = /\bonly be used by\b[^.]{0,120}\breview is not required\b/i;
const TOPIC = /\b(app|apps|application|applications|integration|integrations|client|scope|scopes|oauth|connection|connections|submission|listing)\b/i;

const RULES: [Kind, RegExp, RegExp?][] = [
  ["noOauth", /\b((do|does) not|don't|doesn't|no) (currently |yet )?(support|offer|provide|use)( for)? oauth\b|\boauth( 2\.0)? is not (currently |yet )?(supported|available|offered)\b/i],
  // A wrong "no approval needed" is the most costly mistake, so the sentence must say who can do what without it.
  ["open", /\b(you|your (app|integration)|apps?|integrations?|anyone|any (user|workspace|account|developer)|developers)\b[^.]{0,60}\b(can|may|is|are)\b[^.]{0,80}\bwithout (special |being |any |prior |our |an? )*(approval|review|reviewed|approved|listed|verification)\b|\b(oauth|apps?|integrations?)\b[^.]{0,60}\bavailable to all developers\b|\b(apps?|integrations?|clients?)\b[^.]{0,40}\b(does|do) not (need|require) (to be |a |an |any |app )*(review|approval|verification|reviewed|approved)\b|\b(listing|publishing|submission)[^.]{0,40}\bis optional\b/i],
  ["open", NOT_NEEDED],
  ["restricted", /\b(only (available|open|accessible) to [^.]{0,50}(partner|registered|approved|enterprise|select)|(only|limited|restricted|exclusive)( \w+)? to [^.]{0,30}(approved|certified|registered|select|strategic) (partners?|companies|organi[sz]ations)|approved partners? only|must (be|become) an? [^.]{0,30}partner|invite[- ]only|by invitation|(join|apply to|part of) (the|our) [^.]{0,30}partner program|not (currently )?accepting new)\b/i],
  ["cap", /\b(up to|limited to|limit of|maximum of|no more than|cap(ped)? (of|at))\s+\d[\d,]*\s+(\w+[- ]){0,3}(users?|installs?|installations?|accounts?|customers?|workspaces?|organi[sz]ations?|merchants?|tenants?|stores?|shops?|teams?|sites?)\b/i],
  ["cap", /\b(past|beyond|over|exceeds?|more than)\s+(the )?\d[\d,]*[\s-]+(\w+[- ]){0,2}(users?|installs?|servers?|accounts?|customers?|workspaces?)\b[^.]{0,80}\b(submit|review|verif|approv|apply)/i],
  // Someone else has to review the app. "Apps must verify the token" is the app doing the checking, so it does not count.
  ["review", new RegExp(`\\b${APP}\\b[^.]{0,80}\\b(must|needs? to|required to|ha(s|ve) to|will)\\b[^.]{0,40}\\bbe (\\w+ ){0,3}(reviewed|approved|verified|certified|audited)\\b`, "i")],
  ["review", new RegExp(`\\b${APP}\\b[^.]{0,80}\\b(must|needs? to|required to|ha(s|ve) to|requires?|undergo(es)?)\\b[^.]{0,60}\\b(undergo|pass|complete|go through|submit(ted)?|require[sd]?|get|obtain|receive|need) [^.]{0,40}\\b(review|approval|verification|certification|security assessment|audit)\\b`, "i")],
  ["review", new RegExp(`\\bwe (manually )?(review|approve|verify) (all|every|each) ${APP}|\\b(until|before) (you|your app|the app|it|they)\\b[^.]{0,60}\\b(are|is|has been|have been) (reviewed|approved|verified)\\b[^.]{0,60}|\\b(all|every|each) ${APP}[^.]{0,60}\\b(is|are) (\\w+ )?(reviewed|approved|verified)\\b`, "i")],
  ["review", IMPLIED],
  ["review", /\bapp review\b[^.]{0,30}\b(is |are )?(required|mandatory|necessary)\b|\b(must|needs? to|required to|requires?)\b[^.]{0,60}\b(app review|submit (it |them |your app )?for review)\b|\bwhile pending\b[^.]{0,80}\bonly\b/i],
  ["listing", /\b(submit|submitting|submission|list(ed|ing)?|publish(ed|ing)?)\b[^.]{0,80}\b(marketplace|app store|app directory|app gallery|integration directory)\b/i],
  ["material", /\b(privacy policy|demo video|screencast|screen recording|test account|test credentials|terms of service|support (email|url))\b/i, /\b(must|required?|include|need|prepare|submit|provide (a|an|any|your|the|test))\b/i],
  ["create", /\b(create|creating|register|registering)\s+(\w+\s+){0,3}(app|application|client|integration|connection)\b(?! (review|assertion|secret|credential|id|component))/i],
  ["redirect", /\b(redirect|callback) ur[il]s?\b/i, /\b(must|exact(ly)?|match(es)?|https|add|register|allow|specify|enter)\b/i],
  ["scope", /\bscopes?\b/i, /\b(only|minimum|least|necessary|sensitive|restricted|additional|need)\b/i],
  ["token", /\b(access|refresh) tokens?\b/i, /\b(expires?|valid for|lifetime|lifespan|rotat(e|ed|ing)|new refresh token)\b/i],
  ["admin", /\b(admins?|administrators?|owners?)\b/i, /\b(approve[ds]?|install|authori[sz]e|allow)\b[^.]{0,60}\b(apps?|integrations?|oauth)\b|\b(apps?|integrations?)\b[^.]{0,60}\b(approved?|installed?) by\b/i],
  ["cost", /\bfees?\b|\bpaid plan\b|\benterprise plan\b|\b(pay|costs?)\b[^.]{0,30}\$\d/i, /\b(oauth|app review|submission|publish(ing)?|developer (account|program)|security assessment)\b/i],
  ["pkce", /\bPKCE\b/],
];

/** Reviews of a company, brand or phone number have their own timelines. */
const OTHER_REVIEW = /\b(brand|business|identity|publisher|domain)[- ]verification|verify-your-business|toll-?free|10dlc|\bsms\b|phone number/i;

const UNIT = { day: 1, week: 7, month: 30 } as const;
export function waitIn(raw: string): [number, number] | null {
  const s = raw.replace(/\u2019/g, "'");
  if (!/\b(review|approv|verif|hear back|turnaround|submission|submitted)/i.test(s) || NOT_APP_REVIEW.test(s)) return null;
  // A deadline for you, or a rolling limit, is not how long the provider takes.
  if (/\brolling (\d|window|limit)|\bday (limit|window|period)\b|\b(must|need to|have to)\b[^.]{0,60}\bwithin\b/i.test(s)) return null;
  if (/\b(you|developers?|admins?|owners?|apps?|users?)\b[^.]{0,20}\b(have|has|gets?|given|allowed)\b[^.]{0,20}\d/i.test(s)) return null;
  if (/\b(days?|weeks?|months?) to (complete|respond|reply|fix|finish|submit|resubmit|test|address|verify|appeal|update)\b/i.test(s)) return null;
  if (/\bif\b[^.]{0,60}\b(not|haven't|hasn't)\b/i.test(s)) return null;
  // The sentence has to say that something takes this long.
  if (!/\b(takes?|taking|took|within|usually|typically|average|expect|allow|approximately|approx|about|around|up to|turnaround|process(ing)? time|(review|approval|verification)( process| time| period)?s? (is|are|of|:)|plan for|from submission|hear back|respon(d|se))\b/i.test(s)) return null;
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
      return n >= 6 && n <= 48 && !/[{}<>;|]|=>|[?:,]$|\b(must|the|an?|to|with|and|or|of|for)$/i.test(s) && /[a-z]/.test(s);
    });
}

export function extract(pages: Page[]): Hit[] {
  const hits: Hit[] = [];
  const seen = new Set<string>();
  for (const p of pages) {
    const onTopic = /oauth|authori|review|verif|publish|distribut|marketplace|submi|approv|listing/i.test(p.url + p.title) ? 3 : 0;
    for (const original of sentences(p.text)) {
      const s = original.replace(/\u2019/g, "'");
      const key = s.toLowerCase();
      if (seen.has(key)) continue;
      const push = (kind: Kind, days?: [number, number]) => {
        seen.add(key);
        hits.push({ kind, sentence: original, url: p.url, title: p.title, days, weight: onTopic + (/\b(must|required|only|before|until)\b/i.test(s) ? 2 : 0) + (TOPIC.test(s) ? 1 : 0) + (FIRM.test(s) || IMPLIED.test(s) ? 5 : 0) - (/^if\b/i.test(s) && !IMPLIED.test(s) ? 3 : 0) + (s.split(" ").length <= 28 ? 1 : 0) });
      };
      const w = OTHER_REVIEW.test(p.url) || OTHER_REVIEW.test(s) ? null : waitIn(s);
      if (w) {
        push("wait", w);
        continue;
      }
      const r = RULES.find(([k, a, b]) => {
        if (!a.test(s) || (b && !b.test(s))) return false;
        if ((k === "open" || k === "cap") && TEST_ONLY.test(s)) return false;
        if (k === "open" && (ONLY_YOU.test(s) || /^(if|once|when|after)\b|\bmcp\b|\bedit(ing)?\b|\bupdat(e|ing)\b/i.test(s) || /\btokens?\b|\bprivate\b/i.test(s) || /\b(cannot|can't|may (cause|fail)|errors?|will fail|not (be )?(able|allowed|possible))\b/i.test(s))) return false;
        // Sales partner programmes have their own entry rules, which say nothing about OAuth.
        // A table cell or a cut-off line has lost the words that say what it applies to.
        if (GATES.has(k) && !/^["'(A-Z0-9].*[.!]["')]?$/.test(s)) return false;
        // Rules for an optional extra, such as a paid listing or a badge.
        if (GATES.has(k) && /^to (offer|enable|include|display|earn|feature|get listed|be listed)\b/i.test(s)) return false;
        if (GATES.has(k) && (/webhook/i.test(p.url) || NOT_A_GATE.test(s))) return false;
        if (k === "restricted" && /partners?[./]/i.test(p.url) && !/^https:\/\/(developers?|docs|api|dev)\./i.test(p.url)) return false;
        if (k === "review" && /\b(doesn't|don't|do not|does not|won't|not|without)\b[^.]{0,20}\b(requir|need|subject)/i.test(s) && !IMPLIED.test(s)) return false;
        if (k === "review" && UNVERIFIED_BUSINESS.test(s)) return false;
        if (k === "review" && (NOT_APP_REVIEW.test(s) || (NOT_NEEDED.test(s) && !IMPLIED.test(s)) || (TEST_ONLY.test(s) && !/^while pending\b/i.test(s) && !FIRM.test(s)))) return false;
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
      const hit = [...count].filter(([u]) => t.test(u) && !isMcp(u) && !/example|localhost|your[-_]|\/docs?\/|\/reference\//i.test(u)).sort((a, b) => b[1] - a[1])[0];
      if (hit) return hit[0];
    }
    return null;
  };
  return {
    authorizeUrl: pick(/(oauth|oidc|connect|login).*\/(authorize|authorization|auth)$/i, /\/authorize$/i),
    tokenUrl: pick(/\/(access_token|accessToken|token)$/i, /oauth[\w./]*access$/i),
  };
}

/** AI-assistant (MCP) sign-in addresses are separate from the OAuth app a developer registers. */
export const isMcp = (u: string) => /\bmcp\b/i.test(u);
