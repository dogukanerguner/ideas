"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { langFromPath, lhref, stripLang, t, type Lang } from "@/lib/i18n";

/** Current UI language, from the URL (/tr/… = Turkish). */
export function useLang(): Lang {
  return langFromPath(usePathname());
}

export function toast(msg: string) {
  if (typeof document === "undefined") return;
  document.querySelectorAll(".toast").forEach((n) => n.remove());
  const el = document.createElement("div");
  el.className = "toast";
  el.setAttribute("role", "status");
  el.innerHTML = `<i></i>`;
  el.appendChild(document.createTextNode(msg));
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1800);
}

const docLang = (): Lang => (typeof document !== "undefined" && document.documentElement.lang === "tr" ? "tr" : "en");

export async function copyText(text: string, msg?: string) {
  const d = t(docLang()).copy;
  try {
    await navigator.clipboard.writeText(text);
    toast(msg ?? d.toast);
  } catch {
    toast(d.fail);
  }
}

export function CopyButton({ text, label, msg, className = "btn btn-sm copy" }: { text: string; label?: string; msg?: string; className?: string }) {
  const [done, setDone] = useState(false);
  const d = t(useLang()).copy;
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        copyText(text, msg);
        setDone(true);
        setTimeout(() => setDone(false), 1400);
      }}
    >
      {done ? d.copied : label ?? d.copy}
    </button>
  );
}

export function OpenPaletteButton({ lang }: { lang: Lang }) {
  const d = t(lang).nav;
  return (
    <button type="button" className="kbtn" onClick={() => window.dispatchEvent(new Event("airepo:palette"))} aria-label={d.openPalette}>
      {d.search} <span className="kbd">⌘K</span>
    </button>
  );
}

/** EN ⇄ TR. Goes through /en/… or /tr/… so proxy.ts stores the choice in the `lang` cookie. */
export function LangSwitch({ lang, full }: { lang: Lang; full?: boolean }) {
  const path = stripLang(usePathname() ?? "/");
  const other: Lang = lang === "tr" ? "en" : "tr";
  const href = (other === "en" ? (path === "/" ? "/en" : `/en${path}`) : lhref("tr", path));
  const d = t(lang).langSwitch;
  return (
    <a href={href} hrefLang={other} lang={other} title={d.title} onClick={(e) => { if (location.search) e.currentTarget.href = href + location.search; }} className={full ? undefined : "lang-switch"}>
      {full ? d.label : d.short}
    </a>
  );
}
