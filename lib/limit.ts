/** Best effort on serverless, where each instance counts for itself. */
const hits = new Map<string, number[]>();
let day = "";
let today = 0;
export function limited(ip: string): boolean {
  const now = Date.now();
  const d = new Date(now).toISOString().slice(0, 10);
  if (d !== day) [day, today] = [d, 0];
  const mine = (hits.get(ip) ?? []).filter((t) => now - t < 3_600_000);
  if (mine.length >= 20 || today >= Number(process.env.DAILY_GENERATION_LIMIT || 200)) return true;
  if (hits.size > 5000) hits.clear();
  hits.set(ip, [...mine, now]);
  today++;
  return false;
}
export const ipOf = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
