"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Card } from "@/lib/card";
import type { Candidate } from "@/lib/find";
import { Icon } from "./icon";
import { openHelp } from "./shell";
import { VerdictChip } from "./verdict";

type Msg =
  | { who: "you"; text: string }
  | { who: "bot"; kind: "text"; text: string; help?: boolean }
  | { who: "bot"; kind: "pick"; q: string; list: Candidate[] }
  | { who: "bot"; kind: "card"; card: Card; ready: boolean };
type Live = { name: string; stage: number; pages: string[]; quote: string; secs: number };
const STAGES: [string, string][] = [["Finding", "Finding its docs"], ["Reading", "Reading the docs"], ["Pulling", "Looking for limits and waits"], ["Testing", "Testing its OAuth addresses"], ["Writing", "Writing your guide"], ["Checking", "Checking every quote"], ["Saving", "Saving your link"]];
const STARTERS = ["Zoom", "Linear", "Google", "Gmail", "Compare Slack and Gmail"];
const isUrl = (s: string) => /^https?:\/\/\S+$/i.test(s) || /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(s);

export function Chat({ q, fresh, names }: { q: string; fresh: boolean; names: { slug: string; name: string }[] }) {
  const router = useRouter();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState<"" | "search" | "live">("");
  const [live, setLive] = useState<Live | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLInputElement>(null);
  const did = useRef("");
  const say = useCallback((m: Msg) => setMsgs((x) => [...x, m]), []);

  const write = useCallback(async (ask: string, name?: string) => {
    setBusy("live");
    setLive({ name: name ?? ask, stage: 0, pages: [], quote: "", secs: 0 });
    let answer: Msg = { who: "bot", kind: "text", text: "The connection dropped. Please try again.", help: true };
    try {
      const res = await fetch("/api/generate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ app: ask, name }) });
      if (!res.ok || !res.body) answer = { who: "bot", kind: "text", text: (await res.json().catch(() => ({}))).error ?? "I couldn't start. Try again in a minute.", help: true };
      else {
        const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
        let buf = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += value;
          const lines = buf.split("\n");
          buf = lines.pop() ?? "";
          for (const l of lines) {
            const e = JSON.parse(l) as { type: string; text?: string; title?: string; card?: Card };
            if (e.type === "stage") setLive((v) => v && { ...v, stage: Math.max(v.stage, STAGES.findIndex(([k]) => e.text!.startsWith(k))) });
            if (e.type === "page") setLive((v) => v && { ...v, pages: [...v.pages, e.title!] });
            if (e.type === "found") setLive((v) => v && { ...v, quote: e.text! });
            if (e.type === "error") answer = { who: "bot", kind: "text", text: e.text!, help: true };
            if (e.type === "done") answer = { who: "bot", kind: "card", card: e.card!, ready: false };
          }
        }
      }
    } catch {}
    say(answer);
    setLive(null);
    setBusy("");
  }, [say]);

  const choose = useCallback(async (c: Candidate) => {
    say({ who: "you", text: c.site ? `${c.name} (${c.site})` : c.name });
    if (!c.slug) return write(c.ask, c.name);
    setBusy("search");
    const card = await fetch(`/api/card?slug=${c.slug}`).then((r) => (r.ok ? (r.json() as Promise<Card>) : null)).catch(() => null);
    say(card ? { who: "bot", kind: "card", card, ready: true } : { who: "bot", kind: "text", text: "I couldn't open that guide. Please try again.", help: true });
    setBusy("");
  }, [say, write]);

  const ask = useCallback(async (raw: string) => {
    const t = raw.trim().slice(0, 200);
    if (!t) return;
    say({ who: "you", text: t });
    setText("");
    if (/^compare\b|\bvs\.?\b/i.test(t)) {
      const hit = names.filter((n) => new RegExp(`\\b${n.name.replace(/[^\w ]/g, ".")}\\b`, "i").test(t)).slice(0, 3);
      if (hit.length > 1) return router.push(`/compare?${hit.map((h) => `app=${h.slug}`).join("&")}`);
      return say({ who: "bot", kind: "text", text: "I can compare apps that already have a guide. Ask for each one first, then open Compare." });
    }
    if (isUrl(t)) return write(t);
    // "how long does Zoom take?" should still find Zoom.
    const words = t.replace(/[?!.]+$/, "").replace(/\b(how|long|hard|is|does|do|it|take|to|get|the|a|an|for|with|what|about|please|show|me|find|guide|oauth|approval|approved|app|setup|set|up|connect|i|want|need|my|users?|can)\b/gi, " ").replace(/\s+/g, " ").trim() || t;
    setBusy("search");
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(words.slice(0, 60))}`);
      const j = (await res.json()) as { candidates?: Candidate[]; error?: string };
      setBusy("");
      const list = j.candidates ?? [];
      if (list.length > 1) return say({ who: "bot", kind: "pick", q: words, list });
      if (list.length === 1) return choose(list[0]);
      say({ who: "bot", kind: "text", text: j.error ?? `I couldn't find "${words}". Paste its website and I'll read it.`, help: true });
    } catch {
      setBusy("");
      say({ who: "bot", kind: "text", text: "The connection dropped. Please try again.", help: true });
    }
  }, [say, write, choose, names, router]);

  // Keep the conversation when someone opens a guide and comes back.
  useEffect(() => {
    const k = `${q}|${fresh}`;
    if (did.current === k) return;
    did.current = k;
    let old: Msg[] = [];
    try { if (fresh) sessionStorage.removeItem("chat"); else old = JSON.parse(sessionStorage.getItem("chat") ?? "[]"); } catch {}
    setMsgs(old);
    if (q || fresh) window.history.replaceState(null, "", "/");
    if (q) void ask(q);
    else box.current?.focus({ preventScroll: true });
  }, [q, fresh, ask]);
  useEffect(() => { try { if (msgs.length) sessionStorage.setItem("chat", JSON.stringify(msgs.slice(-20))); } catch {} }, [msgs]);
  useEffect(() => { if (msgs.length) end.current?.scrollIntoView({ block: "end", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); }, [msgs, busy]);
  useEffect(() => {
    if (busy !== "live") return;
    const t = setInterval(() => setLive((v) => v && { ...v, secs: v.secs + 1 }), 1000);
    const slow = setTimeout(() => openHelp({ title: "Taking longer than usual", items: [["Nothing is broken", "Big sites have more pages to read. It stops by itself after about a minute."], ["You can keep this tab open", "Your guide appears here when it is ready."], ["Still stuck?", "Reload, then paste the address of the app's OAuth docs page. That is the fastest route."]] }), 20_000);
    return () => { clearInterval(t); clearTimeout(slow); openHelp(null); };
  }, [busy]);

  const empty = !msgs.length && !busy;
  return (
    <div className={`chat${empty ? " empty" : ""}`}>
      {empty ? (
        <div className="hello"><h1>Which app do you want to connect?</h1><p>I&apos;ll tell you the work, the wait and the next step.</p></div>
      ) : <h1 className="vh">OAuth guide chat</h1>}
      <div className="log" role="log" aria-label="Conversation">
        {msgs.map((m, i) => m.who === "you" ? <p key={i} className="you">{m.text}</p> : (
          <div key={i} className="bot"><span className="ava" aria-hidden="true"><Icon name="lock_open" size={18} /></span>
            <div className="say">
              {m.kind === "text" && <><p>{m.text}</p>{m.help && <button type="button" className="btn tonal" onClick={() => openHelp({ title: "If it didn't work", items: [["Paste the exact page", "Search the web for the app's name and OAuth docs, then paste that address here."], ["It may use API keys", "Some apps have no OAuth. Their docs will ask for an API key instead."], ["Site blocks readers?", "A few sites refuse automatic visits. Try another page of theirs."]] })}><Icon name="help" />What can I do?</button>}</>}
              {m.kind === "pick" && <><p>Which {m.q} do you mean?</p>
                <ul className="picks">{m.list.map((c) => (
                  <li key={c.name + c.site}><button type="button" disabled={!!busy} onClick={() => choose(c)}>
                    {c.icon ? <img src={c.icon} alt="" width={44} height={44} loading="lazy" referrerPolicy="no-referrer" /> : <span className="mono" aria-hidden="true">{c.name[0]}</span>}
                    <span><b>{c.name}</b>{c.site && <span className="site">{c.site}</span>}<span className="about">{c.about}</span></span>
                  </button></li>))}
                </ul><p className="small muted">Not here? Type its website.</p></>}
              {m.kind === "card" && <Answer c={m.card} ready={m.ready} />}
            </div>
          </div>
        ))}
        {busy === "search" && <div className="bot"><span className="ava" aria-hidden="true"><Icon name="lock_open" size={18} /></span><div className="say"><p className="dots">Looking it up<i /><i /><i /></p></div></div>}
        {live && (
          <div className="bot"><span className="ava spin" aria-hidden="true"><Icon name="lock_open" size={18} /></span>
            <div className="say work">
              <p><b>{STAGES[live.stage][1]}</b> <span className="muted">{live.secs}s</span></p>
              <div className="steps7" aria-hidden="true">{STAGES.map(([k], i) => <i key={k} className={i < live.stage ? "ok" : i === live.stage ? "now" : ""} />)}</div>
              <p className="small muted">{live.pages.length ? `${live.pages.length} pages read. Latest: ${live.pages.at(-1)!.slice(0, 70)}` : `Opening ${live.name}`}</p>
              {live.quote && <blockquote>&ldquo;{live.quote}&rdquo;</blockquote>}
            </div>
          </div>
        )}
        <div ref={end} className="end" />
      </div>
      <form className="composer" onSubmit={(e) => { e.preventDefault(); if (!busy) void ask(text); }}>
        <label className="vh" htmlFor="ask">App name or website</label>
        <input id="ask" ref={box} value={text} onChange={(e) => setText(e.target.value)} placeholder="App name or website" autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={200} />
        <button className="btn send" aria-label="Send" disabled={!text.trim() || !!busy}><Icon name="send" size={24} /></button>
      </form>
      {empty && <div className="starters">{STARTERS.map((s) => <button key={s} type="button" className="btn outlined" onClick={() => void ask(s)}>{s}</button>)}</div>}
    </div>
  );
}

function Answer({ c, ready }: { c: Card; ready: boolean }) {
  return (
    <div className="ans">
      <header><h2>{c.name}</h2><VerdictChip v={c.v} /></header>
      <dl>
        <div><dt>Wait</dt><dd>{c.v.time.replace(/^./, (x) => x.toUpperCase())}</dd></div>
        <div><dt>Your work</dt><dd>About {c.yours}</dd></div>
        <div><dt>Steps</dt><dd>{c.steps}</dd></div>
      </dl>
      {c.managed && <p className="tipline"><Icon name="check_circle" />Composio has a managed app, so users can connect today.</p>}
      <div className="actions"><Link className="btn filled" href={`/g/${c.slug}`}>Open the guide<Icon name="arrow_forward" /></Link><Link className="btn tonal" href={`/compare?app=${c.slug}${["slack", "gmail"].filter((x) => x !== c.slug).map((x) => `&app=${x}`).join("")}`}>Compare</Link></div>
      <p className="small muted">{ready ? "Ready-made guide. Every quote is checked weekly." : "Just written from its docs. Not reviewed by a person."}</p>
    </div>
  );
}
