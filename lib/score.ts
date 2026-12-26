import type { Guide, GuideInput } from "./schema.ts";

export type Verdict = { level: 1 | 2 | 3 | 4; label: string; time: string };

export const days = ([lo, hi]: [number, number]) => {
  const one = (d: number) => (d < 14 ? `${d} day${d === 1 ? "" : "s"}` : `${Math.round(d / 7)} weeks`);
  if (hi === 0) return "no wait";
  if (lo >= 14 && Math.round(lo / 7) !== Math.round(hi / 7)) return `${Math.round(lo / 7)} to ${Math.round(hi / 7)} weeks`;
  return lo === hi || lo === 0 ? `up to ${one(hi)}` : hi < 14 ? `${lo} to ${hi} days` : `${one(lo)} to ${one(hi)}`;
};
export const mins = ([lo, hi]: [number, number]) => {
  const f = (m: number) => (m < 90 ? `${m} min` : `${+(m / 60).toFixed(1)} h`);
  return lo === hi ? f(lo) : `${f(lo)} to ${f(hi)}`;
};

/** Difficulty is computed, never chosen by the model, so guides can be compared. */
export function verdict(g: Pick<GuideInput | Guide, "gate" | "milestones">): Verdict {
  const launch = g.milestones[2];
  const wait = launch.waitDays;
  if (g.gate === "restricted") return { level: 4, label: "Approval required", time: wait ? days(wait) : "no published timeline" };
  if (g.gate === "unknown") return { level: 3, label: "Approval path unclear", time: "ask the provider" };
  if (!wait) return { level: 3, label: "Wait is unknown", time: "no published timeline" };
  if (wait[1] === 0) return { level: 1, label: "Ready the same day", time: "no wait" };
  if (wait[1] <= 21) return { level: 2, label: "Short review", time: days(wait) };
  return { level: 3, label: "Long review", time: days(wait) };
}

export function evidence(g: Guide) {
  const verified = g.claims.filter((c) => c.status === "verified").length;
  return { verified, total: g.claims.length };
}
