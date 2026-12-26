import { headers } from "next/headers";
import type { Metadata } from "next";
import { CopyButton } from "@/components/actions";
import { TOOLS } from "@/lib/mcp";

export const metadata: Metadata = { title: "For agents", description: "Connect a coding agent to OAuth Ready over MCP." };
const PLAIN: Record<string, string> = {
  list_guides: "Shows every app with a guide, how hard it is and how long the wait is.",
  get_guide: "Returns one guide as text, with each step marked for the agent or for you.",
  investigate_app: "Reads an app's docs and writes a new guide with a share link.",
};
export default async function Agents() {
  const h = await headers();
  const host = h.get("host") ?? "localhost:3000";
  const origin = `${/^(localhost|127)/.test(host) ? "http" : "https"}://${host}`;
  const config = JSON.stringify({ mcpServers: { "oauth-ready": { type: "http", url: `${origin}/mcp` } } }, null, 2);
  const prompt = "Use the oauth-ready tools to get the guide for Slack. Do the steps marked AGENT in this project. Stop and tell me what to do for each step marked PERSON. Never ask me to paste a client secret into the chat.";
  return (
    <>
      <h1>Give the guides to your agent</h1>
      <p className="lead">An agent can write the consent flow, choose scopes and prepare the review pack. It cannot log in as you or accept legal terms. The guides mark which is which.</p>
      <div className="two sec">
        <section aria-labelledby="c1"><h2 id="c1">1. Connect it</h2><p className="muted">Add this to your agent&apos;s MCP settings. There is no key.</p><pre tabIndex={0}>{config}</pre><CopyButton text={config} label="Copy settings" done="Settings copied" icon="content_copy" /></section>
        <section aria-labelledby="c2"><h2 id="c2">2. Ask it</h2><p className="muted">A prompt that keeps you in control of the steps that need a person.</p><blockquote className="ask">{prompt}</blockquote><CopyButton text={prompt} label="Copy prompt" done="Prompt copied" icon="content_copy" /></section>
      </div>
      <section className="sec" aria-labelledby="c3">
        <div className="sechead"><h2 id="c3">What it can do</h2></div>
        <div className="plain">{TOOLS.map((t) => <div key={t.name}><h3><code>{t.name}</code></h3><p>{PLAIN[t.name]}</p></div>)}</div>
        <p className="muted" style={{ marginTop: 24 }}>No MCP? Every guide is also plain text at <code>/g/gmail/guide.md</code> and data at <code>/g/gmail/guide.json</code>.</p>
      </section>
    </>
  );
}
