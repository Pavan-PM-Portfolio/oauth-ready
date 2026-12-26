import test from "node:test";
import assert from "node:assert/strict";
import { findCandidates } from "../lib/find.ts";
import { investigate, NotFound } from "../lib/investigate.ts";
import { handle } from "../lib/mcp.ts";
import { isManaged, managedCount } from "../lib/managed.ts";
import { planFor } from "../lib/plan.ts";

const page = (title: string, about: string) => `<html><head><title>${title}</title><meta name="description" content="${about}"></head><body>${"word ".repeat(100)}</body></html>`;
const web: Record<string, string> = {
  "https://linear.com/": page("Linear Technology", "Linear makes analog chips for industry"),
  "https://linear.app/": page("Linear", "Linear is the tool for planning software"),
  "https://linear.io/": page("linear.io domain for sale", "Buy this domain today for your brand"),
};
const get = async (u: string) => ({ status: web[u] ? 200 : 404, type: "text/html", body: web[u] ?? "", url: u });
const f = (async () => Response.json({ results: [{ trackName: "Linear Mobile", sellerName: "Linear Orbit", sellerUrl: "https://linear.app/x", artworkUrl100: "https://evil.example/x.png" }, { trackName: "Backgrounds for Linear", sellerName: "Addon", sellerUrl: "https://addon.example" }, { trackName: "Linear Algebra", sellerName: "Maths Co", sellerUrl: "https://maths.example" }] })) as unknown as typeof fetch;

test("a shared name lists every brand once, and skips parked domains", async () => {
  const c = await findCandidates("linear", [], { get, f });
  const sites = c.map((x) => x.site);
  assert.ok(sites.includes("linear.app") && sites.includes("linear.com") && !sites.includes("linear.io"), JSON.stringify(c));
  assert.ok(sites.includes("maths.example") && !sites.includes("addon.example"));
  assert.equal(new Set(c.map((x) => x.name + x.site)).size, c.length);
  assert.ok(c.every((x) => !x.icon), "icons only from Apple");
});
test("a side site never replaces the main address", async () => {
  const w: Record<string, string> = { "https://zoom.com/": page("Zoom", "Meetings and more at zoom") + "https://zoom.us/join", "https://zoom.ai/": page("Zoom AI", "Voice agents by zoom") + "https://zoom.us/ai" };
  const c = await findCandidates("zoom", [], { get: async (u) => ({ status: w[u] ? 200 : 404, type: "text/html", body: w[u] ?? "", url: u }), f });
  assert.deepEqual(c.filter((x) => x.name === "Zoom").map((x) => x.site), ["zoom.com"]);
});
test("one name can be a family of products", async () => {
  const c = await findCandidates("google", [], { get, f });
  assert.ok(c.filter((x) => x.name.startsWith("Google ")).length >= 4);
});
test("choosing another brand never uses the famous one's docs", async () => {
  const asked: string[] = [];
  await assert.rejects(investigate("linear.io", { fetcher: async (u) => (asked.push(u), { status: 404, type: "text/html", body: "", url: u }), probeFn: async () => [] }), NotFound);
  assert.ok(!asked.some((u) => u.includes("linear.app")));
});
test("managed app list matches Composio's count", () => {
  assert.equal(managedCount, 159);
  assert.ok(isManaged("Gmail") && isManaged("monday") && !isManaged("Figment"));
});
test("launch plan works backwards, and admits when a date is too soon", () => {
  const m = (w: [number, number] | null) => ({ milestones: [{ handsOnMinutes: [60, 300] }, { handsOnMinutes: [0, 0] }, { handsOnMinutes: [0, 300], waitDays: w }] }) as never;
  const ok = planFor(m([7, 28]), "2027-03-31", "2027-01-01");
  assert.ok(ok.kind === "ok" && ok.submitBy === "2027-03-03" && ok.startBy === "2027-03-01");
  const late = planFor(m([7, 28]), "2027-01-10", "2027-01-01");
  assert.ok(late.kind === "late" && late.earliest === "2027-01-31");
  assert.equal(planFor(m(null), "2027-03-31", "2027-01-01").kind, "unknown");
});
test("agents can connect, list and read guides", async () => {
  const rpc = (method: string, params = {}) => handle({ jsonrpc: "2.0", id: 1, method, params }, "https://x.test", () => false) as Promise<any>;
  assert.equal((await rpc("initialize", { protocolVersion: "2025-06-18" })).result.protocolVersion, "2025-06-18");
  assert.equal((await rpc("tools/list")).result.tools.length, 3);
  assert.match((await rpc("tools/call", { name: "get_guide", arguments: { slug: "gmail" } })).result.content[0].text, /# Gmail/);
  assert.equal((await rpc("tools/call", { name: "investigate_app", arguments: { app: "zoom" } })).result.isError, true);
  assert.equal((await rpc("nope")).error.code, -32601);
  assert.equal(await handle({ jsonrpc: "2.0", method: "notifications/initialized" }, "https://x.test", () => true), null);
});
