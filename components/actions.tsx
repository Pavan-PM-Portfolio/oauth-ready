"use client";
import { useEffect, useState } from "react";
import { Icon, type IconName } from "./icon";

export function CopyButton({ text, from, label, done, icon, kind = "tonal" }: { text?: string; from?: string; label: string; done: string; icon: IconName; kind?: string }) {
  const [msg, setMsg] = useState("");
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(""), 5000);
    return () => clearTimeout(t);
  }, [msg]);
  return (
    <>
      <button type="button" className={`btn ${kind}`} onClick={async () => {
        try {
          const value = from ? await fetch(from).then((r) => (r.ok ? r.text() : Promise.reject())) : text ?? location.href.split("#")[0];
          await navigator.clipboard.writeText(value);
          setMsg(done);
        } catch {
          setMsg("Couldn't copy. Your browser may be blocking the clipboard.");
        }
      }}><Icon name={icon} />{label}</button>
      <span role="status" className="live-msg">{msg && <span className="snack">{msg}</span>}</span>
    </>
  );
}

/** Progress stays in this browser. */
export function StepCheck({ slug, i, title, children }: { slug: string; i: number; title: string; children: React.ReactNode }) {
  const key = `done:${slug}:${i}`;
  const [done, setDone] = useState(false);
  useEffect(() => { try { setDone(localStorage.getItem(key) === "1"); } catch {} }, [key]);
  return (
    <li className={`step${done ? " done" : ""}`} id={`step-${i + 1}`}>
      <label><span className="vh">Done: {title}</span><input type="checkbox" checked={done} onChange={(e) => {
        setDone(e.target.checked);
        try { e.target.checked ? localStorage.setItem(key, "1") : localStorage.removeItem(key); } catch {}
      }} /></label>
      <div><h3>{title}</h3>{children}</div>
    </li>
  );
}
