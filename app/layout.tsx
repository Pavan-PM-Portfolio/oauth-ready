import "@fontsource-variable/google-sans/wght.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "./globals.css";
import Link from "next/link";
import type { Metadata, Viewport } from "next";
import { Icon } from "@/components/icon";
import { ThemeButton } from "@/components/theme";

export const metadata: Metadata = {
  title: { default: "OAuth Ready", template: "%s | OAuth Ready" },
  description: "See how long it takes to get an OAuth app approved, what to do next, and which facts were checked.",
};
export const viewport: Viewport = { themeColor: [{ media: "(prefers-color-scheme: light)", color: "#ebefed" }, { media: "(prefers-color-scheme: dark)", color: "#1c2020" }] };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem("theme");if(t)document.documentElement.dataset.theme=t}catch(e){}` }} />
      </head>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <header className="bar">
          <Link className="brand" href="/"><span><Icon name="lock_open" /></span><span>OAuth Ready</span></Link>
          <nav aria-label="Main"><Link className="nav" href="/how">How we check</Link></nav>
          <ThemeButton />
        </header>
        <main id="main" className="sheet"><div className="wrap">{children}</div></main>
        <footer className="foot">Not affiliated with the providers listed. Rules change, so open the source before you commit to a date.</footer>
      </body>
    </html>
  );
}
