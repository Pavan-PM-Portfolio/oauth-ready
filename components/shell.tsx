"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon, type IconName } from "./icon";
import { ThemeButton } from "./theme";

const NAV: [string, string, IconName][] = [["/", "Ask", "chat"], ["/library", "Library", "library"], ["/compare", "Compare", "compare"], ["/agents", "For agents", "smart_toy"], ["/how", "How it works", "help"]];
export const REPO = "https://github.com/Pavan-PM-Portfolio/oauth-ready";

type Tips = { title: string; items: [string, string][] };
const TIPS: [RegExp, Tips][] = [
  [/^\/g\//, { title: "Using this guide", items: [["Start with step 1", "Tick a step when it is done. Your progress stays in this browser."], ["Check who does it", "Person means you must do it. Agent means you can hand it over."], ["Hit a blocker?", "Open If you get stuck on that step, or copy the questions for the provider under Who can connect."]] }],
  [/^\/library/, { title: "Reading the chart", items: [["Bar length", "The longest wait the provider publishes before anyone can connect."], ["Striped bar", "No waiting time is published, so ask them first."], ["Missing an app?", "Go to Ask and type its name."]] }],
  [/^\/compare/, { title: "Comparing apps", items: [["Pick up to three", "Then select Compare. The link can be shared."], ["Want another app here?", "Ask for it first. It appears in the list once its guide is written."]] }],
  [/^\/agents/, { title: "Connecting your agent", items: [["Copy the settings", "Paste them into your agent's MCP settings and restart it."], ["Not connecting?", "Check that it supports MCP over HTTP. If not, use a guide's text link."]] }],
  [/^\/how/, { title: "How it works", items: [["Short version", "The provider approves an OAuth app, not your product. You can use a shared one or register your own."]] }],
  [/^\/$/, { title: "How to ask", items: [["Type an app", "A name like Zoom, or a website like linear.app."], ["Pick the right one", "Different products can share a name. Choose yours from the list."], ["Taking long?", "Most guides take under 30 seconds. A big site can take a minute."], ["No result?", "Paste the address of its OAuth docs page."]] }],
];
/** Any screen can open the help pop-up with advice for that moment. */
export const openHelp = (tips: Tips | null) => window.dispatchEvent(new CustomEvent("help", { detail: tips }));

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [tips, setTips] = useState<Tips | null>(null);
  useEffect(() => {
    const on = (e: Event) => setTips((e as CustomEvent<Tips | null>).detail);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setTips(null);
    window.addEventListener("help", on);
    window.addEventListener("keydown", esc);
    return () => { window.removeEventListener("help", on); window.removeEventListener("keydown", esc); };
  }, []);
  useEffect(() => setTips(null), [path]);
  const links = NAV.map(([href, label, icon]) => {
    const on = href === "/" ? path === "/" : path.startsWith(href) || (href === "/library" && path.startsWith("/g/"));
    return <Link key={href} href={href} className="item" aria-current={on ? "page" : undefined}><span className="ind"><Icon name={icon} size={24} /></span><span>{label}</span></Link>;
  });
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="top">
        <Link className="brand" href="/"><span><Icon name="lock_open" size={22} /></span>OAuth Ready</Link>
        <button type="button" className="helpbtn" aria-expanded={!!tips} onClick={() => setTips(tips ? null : (TIPS.find(([r]) => r.test(path)) ?? TIPS[5])[1])}><Icon name="help" size={22} /><span>Help</span></button>
        <a className="btn icon hide-s" href={REPO} aria-label="Source code on GitHub" title="Source code on GitHub"><Icon name="code" size={24} /></a>
        <ThemeButton />
      </header>
      <div className="frame">
        <nav className="side-nav" aria-label="Main">
          <Link className="fab" href="/?fresh=1"><Icon name="add" size={24} /><span>New search</span></Link>
          {links}
        </nav>
        <div className="stage">
          <main id="main"><div className="wrap">{children}</div></main>
          <footer className="foot">
            <div className="fbrand"><span className="brand"><span><Icon name="lock_open" size={22} /></span>OAuth Ready</span><p>Know the wait before you promise the date.</p></div>
            <div><h2>Guides</h2><Link href="/">Ask for an app</Link><Link href="/library">Library</Link><Link href="/compare">Compare</Link></div>
            <div><h2>Build</h2><Link href="/agents">Connect your agent</Link><Link href="/g/gmail/guide.json" prefetch={false}>Guide data</Link><a href={REPO}>Source code</a></div>
            <div><h2>Trust</h2><Link href="/how">How we check</Link><a href={`${REPO}#limitations`}>Known limits</a><a href={`${REPO}/issues/new`}>Report a mistake</a></div>
            <p className="legal">Built by Pavan Kumar S G for the Composio APM take-home. Not affiliated with Composio or the providers listed. Rules change, so open the source before you commit to a date.</p>
          </footer>
        </div>
      </div>
      <div className="helpwrap">
        {tips && (
          <section className="help" role="dialog" aria-label={tips.title}>
            <header><h2>{tips.title}</h2><button type="button" className="btn icon" aria-label="Close help" onClick={() => setTips(null)}><Icon name="close" size={22} /></button></header>
            <ol>{tips.items.map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}</ol>
          </section>
        )}
      </div>
    </>
  );
}
