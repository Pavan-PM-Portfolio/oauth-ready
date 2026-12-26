import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";
import type { EndpointTest } from "./schema.ts";

const blocked = new BlockList();
for (const [net, bits] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 3]] as const) blocked.addSubnet(net, bits, "ipv4");
/** Only global unicast is let through, minus the ranges that wrap an IPv4 address. */
const global6 = new BlockList();
global6.addSubnet("2000::", 3, "ipv6");
const wrapped6 = new BlockList();
for (const [net, bits] of [["2002::", 16], ["2001::", 32], ["2001:db8::", 32]] as const) wrapped6.addSubnet(net, bits, "ipv6");

export function isPrivateIp(ip: string): boolean {
  if (isIP(ip) === 4) return blocked.check(ip, "ipv4");
  if (isIP(ip) === 6) return !global6.check(ip, "ipv6") || wrapped6.check(ip, "ipv6");
  return true;
}

export async function readCapped(res: Response, max: number): Promise<string> {
  if (!res.body) return "";
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const c of res.body as unknown as AsyncIterable<Uint8Array>) {
    chunks.push(c);
    size += c.length;
    if (size >= max) break;
  }
  return Buffer.concat(chunks).subarray(0, max).toString("utf8");
}

/** The URL comes from a model that read untrusted pages, so refuse anything not plainly public. */
export async function assertPublic(raw: string): Promise<URL> {
  const u = new URL(raw);
  if (u.protocol !== "https:" || u.username || u.password || (u.port && u.port !== "443")) throw new Error("not a plain https URL");
  if (isIP(u.hostname.replace(/[[\]]/g, "")) || !u.hostname.includes(".")) throw new Error("not a public hostname");
  const addrs = await lookup(u.hostname, { all: true });
  if (!addrs.length || addrs.some((a) => isPrivateIp(a.address))) throw new Error("does not resolve to a public address");
  return u;
}

/** Real requests with no credentials: do the documented endpoints exist and behave like OAuth? */
export async function probe(authorizeUrl: string | null, tokenUrl: string | null, f: typeof fetch = fetch, check = assertPublic): Promise<EndpointTest[]> {
  const run = async (label: string, url: string, init: RequestInit): Promise<EndpointTest> => {
    const testedAt = new Date().toISOString();
    try {
      const u = await check(url);
      u.search = "";
      const res = await f(u, { ...init, redirect: "manual", signal: AbortSignal.timeout(8000) });
      const body = await readCapped(res, 4000);
      const err = body.match(/"error"\s*:\s*"([a-z_]{3,40})"/)?.[1];
      const missing = res.status === 404 || res.status >= 500;
      const result = missing
        ? `Answered HTTP ${res.status}. The documented address may be wrong or need more parameters.`
        : `Answered HTTP ${res.status}${err ? ` with OAuth error "${err}"` : ""}, so the address is live.`;
      return { label, url: u.toString(), result, ok: !missing, testedAt };
    } catch (e) {
      return { label, url, result: `Could not be tested: ${e instanceof Error ? e.message : "request failed"}.`, ok: false, testedAt };
    }
  };
  const jobs: Promise<EndpointTest>[] = [];
  if (authorizeUrl) jobs.push(run("Consent screen address", authorizeUrl, { method: "GET" }));
  if (tokenUrl)
    jobs.push(
      run("Token address", tokenUrl, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
        body: "grant_type=authorization_code&code=test",
      }),
    );
  return Promise.all(jobs);
}
