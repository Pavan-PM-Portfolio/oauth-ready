import test from "node:test";
import assert from "node:assert/strict";
import { checkClaims, normalise, pageKey, problemsWith } from "../lib/verify.ts";
import { assertPublic, isPrivateIp, probe } from "../lib/probe.ts";
import { investigate, NotFound, parseInput } from "../lib/investigate.ts";
import { waitIn } from "../lib/extract.ts";
import { verdict } from "../lib/score.ts";
import { fetcher } from "./fixture.ts";

const deps = { fetcher, probeFn: async () => [], model: async () => null };

test("a quote counts only if its words are on the page", () => {
  const pages = new Map([[pageKey("https://a.com/x"), "We\u2019ll **review** your\n app within 10 business days."]]);
  const c = (quote: string, url = "https://a.com/x/") => checkClaims([{ id: "c1", text: "t", url, quote }], pages, "now")[0].status;
  assert.equal(c("we'll review your app within 10 business days"), "verified");
  assert.equal(c("we will review your app within 5 days"), "not_found");
  assert.equal(c("review your app within 10", "https://a.com/other"), "not_found");
  assert.equal(c("your app"), "not_found");
});

test("private and odd addresses are refused", async () => {
  for (const ip of ["127.0.0.1", "10.1.2.3", "169.254.169.254", "172.20.0.1", "192.168.1.1", "::1", "fd00::1", "::ffff:127.0.0.1", "100.64.0.1"]) assert.ok(isPrivateIp(ip), ip);
  assert.ok(!isPrivateIp("8.8.8.8"));
  for (const u of ["http://a.com/", "https://127.0.0.1/", "https://localhost/", "https://u:p@a.com/", "https://a.com:8080/", "https://[::1]/"]) await assert.rejects(assertPublic(u));
});

test("endpoint test reports what really happened", async () => {
  const ok = async (u: string) => new URL(u);
  const f = (async (u: URL) => (u.pathname === "/token" ? new Response('{"error":"invalid_client"}', { status: 401 }) : new Response("", { status: 404 }))) as unknown as typeof fetch;
  const r = await probe("https://a.com/authorize", "https://a.com/token", f, ok);
  assert.equal(r[0].ok, false);
  assert.match(r[1].result, /invalid_client/);
});

test("waiting times", () => {
  assert.deepEqual(waitIn("Reviews usually take 5-10 business days after submission."), [7, 14]);
  assert.deepEqual(waitIn("The functional review takes up to 10 weeks for new submissions and 6 weeks for updates."), [0, 70]);
  assert.equal(waitIn("Refresh tokens expire after 30 days if not used for approval."), null);
  assert.equal(waitIn("Your free trial lasts 14 days."), null);
});

test("investigates an unknown app end to end", async () => {
  const seen: string[] = [];
  const g = await investigate("Acme", { ...deps, emit: (e) => seen.push(e.type) });
  assert.equal(g.gate, "review");
  assert.deepEqual(g.milestones[2].waitDays, [7, 14]);
  assert.equal(verdict(g).level, 2);
  assert.equal(g.authorizeUrl, "https://auth.acme.com/oauth/authorize");
  assert.equal(g.tokenUrl, "https://auth.acme.com/oauth/token");
  assert.ok(g.claims.length >= 5);
  assert.ok(g.claims.every((c) => c.status === "verified"), JSON.stringify(g.claims.filter((c) => c.status !== "verified")));
  assert.ok(!JSON.stringify(g).includes("90 days"), "script text must not be read");
  assert.ok(seen.includes("page") && seen.includes("found"));
});

test("a model draft with an invented quote is thrown away", async () => {
  const g = await investigate("acme.com", { ...deps, model: async (d) => ({ ...d, summary: "INVENTED", claims: [...d.claims, { id: "c99", text: "x", url: "https://developers.acme.com/docs/oauth", quote: "approval is always instant for everyone" }] }) });
  assert.equal(g.writer, "rules");
  assert.ok(!g.summary.includes("INVENTED"));
});

test("says so when it finds nothing", async () => {
  await assert.rejects(investigate("nosuchapp", deps), NotFound);
});

test("input forms", () => {
  assert.equal(parseInput("https://developers.notion.com/docs").name, "Notion");
  assert.equal(parseInput("linear.app").url, "https://linear.app/");
  assert.equal(parseInput("Zoho CRM").url, null);
  assert.equal(normalise("A [link](http://x.y) \u201cq\u201d"), 'a link "q"');
});
