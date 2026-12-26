import type { Verdict } from "@/lib/score";
export function VerdictChip({ v }: { v: Verdict }) {
  return (
    <span className={`chip l${v.level}`}>
      <span className="level" aria-hidden="true">{[1, 2, 3, 4].map((n) => <i key={n} className={n <= v.level ? "on" : ""} />)}</span>
      {v.label}
    </span>
  );
}
