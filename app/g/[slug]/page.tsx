import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CopyButton } from "@/components/actions";
import { OwnApp, Stepper, Tabs } from "@/components/guide";
import { Icon } from "@/components/icon";
import { VerdictChip } from "@/components/verdict";
import { Decide } from "@/components/decide";
import { Planner } from "@/components/planner";
import { isManaged } from "@/lib/managed";
import { providerEmail } from "@/lib/markdown";
import type { Guide } from "@/lib/schema";
import { days, evidence, mins, verdict } from "@/lib/score";
import { getGuide } from "@/lib/store";

type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const g = await getGuide((await params).slug);
  if (!g) return { title: "Guide not found" };
  return { title: `${g.name} OAuth setup and approval`, description: g.summary, robots: g.origin === "live" ? { index: false } : undefined };
}

const PHASE = { build: "Connect yourself", pilot: "First customers", launch: "Open to everyone" } as const;
const date = (s: string) => new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(s));
const host = (u: string) => new URL(u).host.replace(/^www\./, "");

function Cites({ g, ids }: { g: Guide; ids: string[] }) {
  return ids.map((id) => {
    const n = g.claims.findIndex((c) => c.id === id);
    if (n < 0) return null;
    const ok = g.claims[n].status === "verified";
    return <a key={id} className={`cite${ok ? "" : " bad"}`} href={`#source-${n + 1}`} aria-label={`Source ${n + 1}${ok ? "" : ", quote not found"}`}>{n + 1}</a>;
  });
}

export default async function GuidePage({ params }: P) {
  const g = await getGuide((await params).slug);
  if (!g) notFound();
  const v = verdict(g);
  const e = evidence(g);
  const agent = g.steps.filter((s) => s.owner === "agent");
  const you = g.steps.filter((s) => s.owner === "you");
  const sum = (x: Guide["steps"]) => x.reduce((a, s) => a + s.minutes, 0);
  const managed = isManaged(g.name);
  const wait = g.milestones[2].waitDays;
  const issue = `https://github.com/Pavan-PM-Portfolio/oauth-ready/issues/new?title=${encodeURIComponent(`${g.name} guide: `)}&body=${encodeURIComponent(`Guide: /g/${g.slug}\nWhat is wrong:\nA page that shows it:\n`)}`;

  const steps = (
    <>
      <OwnApp
        line={managed ? `Need users connected today? Composio has a managed ${g.name} app you can use while you do this.` : `Composio did not list a managed ${g.name} app, so you need your own.`}
        action={managed ? "Which do I need?" : "Why?"}
      >
        <Decide name={g.name} managed={managed} wait={!wait ? `${g.name} publishes no waiting time that we found.` : wait[1] ? `Approval can take ${days(wait)}.` : "Your own app has no approval wait."} />
      </OwnApp>
      <Stepper slug={g.slug} steps={g.steps.map((x) => ({ title: x.title, owner: x.owner, time: mins([x.minutes, x.minutes]), phase: PHASE[x.milestone], link: x.link, host: x.link ? host(x.link) : "", stuck: x.ifBlocked, body: <p>{x.detail} <Cites g={g} ids={x.claimIds} /></p> }))} />
      {g.requirements.length > 0 && <section className="sec" aria-labelledby="req"><h2 id="req">Have these ready</h2><ul className="bul">{g.requirements.map((r) => <li key={r.text}>{r.text} <Cites g={g} ids={r.claimIds} /></li>)}</ul></section>}
    </>
  );
  const access = (
    <>
      <ol className="track">
        {g.milestones.map((m) => (
          <li className="stop" key={m.id}>
            <p className="when">{m.id === "build" ? "First" : m.id === "pilot" ? "Then" : "Finally"}</p>
            <h2>{m.title}</h2>
            <p>{m.who} <Cites g={g} ids={m.claimIds} /></p>
            <p className="small muted">{m.unlock}</p>
            <dl>
              <div><dt>Work, our estimate</dt><dd>{mins(m.handsOnMinutes)}</dd></div>
              <div><dt>Wait</dt><dd className={m.waitDays?.[1] === 0 ? "" : "waits"}>{m.waitDays ? days(m.waitDays).replace(/^./, (c) => c.toUpperCase()) : "Not published"}</dd></div>
            </dl>
            <p className="small muted">{m.waitNote}</p>
          </li>
        ))}
      </ol>
      <div className="two sec">
        <section aria-labelledby="got"><h2 id="got">Watch out for</h2>
          {g.gotchas.length ? <div className="plain">{g.gotchas.map((x) => <div key={x.title}><h3>{x.title}</h3><p>{x.detail} <Cites g={g} ids={x.claimIds} /></p></div>)}</div> : <p className="muted">Nothing unusual in the pages we read.</p>}
          <div><h3>Scopes change the path</h3><p>{g.scopeAdvice} <Cites g={g} ids={g.scopeClaimIds} /></p></div>
        </section>
        {g.unknowns.length > 0 && (
          <section className="panel" aria-labelledby="unk"><h2 id="unk">Ask {g.name} first</h2><p className="muted">The pages we read do not answer these.</p><ul className="bul">{g.unknowns.map((u) => <li key={u}>{u}</li>)}</ul><CopyButton text={providerEmail(g)} label="Copy as an email" done="Email copied. Add your scopes before you send it." icon="content_copy" /></section>
        )}
      </div>
    </>
  );
  const proof = (
    <>
      <p className="lead" style={{ marginTop: 0 }}>Code searched for each quote on its page and found {e.verified} of {e.total}. {g.origin === "live" ? "Nobody has reviewed how they were interpreted." : "We have not completed a setup or an approval ourselves."}</p>
      <section className="sec" aria-labelledby="tst"><h2 id="tst">What we tested</h2>
        {g.tests.length ? <div className="plain" style={{ marginTop: 16 }}>{g.tests.map((t) => <div key={t.label}><h3>{t.label}</h3><p><code>{t.url}</code></p><p className={`state${t.ok ? "" : " bad"}`}><Icon name={t.ok ? "check_circle" : "warning"} size={18} />{t.result}</p></div>)}</div> : <p className="muted">No address was found to test.</p>}
      </section>
      <section className="sec" aria-labelledby="sou"><h2 id="sou">Quotes</h2>
        <ol>
          {g.claims.map((c, i) => (
            <li className="src" key={c.id} id={`source-${i + 1}`} tabIndex={-1}>
              <span className="muted">{i + 1}</span>
              <div>
                {c.text !== c.quote && <h3>{c.text}</h3>}
                <blockquote>&ldquo;{c.quote}&rdquo;</blockquote>
                <p className={`state${c.status === "verified" ? "" : " bad"}`}><Icon name={c.status === "verified" ? "verified" : "error"} size={18} />{c.status === "verified" ? `Found on the page, ${date(c.checkedAt)}` : "Not found, so do not rely on this"}</p>
                <p className="small"><a href={c.url} target="_blank" rel="noreferrer">{host(c.url)}{new URL(c.url).pathname.length > 60 ? new URL(c.url).pathname.slice(0, 57) + "..." : new URL(c.url).pathname}<Icon name="open_in_new" size={16} /><span className="vh"> (opens in a new tab)</span></a></p>
              </div>
            </li>
          ))}
        </ol>
      </section>
      <div className="actions">
        <a className="btn outlined" href={issue} target="_blank" rel="noreferrer">Report a mistake<Icon name="open_in_new" size={18} /><span className="vh"> (opens in a new tab)</span></a>
        {g.origin === "live" && <Link className="btn outlined" href={`/?q=${encodeURIComponent(host(g.website))}`}><Icon name="refresh" />Read the docs again</Link>}
      </div>
    </>
  );
  return (
    <article>
      <header className="ghead">
        <div className="gtitle"><h1>{g.name}</h1><VerdictChip v={v} /></div>
        <p className="lead">{g.summary}</p>
        <dl className="facts">
          <div><dt>Wait for approval</dt><dd>{v.time.replace(/^./, (c) => c.toUpperCase())}</dd></div>
          <div><dt>Your work</dt><dd>{mins([sum(you), sum(you)])}</dd></div>
          <div><dt>Your agent&apos;s work</dt><dd>{mins([sum(agent), sum(agent)])}</dd></div>
        </dl>
        <div className="actions">
          <CopyButton kind="tonal" from={`/g/${g.slug}/guide.md`} label="Copy for your agent" done="Guide copied as text for your agent" icon="smart_toy" />
          <CopyButton kind="text" label="Share link" done="Link copied" icon="link" />
          <a className="btn text" href={`/g/${g.slug}/guide.md`}><Icon name="download" />Plain text</a>
        </div>
        {g.writer !== "person" && <p className="small muted" style={{ marginTop: 12 }}>Written by the agent on {date(g.createdAt)} from {g.pagesRead.length} pages. Times are our estimates.</p>}
      </header>
      <Tabs tabs={[
        { id: "steps", label: "Steps", icon: "check_circle", body: steps },
        { id: "access", label: "Who can connect", icon: "person", body: access },
        { id: "plan", label: "Launch date", icon: "calendar", body: <Planner name={g.name} slug={g.slug} milestones={g.milestones} managed={managed} /> },
        { id: "sources", label: "Sources", icon: "verified", body: proof },
      ]} />
    </article>
  );
}
