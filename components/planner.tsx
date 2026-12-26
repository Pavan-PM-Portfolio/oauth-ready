"use client";
import { useEffect, useState } from "react";
import { planFor } from "@/lib/plan";
import type { Guide } from "@/lib/schema";
import { Icon } from "./icon";

const local = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const show = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function Planner({ name, slug, milestones, managed }: { name: string; slug: string; milestones: Guide["milestones"]; managed: boolean }) {
  const [today, setToday] = useState("");
  const [date, setDate] = useState("");
  useEffect(() => {
    const now = new Date();
    setToday(local(now));
    // Start from a date that can work, with two weeks to spare.
    const p = planFor({ milestones }, "2099-01-01", local(now));
    now.setDate(now.getDate() + (p.kind === "unknown" ? 60 : p.workDays + p.waitDays + 14));
    setDate(local(now));
  }, [milestones]);
  const valid = /^20\d\d-\d\d-\d\d$/.test(date) && date >= today;
  const p = valid ? planFor({ milestones }, date, today) : null;
  const items: [string, string, string][] = !p ? [] : p.kind === "unknown"
    ? [[p.askBy, "Ask them how long review takes", "They publish no time, so nobody can work out a safe date."], [date, "Your target", managed ? "Until your app is approved, users can connect through Composio's managed app." : "Do not promise this date until you have an answer."]]
    : [
        [p.startBy, "Start the work", `About ${p.workDays} working day${p.workDays > 1 ? "s" : ""}, our estimate.`],
        ...(p.waitDays ? [[p.submitBy, "Submit for approval", `Leaves the longest published wait, ${p.waitDays} days. Add more if you may be asked for changes.`] as [string, string, string]] : []),
        [date, "Anyone can connect", p.waitDays ? "If they approve you the first time." : "No approval stands in the way."],
      ];
  const ics = () => {
    const esc = (s: string) => s.replace(/([,;\\])/g, "\\$1");
    const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, "");
    const next = (d: string) => new Date(Date.parse(`${d}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10).replace(/-/g, "");
    const ev = items.map(([d, t, n], i) => ["BEGIN:VEVENT", `UID:${slug}-${i}-${stamp}@oauth-ready`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${d.replace(/-/g, "")}`, `DTEND;VALUE=DATE:${next(d)}`, `SUMMARY:${esc(`${name}: ${t}`)}`, `DESCRIPTION:${esc(n)}`, "END:VEVENT"].join("\r\n"));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//OAuth Ready//EN", ...ev, "END:VCALENDAR", ""].join("\r\n")], { type: "text/calendar" }));
    a.download = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-oauth-plan.ics`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  return (
    <section aria-label="Plan your launch">
      <div className="plan">
        <div>
          <label htmlFor="launch">When should anyone be able to connect?</label>
          <input id="launch" type="date" value={date} min={today} onChange={(e) => setDate(e.target.value)} />
          <button type="button" className="btn tonal" onClick={ics} disabled={!p || p.kind === "late"}><Icon name="calendar" />Add to calendar</button>
        </div>
        <div aria-live="polite">
          {date && !valid && <p>Choose today or a later date.</p>}
          {p?.kind === "late" ? (
            <p className="late"><Icon name="warning" size={24} /><span><strong>That date is too soon.</strong> The earliest realistic date is {show(p.earliest)}: about {p.workDays} days of work, then up to {p.waitDays} days of waiting.{managed && " To launch sooner, start on Composio's managed app."} <button type="button" className="textbtn" onClick={() => setDate(p.earliest)}>Use that date</button></span></p>
          ) : (
            <ol className="dates">{items.map(([d, t, n]) => <li key={t}><time dateTime={d}>{show(d)}</time><div><h3>{t}</h3><p className="small muted">{n}</p></div></li>)}</ol>
          )}
        </div>
      </div>
    </section>
  );
}
