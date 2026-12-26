import test from "node:test";
import assert from "node:assert/strict";
import { investigate, NotFound } from "../lib/investigate.ts";
import { verdict } from "../lib/score.ts";
import { dropBlocks, parsePage, scoreLink } from "../lib/crawl.ts";
import { waitIn } from "../lib/extract.ts";
import { sites } from "./sites.ts";

const run = (k: string) =>
  investigate(sites[k].q, {
    fetcher: async (u) => {
      const key = u.split(/[?#]/)[0];
      const e = sites[k].s[key] ?? sites[k].s[key + "/"];
      if (e) return { status: 200, type: e[0], body: e[1], url: key };
      return { status: k === "wrongco" && u.includes("orbit.com") ? 403 : 404, type: "text/html", body: "", url: key };
    },
    probeFn: async () => [],
    model: async () => null,
  });

test("self-serve app: code advice about verifying state is not an app review", async () => {
  const g = await run("selfserve");
  assert.equal(g.gate, "unknown");
  assert.equal(g.milestones[2].waitDays, null);
  assert.ok(!g.summary.includes("reviews apps"));
});
test("marketplace: development stores without review do not mean no review", async () => {
  const g = await run("marketplace");
  assert.equal(g.gate, "review");
  assert.deepEqual(g.milestones[2].waitDays, [28, 42]);
  assert.ok(!JSON.stringify(g.milestones[1]).includes("development stores"));
});
test("partner-only: sandbox access does not hide the partner rule", async () => {
  const g = await run("partner");
  assert.equal(g.gate, "restricted");
  assert.equal(verdict(g).level, 4);
});
test("key-only app: no OAuth guide is written", async () => {
  await assert.rejects(run("apikey"), (e: Error) => e instanceof NotFound && /does not appear to support OAuth/.test(e.message));
});
test("optional verification means no gate", async () => {
  const g = await run("llms");
  assert.equal(g.gate, "none");
  assert.equal(verdict(g).level, 1);
});
test("a broken link does not stop the run, but one line is not a guide", async () => {
  await assert.rejects(run("percent"), NotFound);
});
test("docs on a sister domain are followed", async () => {
  assert.ok((await run("otherdomain")).pagesRead.some((p) => p.url.includes("chatly.dev")));
});
test("never switches to another company with the same name", async () => {
  await assert.rejects(run("wrongco"), (e: Error) => e instanceof NotFound && /orbit\.com/.test(e.message));
});
test("deadlines and rolling limits are not review times", () => {
  assert.equal(waitIn("30-day limit: Wait until your earliest submission in that period falls outside the rolling 30-day window."), null);
  assert.equal(waitIn("Calls must be made within 30 days of submitting for App Review."), null);
  assert.deepEqual(waitIn("We review most submissions within 5 days."), [0, 5]);
});
test("a popular name starts from its docs, and a moved address falls back to a search", async () => {
  const asked: string[] = [];
  const fetcher = async (u: string) => (asked.push(u), { status: 404, type: "text/html", body: "", url: u });
  await assert.rejects(investigate("instagram", { fetcher, probeFn: async () => [] }), NotFound);
  assert.ok(asked[0].startsWith("https://developers.facebook.com/"));
  assert.ok(asked.includes("https://instagram.com/"));
});
test("hostile pages are parsed quickly", () => {
  const n = 300_000;
  const nasty = ["\t\u2003".repeat(n), "<script".repeat(n / 6), "<pre>".repeat(n / 5), "<a href='x'".repeat(n / 11), "<".repeat(n), "<!--".repeat(n / 4), "\n ".repeat(n), "[a](".repeat(n / 4), "<a href='https://a.com/x'>".repeat(n / 26)];
  for (const s of nasty) {
    const t = Date.now();
    parsePage("https://a.com/", "text/html", "<html>" + s);
    parsePage("https://a.com/", "text/markdown", s);
    assert.ok(Date.now() - t < 1500, `${s.slice(0, 12)} took ${Date.now() - t} ms`);
  }
  assert.equal(scoreLink("https://a.com/save-50%-today", ""), 0);
  assert.equal(dropBlocks("a<script>x</script >b<pre>c", ["script", "pre"]).replace(/\s/g, ""), "ab<pre>c");
});
