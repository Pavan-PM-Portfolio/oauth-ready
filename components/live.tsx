"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "./icon";

type Ev = { type: string; text?: string; url?: string; title?: string; slug?: string };

export function Live({ app }: { app: string }) {
  const router = useRouter();
  const started = useRef(false);
  const [stage, setStage] = useState("Starting");
  const [pages, setPages] = useState<Ev[]>([]);
  const [found, setFound] = useState<Ev[]>([]);
  const [error, setError] = useState("");

  const run = useCallback(async () => {
    setError(""); setPages([]); setFound([]); setStage("Starting");
    try {
      const res = await fetch("/api/generate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ app }) });
      if (!res.ok || !res.body) return setError((await res.json().catch(() => ({}))).error ?? "We couldn't start. Try again in a minute.");
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buf = "", ended = false;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += value;
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const l of lines) {
          const e = JSON.parse(l) as Ev;
          if (e.type === "stage") setStage(e.text!);
          if (e.type === "page") setPages((p) => [...p, e]);
          if (e.type === "found") setFound((p) => [...p, e]);
          if (e.type === "error") { ended = true; setError(e.text!); }
          if (e.type === "done") { ended = true; router.replace(`/g/${e.slug}`); }
        }
      }
      if (!ended) setError("The connection dropped before the guide was finished. Try again.");
    } catch {
      setError("The connection dropped before the guide was finished. Try again.");
    }
  }, [app, router]);

  useEffect(() => {
    if (!app || started.current) return;
    started.current = true;
    void run();
  }, [app, run]);

  if (!app) return (<><h1>Which app?</h1><p className="lead">Start from the search box so we know what to look up.</p><div className="actions"><Link className="btn filled" href="/">Find an app</Link></div></>);
  return (
    <>
      <h1>{error ? `We couldn't write a guide for ${app}` : `Reading ${app}'s docs`}</h1>
      {error ? (
        <div role="alert"><p className="lead">{error}</p><div className="actions"><button className="btn filled" onClick={run}>Try again</button><Link className="btn tonal" href="/">Search for another app</Link></div></div>
      ) : (
        <><p className="lead" role="status">{stage}</p><div className="prog" aria-hidden="true"><i /></div></>
      )}
      {!error && <div className="live">
        <section aria-labelledby="pr"><h2 id="pr">Pages read</h2><ul className="log">{pages.map((p) => <li key={p.url}>{p.title}<br /><span className="muted">{p.url!.replace("https://", "").slice(0, 90)}</span></li>)}</ul>{!pages.length && <p className="muted">None yet</p>}</section>
        <section aria-labelledby="fo"><h2 id="fo">What they say</h2><ul className="log">{found.map((f, i) => <li key={i}>{f.text}</li>)}</ul>{!found.length && <p className="muted"><Icon name="travel_explore" /> Looking for limits, reviews and waiting times</p>}</section>
      </div>}
    </>
  );
}
