import Link from "next/link";
import type { Metadata } from "next";
import { WaitChart } from "@/components/chart";
import { VerdictChip } from "@/components/verdict";
import { isManaged } from "@/lib/managed";
import type { Guide } from "@/lib/schema";
import { verdict } from "@/lib/score";
import { library, recent, type Recent } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Library", description: "How long approval takes, app by app." };
const row = (g: Guide | Recent) => ({ slug: g.slug, name: g.name, website: g.website, v: verdict(g), first: g.milestones[1].who, wait: g.milestones[2].waitDays, managed: isManaged(g.name) });
export default async function Library() {
  const [lib, late] = await Promise.all([library(), recent(24)]);
  const rows = lib.map(row).sort((a, b) => a.v.level - b.v.level || (a.wait?.[1] ?? 999) - (b.wait?.[1] ?? 999));
  return (
    <>
      <h1>How long is the wait for approval?</h1>
      <p className="lead">Five ready-made guides, from no wait at all to no published answer.</p>
      <WaitChart rows={rows} />
      {late.length > 0 && (
        <section className="sec" aria-labelledby="rec">
          <div className="sechead"><h2 id="rec">Written by the agent</h2><p className="small muted">Not reviewed by a person</p></div>
          <ul className="cards">{late.map(row).map((r) => <li key={r.slug}><Link className="card" href={`/g/${r.slug}`}><b>{r.name}</b><VerdictChip v={r.v} /></Link></li>)}</ul>
        </section>
      )}
      <div className="actions"><Link className="btn filled" href="/?fresh=1">Ask for another app</Link></div>
    </>
  );
}
