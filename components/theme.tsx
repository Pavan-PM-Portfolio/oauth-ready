"use client";
import { useEffect, useState } from "react";
import { Icon } from "./icon";

export function ThemeButton() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const t = document.documentElement.dataset.theme;
    setDark(t ? t === "dark" : matchMedia("(prefers-color-scheme: dark)").matches);
  }, []);
  const label = dark ? "Use light theme" : "Use dark theme";
  return (
    <button type="button" className="btn icon" aria-label={label} title={label} onClick={() => {
      const t = dark ? "light" : "dark";
      document.documentElement.dataset.theme = t;
      try { localStorage.setItem("theme", t); } catch {}
      setDark(!dark);
    }}><Icon name={dark ? "light_mode" : "dark_mode"} size={24} /></button>
  );
}
