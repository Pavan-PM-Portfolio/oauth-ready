"use client";
import { useEffect, useState } from "react";
import { Icon, type IconName } from "./icon";

/** One part of the guide at a time. Links to a source open the Sources tab. */
export function Tabs({ tabs }: { tabs: { id: string; label: string; icon: IconName; body: React.ReactNode }[] }) {
  const [on, setOn] = useState(tabs[0].id);
  useEffect(() => {
    const go = () => {
      const h = decodeURIComponent(location.hash.slice(1));
      if (!h) return;
      const el = document.getElementById(h);
      const id = tabs.some((t) => t.id === h) ? h : el?.closest<HTMLElement>("[data-tab]")?.dataset.tab;
      if (!id) return;
      setOn(id);
      if (el && id !== h) setTimeout(() => { el.scrollIntoView({ block: "center" }); el.focus({ preventScroll: true }); }, 30);
    };
    go();
    addEventListener("hashchange", go);
    return () => removeEventListener("hashchange", go);
  }, [tabs]);
  const pick = (id: string) => { setOn(id); history.replaceState(null, "", `#${id}`); };
  return (
    <>
      <div className="tabs" role="tablist" aria-label="Guide sections">
        {tabs.map((t, i) => (
          <button key={t.id} type="button" role="tab" id={`tab-${t.id}`} aria-controls={`panel-${t.id}`} aria-selected={on === t.id} tabIndex={on === t.id ? 0 : -1} onClick={() => pick(t.id)}
            onKeyDown={(e) => {
              const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
              if (!d) return;
              const n = tabs[(i + d + tabs.length) % tabs.length].id;
              pick(n);
              document.getElementById(`tab-${n}`)?.focus();
            }}><Icon name={t.icon} size={22} />{t.label}</button>
        ))}
      </div>
      {tabs.map((t) => <div key={t.id} className="panelbody" role="tabpanel" id={`panel-${t.id}`} data-tab={t.id} aria-labelledby={`tab-${t.id}`} hidden={on !== t.id}>{t.body}</div>)}
    </>
  );
}

export type StepView = { title: string; owner: "you" | "agent"; time: string; phase: string; link: string | null; host: string; stuck: string | null; body: React.ReactNode };
/** One step on screen, the rest in a list. Progress stays in this browser. */
export function Stepper({ slug, steps }: { slug: string; steps: StepView[] }) {
  const [done, setDone] = useState<number[]>([]);
  const [at, setAt] = useState(0);
  const key = `steps:${slug}`;
  useEffect(() => {
    try {
      const d = (JSON.parse(localStorage.getItem(key) ?? "[]") as number[]).filter((n) => n < steps.length);
      setDone(d);
      const next = steps.findIndex((_, i) => !d.includes(i));
      setAt(next < 0 ? 0 : next);
    } catch {}
  }, [key, steps]);
  const save = (d: number[]) => { setDone(d); try { localStorage.setItem(key, JSON.stringify(d)); } catch {} };
  const s = steps[at];
  const all = done.length === steps.length;
  const finish = () => {
    const was = done.includes(at);
    const d = was ? done.filter((x) => x !== at) : [...done, at];
    save(d);
    if (!was && at < steps.length - 1) setAt(at + 1);
  };
  return (
    <div className="stepper">
      <div className="rail">
        <p className="small muted" aria-live="polite">{all ? "All steps done" : `${done.length} of ${steps.length} done`}</p>
        <div className="meter" aria-hidden="true"><i style={{ width: `${(done.length / steps.length) * 100}%` }} /></div>
        <ol>{steps.map((x, i) => (
          <li key={i}>
            {(i === 0 || steps[i - 1].phase !== x.phase) && <p className="phase">{x.phase}</p>}
            <button type="button" className={done.includes(i) ? "ok" : ""} aria-current={i === at ? "step" : undefined} onClick={() => setAt(i)}><span className="num">{done.includes(i) ? <Icon name="check_circle" size={26} /> : i + 1}</span><span>{x.title}{done.includes(i) && <span className="vh"> (done)</span>}</span></button>
          </li>))}
        </ol>
      </div>
      <section className="now" aria-label={`Step ${at + 1} of ${steps.length}`}>
        <p className="eyebrow">Step {at + 1} of {steps.length}</p>
        <h2>{s.title}</h2>
        <div className="meta"><span className={s.owner}><Icon name={s.owner === "you" ? "person" : "smart_toy"} size={20} />{s.owner === "you" ? "Person: you do this" : "Agent: hand this over"}</span><span><Icon name="schedule" size={20} />About {s.time}</span></div>
        <div className="body">{s.body}</div>
        {s.link && <a className="btn outlined" href={s.link} target="_blank" rel="noreferrer">Open {s.host}<Icon name="open_in_new" size={18} /><span className="vh"> (opens in a new tab)</span></a>}
        <details key={at} className="stuck"><summary><Icon name="help" />If you get stuck</summary><p>{s.stuck ?? "Copy the guide for your agent and ask it to explain this step, or open the source page. If the docs do not answer it, ask the provider."}</p></details>
        <div className="actions">
          <button type="button" className="btn filled" onClick={finish}>{done.includes(at) ? "Mark as not done" : at < steps.length - 1 ? "Done, next step" : "Done"}</button>
          {at > 0 && <button type="button" className="btn text" onClick={() => setAt(at - 1)}><Icon name="back" />Back</button>}
        </div>
      </section>
    </div>
  );
}

/** Opens the longer own-app question without leaving the steps. */
export function OwnApp({ line, action, children }: { line: string; action: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="notice"><Icon name="lock_open" size={24} /><p>{line}</p><button type="button" className="btn text" aria-expanded={open} aria-controls="own-panel" onClick={() => setOpen(!open)}>{open ? "Close" : action}</button></div>
      <div id="own-panel" hidden={!open}>{children}</div>
    </>
  );
}
