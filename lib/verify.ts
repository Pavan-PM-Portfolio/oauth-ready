import type { Claim, GuideInput } from "./schema.ts";

/** Level out typography, markdown and whitespace so only the words are compared. */
export function normalise(s: string): string {
  return s
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2010-\u2015\u2011]/g, "-")
    .replace(/[*_`#|>]/g, " ")
    .replace(/[\u00a0\u200b\s]+/g, " ")
    .toLowerCase()
    .trim();
}

export const pageKey = (url: string) => {
  try {
    const u = new URL(url);
    return (u.host.replace(/^www\./, "") + u.pathname).replace(/\/+$/, "").toLowerCase();
  } catch {
    return url;
  }
};

/** pages: text the agent really received from its fetch tool, keyed by pageKey(url). */
export function checkClaims(claims: GuideInput["claims"], pages: Map<string, string>, at: string): Claim[] {
  return claims.map((c) => {
    const page = pages.get(pageKey(c.url));
    const quote = normalise(c.quote).replace(/[.,;:]+$/, "");
    const words = quote.split(" ").length;
    const found = !!page && words >= 4 && normalise(page).includes(quote);
    return { ...c, status: found ? "verified" : "not_found", checkedAt: at };
  });
}

/** Problems worth sending back to the agent for one more attempt. */
export function problemsWith(g: GuideInput, checked: Claim[], pages: Map<string, string>): string[] {
  const out: string[] = [];
  for (const c of checked) {
    if (c.status === "verified") continue;
    out.push(
      pages.has(pageKey(c.url))
        ? `${c.id}: the quote is not on ${c.url}. Copy the exact words, or remove the claim.`
        : `${c.id}: you never fetched ${c.url}. Fetch it, cite a page you did fetch, or remove the claim.`,
    );
  }
  const ids = new Set(g.claims.map((c) => c.id));
  const used = [...g.milestones, ...g.steps, ...g.gotchas, ...g.requirements].flatMap((x) => x.claimIds).concat(g.scopeClaimIds);
  for (const id of new Set(used)) if (!ids.has(id)) out.push(`claimId ${id} is used but not defined in claims.`);
  if (g.milestones.map((m) => m.id).join() !== "build,pilot,launch") out.push("milestones must be build, pilot, launch in that order.");
  for (const m of g.milestones)
    if (m.waitDays && m.waitDays[1] > 0 && m.claimIds.length === 0)
      out.push(`${m.id}: a waiting time needs a supporting claim. If the provider publishes none, set waitDays to null.`);
  return out;
}
