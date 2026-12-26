import type { Guide } from "./schema.ts";
import { isManaged, MANAGED_CHECKED, MANAGED_RULES, MANAGED_SOURCE } from "./managed.ts";
import { days, evidence, mins, verdict } from "./score.ts";

const cites = (ids: string[]) => (ids.length ? ` [${ids.join(", ")}]` : "");

/** The same guide for a coding agent or a README. */
export function toMarkdown(g: Guide, url: string): string {
  const v = verdict(g);
  const e = evidence(g);
  const out = [
    `# ${g.name}: OAuth app setup and approval`,
    `Source: ${url}`,
    `Result: ${v.label}. Longest wait: ${v.time}. Before that: ${g.milestones[1].who}. Quotes found on their source page: ${e.verified} of ${e.total}.`,
    "", g.summary, "", "## Do you need your own app?",
    isManaged(g.name)
      ? `Composio lists a managed ${g.name} OAuth app (checked ${MANAGED_CHECKED}, ${MANAGED_SOURCE}). Users can connect through it while your own app is in progress. Register your own for your name on the consent screen, extra scopes, high volume or a self-hosted version (${MANAGED_RULES}).`
      : `Composio did not list a managed ${g.name} OAuth app on ${MANAGED_CHECKED} (${MANAGED_SOURCE}), so register your own.`,
    "", "## Milestones",
    ...g.milestones.map((m, i) => `${i + 1}. **${m.title}**: ${m.who}. ${m.unlock} Hands-on about ${mins(m.handsOnMinutes)} (our estimate). Wait: ${m.waitDays ? days(m.waitDays) : "not published"}. ${m.waitNote}${cites(m.claimIds)}`),
    "", "## Steps",
    "Steps marked AGENT can be done by a coding agent. Stop and hand over to the person for steps marked PERSON.",
    ...g.steps.map((s, i) => `${i + 1}. [${s.owner === "agent" ? "AGENT" : "PERSON"}] **${s.title}** (${s.minutes} min). ${s.detail}${s.ifBlocked ? ` If blocked: ${s.ifBlocked}` : ""}${cites(s.claimIds)}`),
  ];
  if (g.authorizeUrl) out.push("", `Authorize address: ${g.authorizeUrl}`);
  if (g.tokenUrl) out.push(`Token address: ${g.tokenUrl}`);
  if (g.requirements.length) out.push("", "## Have ready", ...g.requirements.map((r) => `- ${r.text}${cites(r.claimIds)}`));
  if (g.gotchas.length) out.push("", "## What catches people out", ...g.gotchas.map((x) => `- **${x.title}**: ${x.detail}${cites(x.claimIds)}`));
  out.push("", "## Scopes", g.scopeAdvice + cites(g.scopeClaimIds));
  if (g.unknowns.length) out.push("", "## Not confirmed", ...g.unknowns.map((u) => `- ${u}`));
  out.push("", "## Sources", ...g.claims.map((c) => `- [${c.id}] ${c.status === "verified" ? "Quote found" : "QUOTE NOT FOUND, do not rely on this"}: "${c.quote}" ${c.url}`));
  return out.join("\n") + "\n";
}

export const providerEmail = (g: Guide) =>
  `Hello,\n\nWe are building an integration that connects our customers' ${g.name} accounts using OAuth. We have read your public documentation and have a few questions it does not answer:\n\n${g.unknowns.map((u, i) => `${i + 1}. ${u}`).join("\n")}\n\nThe scopes we plan to request are: [add your scopes]\nWhat the integration does: [one sentence]\n\nThank you.`;
