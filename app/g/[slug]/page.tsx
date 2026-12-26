import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CopyButton, StepCheck } from "@/components/actions";
import { Icon } from "@/components/icon";
import { VerdictChip } from "@/components/verdict";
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

const PHASE = { build: "Get your own account connected", pilot: "Let your first customers in", launch: "Open it to everyone" } as const;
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
  const sum = (x: Guide["steps"]) => x.reduce((a, s) => a + s.minutes, 0);
  const rest = g.steps.filter((s) => s.owner === "you");
  return (
    <article>
      <Link className="back" href="/">All guides</Link>
      <header className="ghead">
        <h1>{g.name}: OAuth setup and approval</h1>
        <VerdictChip v={v} />
        <p className="lead">{g.summary}</p>
        <div className="actions">
          <CopyButton kind="filled" from={`/g/${g.slug}/guide.md`} label="Copy for your agent" done="Guide copied as text for your agent" icon="smart_toy" />
          <CopyButton label="Copy link" done="Link copied" icon="link" />
          <a className="btn outlined" href={`/g/${g.slug}/guide.md`}><Icon name="download" />Open as Markdown</a>
        </div>
      </header>
      {g.writer !== "person" && (
        <p className="small muted" style={{ marginTop: 20 }}>
          Written automatically on {date(g.createdAt)} from {g.pagesRead.length} pages of {host(g.website)}. {g.writer === "rules" ? "Fixed rules chose these quotes, and no AI model wrote them. " : ""}Read the sources before you rely on it.
        </p>
      )}

      <div className="next">
        <p><span className="small">Start here</span><strong>{g.steps[0].title}</strong>About {mins([g.steps[0].minutes, g.steps[0].minutes])}. {g.steps[0].owner === "you" ? "You need to do this one yourself." : "Your agent can do this one."}</p>
        <a className="btn" href="#step-1">Go to step 1<Icon name="arrow_forward" /></a>
      </div>

      <section className="sec" aria-labelledby="when">
        <div className="sechead"><h2 id="when">Who can connect, and when</h2></div>
        <ol className="track">
          {g.milestones.map((m) => (
            <li className="stop" key={m.id}>
              <p className="when">{m.id === "build" ? "First" : m.id === "pilot" ? "Then" : "Finally"}</p>
              <h3>{m.title}</h3>
              <p>{m.who} <Cites g={g} ids={m.claimIds} /></p>
              <p className="small muted">{m.unlock}</p>
              <dl>
                <div><dt>Hands-on work, our estimate</dt><dd>{mins(m.handsOnMinutes)}</dd></div>
                <div><dt>Waiting on {g.name}</dt><dd className={m.waitDays?.[1] === 0 ? "" : "waits"}>{m.waitDays ? days(m.waitDays).replace(/^n/, "N").replace(/^u/, "U") : "Not published"}</dd><dd className="small muted" style={{ fontWeight: 400 }}>{m.waitNote}</dd></div>
              </dl>
            </li>
          ))}
        </ol>
      </section>

      <div className="cols sec">
        <div>
          <section aria-labelledby="steps">
            <h2 id="steps">Steps</h2>
            {(["build", "pilot", "launch"] as const).map((p) => {
              const s = g.steps.map((x, i) => ({ x, i })).filter(({ x }) => x.milestone === p);
              return s.length ? (
                <div key={p}>
                  <p className="phase">{PHASE[p]}</p>
                  <ol>
                    {s.map(({ x, i }) => (
                      <StepCheck key={i} slug={g.slug} i={i} title={`${i + 1}. ${x.title}`}>
                        <p>{x.detail} <Cites g={g} ids={x.claimIds} /></p>
                        <div className="meta">
                          <span className={x.owner}><Icon name={x.owner === "you" ? "person" : "smart_toy"} size={18} />{x.owner === "you" ? "You" : "Your agent"}</span>
                          <span><Icon name="schedule" size={18} />{mins([x.minutes, x.minutes])}</span>
                          {x.link && <a href={x.link} target="_blank" rel="noreferrer">{host(x.link)}<Icon name="open_in_new" size={16} /><span className="vh"> (opens in a new tab)</span></a>}
                        </div>
                        {x.ifBlocked && <p className="blocked small"><strong>If you get stuck: </strong>{x.ifBlocked}</p>}
                      </StepCheck>
                    ))}
                  </ol>
                </div>
              ) : null;
            })}
          </section>
          {g.gotchas.length > 0 && (
            <section className="sec" aria-labelledby="got">
              <div className="sechead"><h2 id="got">What catches people out</h2></div>
              <div className="plain">{g.gotchas.map((x) => <div key={x.title}><h3>{x.title}</h3><p>{x.detail} <Cites g={g} ids={x.claimIds} /></p></div>)}</div>
            </section>
          )}
          <section className="sec" aria-labelledby="sco"><div className="sechead"><h2 id="sco">How scopes change the path</h2></div><p style={{ maxWidth: "66ch" }}>{g.scopeAdvice} <Cites g={g} ids={g.scopeClaimIds} /></p></section>
          {g.unknowns.length > 0 && (
            <section className="sec panel" aria-labelledby="unk">
              <h2 id="unk">Not confirmed</h2>
              <p className="muted" style={{ margin: "4px 0 16px" }}>The pages we read do not answer these. Ask {g.name} before you promise a date.</p>
              <ul className="bul">{g.unknowns.map((u) => <li key={u}>{u}</li>)}</ul>
              <div className="actions"><CopyButton text={providerEmail(g)} label="Copy as an email to them" done="Email copied. Add your scopes before you send it." icon="content_copy" /></div>
            </section>
          )}
        </div>
        <aside className="side" aria-label="At a glance">
          <dl>
            <div><dt>Your agent can do</dt><dd>{agent.length} of {g.steps.length} steps, about {mins([sum(agent), sum(agent)])}</dd></div>
            <div><dt>You need to do</dt><dd>{rest.length} steps, about {mins([sum(rest), sum(rest)])}</dd></div>
            <div><dt>Quotes found on their source page</dt><dd>{e.verified} of {e.total}</dd></div>
            <div><dt>Checked</dt><dd>{date(g.claims[0]?.checkedAt ?? g.createdAt)}</dd></div>
          </dl>
          {g.requirements.length > 0 && <div><h3 style={{ marginBottom: 10 }}>Have these ready</h3><ul className="bul small">{g.requirements.map((r) => <li key={r.text}>{r.text} <Cites g={g} ids={r.claimIds} /></li>)}</ul></div>}
        </aside>
      </div>

      <section className="sec" aria-labelledby="tst">
        <div className="sechead"><h2 id="tst">What we tested</h2></div>
        {g.tests.length ? (
          <div className="plain">{g.tests.map((t) => <div key={t.label}><h3>{t.label}</h3><p><code>{t.url}</code></p><p className={`state${t.ok ? "" : " bad"}`}><Icon name={t.ok ? "check_circle" : "warning"} size={18} />{t.result}</p></div>)}</div>
        ) : (
          <p className="muted" style={{ maxWidth: "66ch" }}>We have not run a setup attempt or an address test for this app. Everything here comes from the documents below.</p>
        )}
      </section>

      <section className="sec" aria-labelledby="sou">
        <div className="sechead"><h2 id="sou">Sources</h2><p className="small muted">Each quote was searched for on its page by code</p></div>
        <ol>
          {g.claims.map((c, i) => (
            <li className="src" key={c.id} id={`source-${i + 1}`}>
              <span className="muted">{i + 1}</span>
              <div>
                {c.text !== c.quote && <h3>{c.text}</h3>}
                <blockquote>&ldquo;{c.quote}&rdquo;</blockquote>
                <p className={`state${c.status === "verified" ? "" : " bad"}`}><Icon name={c.status === "verified" ? "verified" : "error"} size={18} />{c.status === "verified" ? "Quote found on the page" : "Quote not found, so do not rely on this"}</p>
                <p className="small"><a href={c.url} target="_blank" rel="noreferrer">{host(c.url)}{new URL(c.url).pathname.length > 60 ? new URL(c.url).pathname.slice(0, 57) + "..." : new URL(c.url).pathname}<Icon name="open_in_new" size={16} /><span className="vh"> (opens in a new tab)</span></a></p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </article>
  );
}
