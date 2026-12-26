import type { GuideInput } from "./schema.ts";
import type { Hit, Kind } from "./extract.ts";

/** Turns quoted sentences into a guide using fixed rules. Nothing here can state a provider fact without a quote. */
export function writeGuide(name: string, website: string, hits: Hit[], ep: { authorizeUrl: string | null; tokenUrl: string | null }): GuideInput {
  const claims: GuideInput["claims"] = [];
  const cite = (h?: Hit): string[] => {
    if (!h) return [];
    const old = claims.find((c) => c.quote === h.sentence);
    if (old) return [old.id];
    const id = `c${claims.length + 1}`;
    claims.push({ id, text: h.sentence, url: h.url, quote: h.sentence });
    return [id];
  };
  const of = (k: Kind, n = 1) => hits.filter((h) => h.kind === k).slice(0, n);
  const one = (k: Kind) => of(k)[0];
  const [restricted, review, open, listing, cap] = (["restricted", "review", "open", "listing", "cap"] as Kind[]).map(one);
  /** Several times on one page usually describe stages, so plan for the longest. */
  const wait = hits.filter((h) => h.kind === "wait" && h.url === one("wait")?.url).sort((a, b) => b.days![1] - a.days![1])[0];

  // Conflicting or missing statements give "unknown". A wrong "ready today" costs more than an honest question.
  const barrier = restricted ?? review;
  const mixed = !!(open && barrier);
  const gate: GuideInput["gate"] = mixed ? "unknown" : restricted ? "restricted" : review ? "review" : open ? "none" : listing && cap ? "listing" : "unknown";
  const waitDays = gate === "none" ? ([0, 0] as [number, number]) : gate === "unknown" ? null : wait?.days ?? null;
  const summaries: Record<GuideInput["gate"], string> = {
    none: `${name} appears to let you create an OAuth app and connect other people's accounts without waiting for approval. Check the optional listing rules only if you want to appear in their directory.`,
    listing: `You can start with ${name} straight away, but the number of accounts is capped until your app is listed. Plan the listing review into your launch date.`,
    review: `${name} reviews apps before they are open to everyone, so build first and treat the review as a separate project. ${wait ? "They publish how long it takes." : "We found no published review time in the pages we read."}`,
    restricted: `${name} limits who can get this access, so confirm you qualify before you build. Everything after that depends on their decision.`,
    unknown: mixed ? `${name}'s docs say one thing about needing approval in one place and something different in another. Both are quoted below, so ask them which applies to you.` : `The pages we could read explain ${name}'s OAuth setup but not whether an app needs approval. Ask them before you commit to a launch date.`,
  };
  const s = (h: Hit | undefined, fallback: string) => (h ? `${name} says: "${h.sentence}"` : fallback);
  const none = (k: string) => `We found no statement about ${k} in the pages we read.`;

  const milestones: GuideInput["milestones"] = [
    {
      id: "build",
      title: "Your own account connects",
      who: "You and your test accounts",
      unlock: "Create the OAuth app, add a redirect address and run the consent screen once.",
      handsOnMinutes: [30, 90],
      waitDays: gate === "restricted" ? null : [0, 0],
      waitNote: gate === "restricted" ? "Access may have to be granted before you can test." : "Nothing to wait for that we could find.",
      claimIds: cite(one("create")),
    },
    {
      id: "pilot",
      title: cap ? "First customers, up to a cap" : "First customers",
      who: s(cap, none("a limit on early users")),
      unlock: "Ask a few real users to connect, and watch for admin approval on their side.",
      handsOnMinutes: [60, 180],
      waitDays: cap || gate === "none" || gate === "listing" ? [0, 0] : null,
      waitNote: cap ? "No wait until you reach the cap." : none("early-stage limits"),
      claimIds: cite(cap),
    },
    {
      id: "launch",
      title: "Anyone can connect",
      who: gate === "none" ? "Any account" : gate === "unknown" ? "Not confirmed" : "Any account, once approved",
      unlock: mixed ? `One page says: "${open!.sentence}" Another says: "${barrier!.sentence}"` : s(gate === "none" ? open : barrier ?? listing, none("what opens the app to everyone")),
      handsOnMinutes: gate === "none" ? [30, 90] : [240, 960],
      waitDays,
      waitNote: gate === "none" ? "Their docs say no approval is needed." : gate === "unknown" ? "Depends on whether approval applies to you." : s(wait, "No review time is published in the pages we read."),
      claimIds: [...new Set([...(open ? cite(open) : []), ...(gate === "none" ? [] : cite(barrier ?? listing)), ...(gate === "none" || gate === "unknown" ? [] : cite(wait))])],
    },
  ];

  const steps: GuideInput["steps"] = [
    { title: "Create the OAuth app", detail: s(one("create"), `Sign in to ${name}'s developer portal and create a new app. Choose the option for apps used by other people's accounts, not a private or internal one.`), owner: "you", milestone: "build", minutes: 15, link: one("create")?.url ?? null, ifBlocked: "If you cannot see a developer area, your account may need admin rights or a paid plan. Ask a workspace admin, or use a fresh test account.", claimIds: cite(one("create")) },
    { title: "Add your redirect address", detail: s(one("redirect"), "Add the exact https address your app sends people back to. It has to match character for character, including any trailing slash."), owner: "you", milestone: "build", minutes: 5, link: one("redirect")?.url ?? null, ifBlocked: "A redirect mismatch error means the address in your request differs from the saved one. Copy it from the portal rather than typing it.", claimIds: cite(one("redirect")) },
    { title: "Choose the fewest scopes that work", detail: s(one("scope"), "List what your product reads and writes, then request only the scopes those actions need."), owner: "agent", milestone: "build", minutes: 20, link: one("scope")?.url ?? null, ifBlocked: null, claimIds: cite(one("scope")) },
    { title: "Build the consent and token exchange", detail: `Send people to ${ep.authorizeUrl ?? "the provider's authorize address"}, then swap the returned code at ${ep.tokenUrl ?? "the token address"} from your server. Keep the client secret on the server only.${one("pkce") ? " The docs mention PKCE, so support it." : ""}`, owner: "agent", milestone: "build", minutes: 45, link: null, ifBlocked: "invalid_client usually means the secret is wrong or sent in the wrong place. invalid_grant usually means the code was reused or expired.", claimIds: cite(one("pkce")) },
    { title: "Store and refresh tokens", detail: s(one("token"), "Save tokens encrypted, refresh them before they expire, and ask the person to reconnect if a refresh fails."), owner: "agent", milestone: "pilot", minutes: 40, link: one("token")?.url ?? null, ifBlocked: null, claimIds: cite(one("token")) },
  ];
  if (gate !== "none") {
    steps.push(
      { title: "Prepare the review pack", detail: s(one("material"), "Get your privacy policy, support contact, a short screen recording of the consent flow and a test login ready before you submit."), owner: "agent", milestone: "launch", minutes: 120, link: one("material")?.url ?? null, ifBlocked: null, claimIds: cite(one("material")) },
      { title: gate === "restricted" ? "Apply for access" : gate === "unknown" ? "Ask whether approval is needed" : "Submit for review", detail: s(barrier ?? listing, `Contact ${name}'s developer support with the questions listed under "Not confirmed".`), owner: "you", milestone: "launch", minutes: 60, link: (barrier ?? listing)?.url ?? null, ifBlocked: "If you are turned down, reply with the change you made against each point rather than resubmitting the same version.", claimIds: cite(barrier ?? listing) },
    );
  }

  const gotcha = (title: string, h?: Hit) => (h ? [{ title, detail: `"${h.sentence}"`, claimIds: cite(h) }] : []);
  const gotchas = [
    ...gotcha("Early limit on accounts", cap),
    ...gotcha("A customer's admin may have to approve you", one("admin")),
    ...gotcha("Tokens do not last forever", one("token")),
    ...gotcha("There may be a cost", one("cost")),
  ];
  const requirements = [...of("material", 3), ...of("review", 2)].map((h) => ({ text: h.sentence, claimIds: cite(h) }));

  const unknowns = [
    ...(gate === "unknown" ? ["Does an OAuth app used by other companies need your approval before launch?"] : []),
    ...(gate !== "none" && !wait ? ["How long does review usually take from submission to decision?"] : []),
    ...(!cap ? ["Is there a limit on how many accounts can connect before approval?"] : []),
    ...(!one("cost") ? ["Is there any fee or paid plan needed to create or publish an OAuth app?"] : []),
    ...(!one("scope") ? ["Do any scopes trigger extra checks?"] : []),
  ];
  return {
    name, website, supportsOAuth: true, summary: summaries[gate], gate, milestones, requirements, steps, gotchas,
    scopeClaimIds: cite(one("scope")),
    scopeAdvice: s(one("scope"), "The pages we read did not say which scopes need extra checks. Request as few as possible, since narrower access is easier to justify."),
    unknowns, ...ep, claims,
  };
}
