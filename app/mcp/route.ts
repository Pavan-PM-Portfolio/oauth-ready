import { ipOf, limited } from "@/lib/limit";
import { handle } from "@/lib/mcp";

export const runtime = "nodejs";
export const maxDuration = 180;
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, mcp-protocol-version, mcp-session-id, authorization", "access-control-allow-methods": "POST, OPTIONS" };

export async function POST(req: Request) {
  const raw = await req.text();
  if (raw.length > 20_000) return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Request too large" } }, { status: 413, headers: cors });
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, { status: 400, headers: cors });
  }
  const res = await handle(body as Parameters<typeof handle>[0], new URL(req.url).origin, () => !limited(ipOf(req)));
  return res ? Response.json(res, { headers: cors }) : new Response(null, { status: 202, headers: cors });
}
export const OPTIONS = () => new Response(null, { status: 204, headers: cors });
export const GET = () => new Response("This address is for MCP clients. See /agents for how to connect.", { status: 405, headers: { ...cors, allow: "POST" } });
