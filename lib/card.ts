import type { Guide } from "./schema.ts";
import { isManaged } from "./managed.ts";
import { mins, verdict, type Verdict } from "./score.ts";

/** The short answer, small enough for a chat reply. */
export type Card = { slug: string; name: string; v: Verdict; first: string; steps: number; yours: string; managed: boolean };
export function cardOf(g: Guide): Card {
  const you = g.steps.filter((s) => s.owner === "you").reduce((a, s) => a + s.minutes, 0);
  return { slug: g.slug, name: g.name, v: verdict(g), first: g.milestones[1].who, steps: g.steps.length, yours: mins([you, you]), managed: isManaged(g.name) };
}
