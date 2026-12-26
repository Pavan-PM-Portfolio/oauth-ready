import type { Guide } from "./schema.ts";

const DAY = 86_400_000;
const add = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
export type Plan =
  | { kind: "unknown"; workDays: number; askBy: string }
  | { kind: "ok" | "late"; workDays: number; waitDays: number; startBy: string; submitBy: string; earliest: string };

/** Works backwards from a launch date, using the longest published wait and our own estimate of the work. */
export function planFor(g: Pick<Guide, "milestones">, launch: string, today: string): Plan {
  const minutes = g.milestones.reduce((a, m) => a + m.handsOnMinutes[1], 0);
  const workDays = Math.max(1, Math.ceil(minutes / 60 / 5)); // five focused hours a day
  const wait = g.milestones[2].waitDays;
  if (!wait) return { kind: "unknown", workDays, askBy: today };
  const submitBy = add(launch, -wait[1]);
  const startBy = add(submitBy, -workDays);
  const earliest = add(today, workDays + wait[1]);
  return { kind: launch >= earliest ? "ok" : "late", workDays, waitDays: wait[1], startBy, submitBy, earliest };
}
