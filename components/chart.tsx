import Link from "next/link";
import type { Verdict } from "@/lib/score";
import { Icon } from "./icon";
import { VerdictChip } from "./verdict";

export type Row = { slug: string; name: string; website: string; v: Verdict; first: string; wait: [number, number] | null; managed: boolean; verified?: number; total?: number };
/** Days sit on a log scale, so a day and three months both stay readable. */
const TICKS: [string, number][] = [["Same day", 0], ["1 week", 7], ["1 month", 30], ["3 months", 90]];
const at = (d: number) => (Math.log(1 + Math.min(d, 90)) / Math.log(91)) * 100;

export function WaitChart({ rows }: { rows: Row[] }) {
  return (
    <div className="chart">
      <div className="chead small muted" aria-hidden="true"><span /><span className="ticks">{TICKS.map(([t, d]) => <i key={t} style={{ left: `${at(d)}%` }}>{t}</i>)}</span></div>
      <ul className="rows">
        {rows.map((r) => {
          const none = r.wait?.[1] === 0;
          return (
            <li key={r.slug}>
              <Link className="row" href={`/g/${r.slug}`}>
                <span className="who"><b>{r.name}</b><VerdictChip v={r.v} /></span>
                <span className="lane">
                  <span className="grid" aria-hidden="true">{TICKS.map(([t, d]) => <i key={t} style={{ left: `${at(d)}%` }} />)}</span>
                  <span className={`bar2 l${r.v.level}${r.wait ? "" : " open"}`} aria-hidden="true" style={{ width: none ? 14 : `${r.wait ? at(r.wait[1]) : 100}%` }} />
                  <span className="cap"><strong>{r.wait ? (none ? "No approval needed" : `${r.v.time.replace(/^./, (c) => c.toUpperCase())} for approval`) : r.v.time === "ask the provider" ? "Approval path unclear, so ask first" : "They publish no waiting time"}</strong><span className="muted">Before that: {r.first}</span></span>
                </span>
                <Icon name="arrow_forward" />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
