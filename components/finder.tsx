"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Verdict } from "@/lib/score";
import { Icon } from "./icon";
import { VerdictChip } from "./verdict";

export type Row = { slug: string; name: string; website: string; v: Verdict; first: string; verified: number; total: number };

export function Finder({ rows }: { rows: Row[] }) {
  const [q, setQ] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();
  const t = q.trim().toLowerCase();
  const match = t ? rows.filter((r) => `${r.name} ${r.website}`.toLowerCase().includes(t.replace(/^https?:\/\/(www\.)?/, ""))) : rows;
  const exact = rows.find((r) => r.name.toLowerCase() === t);
  return (
    <>
      <form className="search" role="search" onSubmit={(e) => {
        e.preventDefault();
        if (!t) return setError("Enter an app name, or the address of its developer docs.");
        router.push(exact ? `/g/${exact.slug}` : `/new?app=${encodeURIComponent(q.trim())}`);
      }}>
        <Icon name="search" size={24} />
        <label className="vh" htmlFor="q">App name or website</label>
        <input id="q" value={q} onChange={(e) => (setQ(e.target.value), setError(""))} placeholder="App name or website, like linear.app" autoComplete="off" autoCapitalize="none" spellCheck={false} aria-describedby="hint" />
        <button className="btn filled">{exact ? "Open guide" : "Get guide"}</button>
      </form>
      <p id="hint" className="hint small muted" role={error ? "alert" : undefined}>{error || "Not in the library? We read its docs and write the guide while you watch. It takes about a minute."}</p>
      <section className="sec" aria-labelledby="lib">
        <div className="sechead"><h2 id="lib">Ready-made guides</h2><p className="small muted" aria-live="polite">{match.length} of {rows.length} apps</p></div>
        {match.length ? (
          <ul className="rows">
            {match.map((r) => (
              <li key={r.slug}>
                <Link className="row" href={`/g/${r.slug}`}>
                  <b>{r.name}</b>
                  <VerdictChip v={r.v} />
                  <span><span className="muted small">Longest wait: </span>{r.v.time}<span className="small muted" style={{ display: "block" }}>Before that: {r.first}</span></span>
                  <span className="small muted">{r.verified} of {r.total} quotes checked</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="panel">
            <h3>No ready-made guide for {q.trim()}</h3>
            <p className="muted">Select Get guide and we will read its developer docs now.</p>
          </div>
        )}
      </section>
    </>
  );
}
