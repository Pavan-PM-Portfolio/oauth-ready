import { investigate, NotFound } from "./investigate.ts";
import { isManaged, MANAGED_CHECKED, MANAGED_SOURCE } from "./managed.ts";
import { toMarkdown } from "./markdown.ts";
import { verdict } from "./score.ts";
import { getGuide, library, recent, saveGuide } from "./store.ts";

/** A small, stateless Model Context Protocol server, so an agent can use the guides as tools. */
const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
export const TOOLS = [
  {
    name: "list_guides",
    description: "List the apps that already have an OAuth setup and approval guide, with difficulty and longest wait.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true },
  },
  {
    name: "get_guide",
    description: "Get one guide as Markdown. Steps are marked AGENT or PERSON. Stop and hand over to the person for PERSON steps.",
    inputSchema: { type: "object", properties: { slug: { type: "string", description: "Slug from list_guides or investigate_app, such as gmail" } }, required: ["slug"], additionalProperties: false },
    annotations: { readOnlyHint: true },
  },
  {
    name: "investigate_app",
    description: "Read an app's developer docs now and write a new guide with checked quotes. Takes up to a minute and saves a public share link. Try list_guides first.",
    inputSchema: { type: "object", properties: { app: { type: "string", description: "App name, website, or the address of its OAuth docs" } }, required: ["app"], additionalProperties: false },
    annotations: { readOnlyHint: false, openWorldHint: true },
  },
];
type Rpc = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Record<string, unknown> };
const text = (t: string, isError = false) => ({ content: [{ type: "text", text: t }], ...(isError ? { isError } : {}) });

async function call(name: string, args: Record<string, unknown>, origin: string, allowed: () => boolean) {
  const url = (slug: string) => `${origin}/g/${slug}`;
  if (name === "list_guides") {
    const rows = [...(await library()), ...(await recent(40))];
    return text(rows.map((g) => { const v = verdict(g); return `- ${g.name} (slug: ${g.slug}): ${v.label}, longest wait ${v.time}. Composio managed app: ${isManaged(g.name) ? "yes" : "not listed"}.`; }).join("\n") + `\n\nManaged app list checked ${MANAGED_CHECKED}: ${MANAGED_SOURCE}`);
  }
  if (name === "get_guide") {
    const g = await getGuide(String(args.slug ?? ""));
    return g ? text(toMarkdown(g, url(g.slug))) : text("No guide with that slug. Call list_guides, or investigate_app to write one.", true);
  }
  if (name === "investigate_app") {
    const app = String(args.app ?? "").trim();
    if (app.length < 2 || app.length > 200) return text("Give an app name or website, 2 to 200 characters.", true);
    if (!allowed()) return text("Too many guides in one hour. Try again later.", true);
    try {
      const g = await investigate(app);
      await saveGuide(g);
      return text(toMarkdown(g, url(g.slug)));
    } catch (e) {
      if (!(e instanceof NotFound)) console.error("mcp investigate failed", e);
      return text(e instanceof NotFound ? e.message : "Something went wrong while writing this guide.", true);
    }
  }
  return null;
}

/** Returns null for notifications, which get no reply. */
export async function handle(m: Rpc, origin: string, allowed: () => boolean): Promise<object | null> {
  const id = m?.id ?? null;
  const fail = (code: number, message: string) => ({ jsonrpc: "2.0", id, error: { code, message } });
  if (!m || typeof m !== "object" || m.jsonrpc !== "2.0" || typeof m.method !== "string") return fail(-32600, "Invalid request");
  if (m.id === undefined) return null;
  const ok = (result: object) => ({ jsonrpc: "2.0", id, result });
  const p = m.params ?? {};
  if (m.method === "initialize")
    return ok({
      protocolVersion: VERSIONS.includes(String(p.protocolVersion)) ? p.protocolVersion : VERSIONS[1],
      capabilities: { tools: {} },
      serverInfo: { name: "oauth-ready", version: "1.0.0" },
      instructions: "Guides for setting up an OAuth app and getting it approved. Quotes are checked against the provider's page. Never do a PERSON step yourself, and never ask for client secrets.",
    });
  if (m.method === "ping") return ok({});
  if (m.method === "tools/list") return ok({ tools: TOOLS });
  if (m.method === "tools/call") {
    const r = await call(String(p.name), (p.arguments ?? {}) as Record<string, unknown>, origin, allowed);
    return r ? ok(r) : fail(-32602, "Unknown tool");
  }
  return fail(-32601, "Method not found");
}
