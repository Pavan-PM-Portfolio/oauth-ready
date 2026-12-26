/** Runs the live investigator on real apps and prints what it concluded, so changes to the rules can be judged.
 *  Usage: npm run try -- "Zoom, linear.app"   or   npm run try -- hints   to test every address in lib/known.ts */
import { appendFile } from "node:fs/promises";
import { safeFetch } from "../lib/crawl.ts";
import { investigate, NotFound } from "../lib/investigate.ts";
import { knownApps } from "../lib/known.ts";
import { verdict } from "../lib/score.ts";

const say = async (s: string) => {
  console.log(s);
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, s + "\n\n");
};
const arg = process.argv.slice(2).join(" ").trim();
if (arg === "hints") {
  for (const [name, url] of knownApps) {
    const r = await safeFetch(url).catch((e: Error) => ({ status: 0, body: "", url: e.message }));
    await say(`${r?.status === 200 && r.body ? "ok" : "x "} ${name} ${r?.status} ${r?.body.length} ${r?.url}`);
  }
} else {
  for (const app of arg.split(",").map((s) => s.trim()).filter(Boolean)) {
    const t = Date.now();
    try {
      const g = await investigate(app);
      const v = verdict(g);
      await say(`## ${app}: ${v.label}, ${v.time} (gate ${g.gate}, ${((Date.now() - t) / 1000).toFixed(1)} s, ${g.claims.filter((c) => c.status === "verified").length}/${g.claims.length} quotes)`);
      await say(g.milestones.map((m) => `- ${m.id}: ${m.who} | ${m.waitNote} | ${JSON.stringify(m.waitDays)} | ${m.unlock}`).join("\n"));
      await say(`Endpoints: ${g.tests.map((x) => `${x.url} ${x.ok}`).join(" ; ") || "none"}`);
      await say("Quotes:\n" + g.claims.map((c) => `- ${c.quote} (${c.url})`).join("\n"));
      await say("Pages: " + g.pagesRead!.map((p) => p.url).join(" "));
    } catch (e) {
      await say(`## ${app}: no guide (${((Date.now() - t) / 1000).toFixed(1)} s)\n${e instanceof NotFound ? e.message : String(e)}`);
    }
  }
}
