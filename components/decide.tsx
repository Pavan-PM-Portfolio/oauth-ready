"use client";
import { useState } from "react";
import { MANAGED_CHECKED, MANAGED_RULES, MANAGED_SOURCE, REASONS } from "@/lib/managed";
import { Icon } from "./icon";

export function Decide({ name, managed, wait }: { name: string; managed: boolean; wait: string }) {
  const [on, setOn] = useState<string[]>([]);
  const must = on.includes("scopes") || on.includes("instance");
  const [title, body] = !managed
    ? [`Register your own ${name} app`, `Composio did not list a managed ${name} app when we checked, so the steps below are your way in.`]
    : must
      ? ["Register your own app before launch", "The shared app can only ask for the permissions it was set up with, and it does not cover self-hosted or regional versions."]
      : on.length
        ? ["Launch on the managed app, and start your own now", `Users can connect today while you go through approval. ${wait} Move early, because each user reconnects once when you switch.`]
        : ["Start with Composio's managed app", `Users can connect today with nothing to register. Come back to this guide when one of these becomes true.`];
  return (
    <section className="decide" aria-labelledby="own">
      <div>
        <h2 id="own">Do you need your own {name} app?</h2>
        {managed ? (
          <fieldset>
            <legend className="muted">Tick what applies to you</legend>
            {REASONS.map((r) => (
              <label key={r.id} className="tick"><input type="checkbox" checked={on.includes(r.id)} onChange={(e) => setOn(e.target.checked ? [...on, r.id] : on.filter((x) => x !== r.id))} />{r.label}</label>
            ))}
          </fieldset>
        ) : <p className="muted" style={{ marginTop: 8 }}>An OAuth app is what users approve when they connect. Someone has to register it with {name}.</p>}
      </div>
      <div className="answer" aria-live="polite">
        <Icon name={managed && !must ? "check_circle" : "arrow_forward"} size={24} />
        <h3>{title}</h3>
        <p>{body}</p>
        <p className="small"><a href={MANAGED_SOURCE} target="_blank" rel="noreferrer">Composio&apos;s managed app list</a>, checked {new Date(MANAGED_CHECKED).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}. <a href={MANAGED_RULES} target="_blank" rel="noreferrer">When to use your own</a></p>
      </div>
    </section>
  );
}
