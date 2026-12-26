import "@fontsource-variable/google-sans/wght.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Shell } from "@/components/shell";

export const metadata: Metadata = {
  title: { default: "OAuth Ready", template: "%s | OAuth Ready" },
  description: "See how long it takes to get an OAuth app approved, whether you need your own, and what to do next.",
};
export const viewport: Viewport = { themeColor: [{ media: "(prefers-color-scheme: light)", color: "#ebefed" }, { media: "(prefers-color-scheme: dark)", color: "#1c2020" }] };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem("theme");if(t)document.documentElement.dataset.theme=t}catch(e){}` }} />
      </head>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
