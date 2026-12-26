import test from "node:test";
import assert from "node:assert/strict";
import { investigate, NotFound } from "../lib/investigate.ts";
import { verdict } from "../lib/score.ts";
import { dropBlocks, parsePage, scoreLink } from "../lib/crawl.ts";
import { extract, waitIn } from "../lib/extract.ts";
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
test("mistakes made on real docs stay fixed", () => {
  for (const s of [
    "With the initial submission plus the 2 extensions, developers gets 90 days to complete their testing.",
    "Once the email has been sent, business admins will have 60 days to complete the verification process.",
  ]) assert.equal(waitIn(s), null, s);
  assert.deepEqual(waitIn("The review process can take up to 10 weeks."), [0, 70]);
  const kinds = (text: string, url = "https://docs.a.com/oauth") => extract([{ url, title: "OAuth", text, links: [] }]).map((h) => h.kind);
  assert.ok(!kinds("The Developer Logs API is only available to organizations on the Enterprise plan with the Governance add-on.").includes("restricted"));
  assert.ok(!kinds("Verification is optional, but we strongly recommend it for everyone.", "https://docs.a.com/webhooks/overview").includes("open"));
  assert.ok(!kinds("Requesting them from a user without approval from Discord may cause errors or undocumented behavior in the OAuth2 flow.").includes("open"));
  assert.ok(!kinds("For newly created OAuth apps, no API access is granted until scopes are explicitly requested and approved.").includes("review"));
  assert.ok(!kinds("The OAuth client is approved and has an owner.").includes("review"));
  assert.deepEqual(kinds("While pending, the client can only be used by the client owner for testing and other users cannot authorize with it."), ["review"]);
  for (const x of ["To access this information, apps must decode and verify the JWTs.", "Because the parts don\u2019t reach user files, using them doesn\u2019t require production approval like other permissions do."]) assert.ok(!kinds(x).includes("review"), x);
  assert.ok(!kinds("allows your app to upload/update builds for a user's applications - only available to approved partners").includes("restricted"));
  assert.ok(!kinds("If the Security Review team determines the requested scope is not necessary for your app, they may reject the scope request.").includes("open"));
  assert.deepEqual(kinds("If your app will only be used by app users who have a role on the app itself, App Review is not required."), ["review"]);
  assert.equal(waitIn("If the process is not completed within 60 days, all calls to endpoints will be subjected to verification checks."), null);
  assert.equal(waitIn("If after two weeks you haven\u2019t applied for approval, linking is frozen within 14 days."), null);
  assert.ok(!kinds("To offer paid plans for your app or to include a badge in your listing, you must complete the publisher verification process for your organization.").includes("review"));
  assert.ok(!kinds("Log significant events, such as PRs being merged without approval, admin actions like modifying users, and apps that are installed.").includes("open"));
  assert.ok(!kinds("Review of a submission can take 8-10 business days.", "https://www.a.com/help/us-toll-free-verification.md").includes("wait"));
  assert.ok(!kinds("All apps must complete the brand verification step first, which typically takes 2-3 business days.").includes("wait"));
  for (const x of ["If you are building an MCP client, you can connect without a review by using a metadata document.", "Once it is approved, you can edit your app any time without approval process."]) assert.ok(!kinds(x).includes("open"), x);
  assert.deepEqual(kinds("Any workspace can install your app without approval from us."), ["open"]);
  const both = extract([{ url: "https://docs.a.com/publish", title: "Publish", links: [], text: "You can re-publish unpublished apps at a later date, though it will need to be fully reviewed again before being published.\nPublic apps can be used by anyone with an account and must be reviewed and approved by us." }]);
  assert.match(both[0].sentence, /^Public apps/);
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
