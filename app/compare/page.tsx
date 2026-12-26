import Link from "next/link";
import type { Metadata } from "next";
import { Icon } from "@/components/icon";
import { VerdictChip } from "@/components/verdict";
import { isManaged } from "@/lib/managed";
import type { Guide } from "@/lib/schema";
import { evidence, mins, verdict } from "@/lib/score";
import { getGuide, library, recent } from "@/lib/store";

export const metadata: Metadata = { title: "Compare apps", description: "Compare the OAuth setup work, limits and approval wait for up to three apps." };
const sum = (g: Guide, o: "you" | "agent") => g.steps.filter((s) => s.owner === o).reduce((a, s) => a + s.minutes, 0);

export default async function Compare({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = (await searchParams).app;
  const asked = (Array.isArray(raw) ? raw : raw ? [raw] : ["notion", "slack", "gmail"]).filter(Boolean).slice(0, 3);
  const [lib, late] = await Promise.all([library(), recent(40)]);
  const guides = (await Promise.all([...new Set(asked)].map((s) => getGuide(s)))).filter((g): g is Guide => !!g);
  const options = [...lib.map((g) => ({ slug: g.slug, name: g.name })), ...late.map((g) => ({ slug: g.slug, name: g.name }))];
  for (const g of guides) if (!options.some((o) => o.slug === g.slug)) options.push({ slug: g.slug, name: g.name });
  options.sort((a, b) => a.name.localeCompare(b.name));
  const rows: [string, (g: Guide) => React.ReactNode][] = [
    ["Difficulty", (g) => <VerdictChip v={verdict(g)} />],
    ["Longest wait", (g) => <strong>{verdict(g).time.replace(/^./, (c) => c.toUpperCase())}</strong>],
    ["Who can connect before that", (g) => g.milestones[1].who],
    ["Composio managed app", (g) => (isManaged(g.name) ? "Yes, users can connect today" : "Not listed")],
    ["Work for you, our estimate", (g) => mins([sum(g, "you"), sum(g, "you")])],
    ["Work for your agent, our estimate", (g) => mins([sum(g, "agent"), sum(g, "agent")])],
    ["Questions nobody has answered", (g) => g.unknowns.length],
    ["Quotes found on their page", (g) => `${evidence(g).verified} of ${evidence(g).total}`],
    ["Written by", (g) => (g.writer === "person" ? "Ready-made" : "The agent, not reviewed")],
  ];
  return (
    <>
      <h1>Compare apps</h1>
      <p className="lead">See which integration can ship first, and which one needs to start its approval now.</p>
      <form className="pick" action="/compare">
        {[0, 1, 2].map((i) => (
          <div key={i}><label htmlFor={`a${i}`}>App {i + 1}</label><select id={`a${i}`} name="app" defaultValue={guides[i]?.slug ?? ""}><option value="">None</option>{options.map((o) => <option key={o.slug} value={o.slug}>{o.name}</option>)}</select></div>
        ))}
        <button className="btn filled"><Icon name="compare" />Compare</button>
      </form>
      {guides.length ? (
        <div className="scroll" tabIndex={0} role="region" aria-label="Comparison table">
          <table>
            <thead><tr><td />{guides.map((g) => <th key={g.slug} scope="col"><Link href={`/g/${g.slug}`}>{g.name}</Link></th>)}</tr></thead>
            <tbody>{rows.map(([label, f]) => <tr key={label}><th scope="row">{label}</th>{guides.map((g) => <td key={g.slug}>{f(g)}</td>)}</tr>)}</tbody>
          </table>
        </div>
      ) : <p className="panel" style={{ marginTop: 32 }}>Choose at least one app to compare.</p>}
    </>
  );
}
