import { z } from "zod";

/** One fact, tied to the exact words on a provider's own page. */
export const ClaimInput = z.object({
  id: z.string().describe("Short id such as c1"),
  text: z.string().describe("The fact in plain words, one sentence"),
  url: z.string().describe("URL of a page you fetched in this session"),
  quote: z.string().describe("8 to 30 consecutive words copied exactly from that page"),
});

export const Milestone = z.object({
  id: z.enum(["build", "pilot", "launch"]),
  title: z.string().describe("What you can do once here, e.g. 'Up to 100 named test users'"),
  who: z.string().describe("Exactly who can connect at this point, with any cap"),
  unlock: z.string().describe("What gets you here"),
  handsOnMinutes: z.tuple([z.number(), z.number()]).describe("Your own estimate of active work, low and high"),
  waitDays: z
    .tuple([z.number(), z.number()])
    .nullable()
    .describe("Calendar days waiting on the provider. [0,0] if none. null if the provider publishes no timeline"),
  waitNote: z.string(),
  claimIds: z.array(z.string()),
});

export const Step = z.object({
  title: z.string(),
  detail: z.string().describe("What to do, specific enough to follow without other docs"),
  owner: z.enum(["agent", "you"]).describe("'you' for anything needing a login, legal acceptance, identity, payment or a CAPTCHA"),
  milestone: z.enum(["build", "pilot", "launch"]),
  minutes: z.number(),
  link: z.string().nullable(),
  ifBlocked: z.string().nullable().describe("What usually goes wrong here and what to do"),
  claimIds: z.array(z.string()),
});

export const GuideInput = z.object({
  name: z.string(),
  website: z.string(),
  supportsOAuth: z.boolean(),
  summary: z.string().describe("Two sentences: how hard this is and why"),
  gate: z
    .enum(["none", "listing", "review", "restricted", "unknown"])
    .describe(
      "What stands between you and any user connecting. none: nothing. listing: only a marketplace listing lifts a cap or limit. review: the provider must verify the app or scopes. restricted: only approved companies or partners. unknown: the docs did not say",
    ),
  milestones: z.array(Milestone).length(3),
  requirements: z.array(z.object({ text: z.string(), claimIds: z.array(z.string()) })),
  steps: z.array(Step).min(3),
  gotchas: z.array(z.object({ title: z.string(), detail: z.string(), claimIds: z.array(z.string()) })),
  scopeClaimIds: z.array(z.string()),
  scopeAdvice: z.string().describe("How scope choice changes the approval path"),
  unknowns: z.array(z.string()).describe("Questions the docs did not answer, phrased as questions to the provider"),
  authorizeUrl: z.string().nullable(),
  tokenUrl: z.string().nullable(),
  claims: z.array(ClaimInput),
});
export type GuideInput = z.infer<typeof GuideInput>;

export type Claim = z.infer<typeof ClaimInput> & { status: "verified" | "not_found"; checkedAt: string };
export type EndpointTest = { label: string; url: string; result: string; ok: boolean; testedAt: string };

export type Guide = Omit<GuideInput, "claims"> & {
  slug: string;
  origin: "library" | "live";
  createdAt: string;
  claims: Claim[];
  tests: EndpointTest[];
  /** How the wording was produced. Facts always come from quoted sources. */
  writer: "person" | "rules" | "model";
  pagesRead: { url: string; title: string }[];
};
