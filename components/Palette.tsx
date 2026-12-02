"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { searchDocs } from "@/lib/search";
import { AI_PROMPT, SITE } from "@/lib/site";
import type { Doc } from "@/lib/types";
import { Avatar, CatIcon, CmdIcon, SearchIcon } from "./ui";
import { copyText, toast, useLang } from "./client";
import { lhref, t, type Lang } from "@/lib/i18n";

export type PaletteCat = { slug: string; name: string; color: string; glyph: string; count: number };
export type PaletteData = { docs: Doc[]; cats: PaletteCat[]; tags: { tag: string; count: number }[] };

type Action = { label: string; kbd?: string; run: () => void };
type Item = {
  key: string;
  section: string;
  title: string;
  sub?: string;
  icon: React.ReactNode;
  right?: React.ReactNode;
  run: () => void;
  actions?: Action[];
};

const fmt = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 100_000 ? 0 : 1).replace(/\.0$/, "")}k` : String(n));
const GH_RE = /(?:github\.com[/:])?([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?\/?$/;


export default function Palette({ data: initial, modal, onClose, autoFocus, lang: langProp }: { data?: PaletteData; modal?: boolean; onClose?: () => void; autoFocus?: boolean; lang?: Lang }) {
  const router = useRouter();
  const urlLang = useLang();
  const lang = langProp ?? urlLang;
  const d = t(lang).palette;
  const L = useCallback((p: string) => lhref(lang, p), [lang]);
  const [data, setData] = useState<PaletteData | undefined>(initial);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const [actionsOpen, setActionsOpen] = useState(false);
  const [actSel, setActSel] = useState(0);
  const [ph, setPh] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (data) return;
    fetch(lang === "tr" ? "/api/palette/tr" : "/api/palette").then((r) => r.json()).then(setData).catch(() => toast(d.loadFail));
  }, [data, lang, d]);

  useEffect(() => {
    if (autoFocus || modal) inputRef.current?.focus({ preventScroll: true });
  }, [autoFocus, modal]);

  useEffect(() => {
    const t = setInterval(() => setPh((p) => (p + 1) % 5), 3200);
    return () => clearInterval(t);
  }, []);

  const go = useCallback(
    (href: string) => {
      onClose?.();
      if (href.startsWith("http")) window.open(href, "_blank", "noopener");
      else router.push(href);
    },
    [router, onClose],
  );

  const repoItem = useCallback(
    (doc: Doc, section: string): Item => ({
      key: `r:${doc.id}`,
      section,
      title: doc.name,
      sub: doc.description,
      icon: <Avatar src={doc.avatar} alt="" />,
      right: (
        <>
          <span className="hide-sm mono">{doc.owner}</span>
          <span className="kbd">★ {fmt(doc.stars)}</span>
        </>
      ),
      run: () => go(L(`/r/${doc.owner}/${doc.name}`)),
      actions: [
        { label: d.openDetails, kbd: "↵", run: () => go(L(`/r/${doc.owner}/${doc.name}`)) },
        { label: d.openGh, kbd: "⌘↵", run: () => go(`https://github.com/${doc.fullName}`) },
        { label: d.copyClone, run: () => copyText(`git clone https://github.com/${doc.fullName}.git`, d.cloneCopied) },
        { label: d.copyMd, run: () => copyText(`${SITE.url}/r/${doc.owner}/${doc.name}.md`, d.mdCopied) },
        { label: d.findAlts, run: () => go(L(`/c/${doc.category}`)) },
      ],
    }),
    [go, L, d],
  );

  const items = useMemo<Item[]>(() => {
    if (!data) return [];
    const query = q.trim();
    const out: Item[] = [];
    const cmds: Item[] = [
      { key: "c:stack", section: d.commands, title: d.stackT, sub: d.stackS, icon: <CmdIcon>✦</CmdIcon>, right: <span className="kbd">S</span>, run: () => go(query ? `${L("/stack")}?q=${encodeURIComponent(query)}` : L("/stack")) },
      { key: "c:add", section: d.commands, title: d.addT, sub: d.addS, icon: <CmdIcon>＋</CmdIcon>, right: <span className="kbd">A</span>, run: () => go(L("/add")) },
      { key: "c:ai", section: d.commands, title: d.aiT, sub: d.aiS, icon: <CmdIcon>⌁</CmdIcon>, right: <span className="kbd">AI</span>, run: () => go(L("/ai")) },
      { key: "c:prompt", section: d.commands, title: d.promptT, sub: d.promptS, icon: <CmdIcon>⧉</CmdIcon>, run: () => copyText(AI_PROMPT, d.promptCopied) },
      { key: "c:random", section: d.commands, title: d.randT, sub: d.randS, icon: <CmdIcon>⚄</CmdIcon>, run: () => { const r = data.docs[Math.floor(Math.random() * data.docs.length)]; go(L(`/r/${r.owner}/${r.name}`)); } },
      { key: "c:browse", section: d.commands, title: d.browseT, icon: <CmdIcon>▦</CmdIcon>, run: () => go(L("/c")) },
    ];

    if (!query) {
      out.push(...cmds.slice(0, 5));
      const recent = [...data.docs].sort((a, b) => b.addedAt.localeCompare(a.addedAt) || b.vibe - a.vibe).slice(0, 5);
      out.push(...recent.map((r) => repoItem(r, d.recent)));
      out.push(
        ...data.cats.map((c) => ({
          key: `cat:${c.slug}`, section: d.categories, title: c.name, icon: <CatIcon color={c.color} glyph={c.glyph} />,
          right: <span className="kbd">{c.count}</span>, run: () => go(L(`/c/${c.slug}`)),
        })),
      );
      return out;
    }

    const gh = query.match(GH_RE);
    if (gh && (query.includes("github.com") || (query.includes("/") && !query.includes(" ")))) {
      const full = `${gh[1]}/${gh[2]}`;
      const known = data.docs.find((x) => x.id === full.toLowerCase());
      if (known) out.push({ ...repoItem(known, d.inCatalog) });
      else out.push({ key: "c:addurl", section: d.addSec, title: d.analyzeAdd(full), sub: d.analyzeSub, icon: <CmdIcon>＋</CmdIcon>, right: <span className="kbd kbd-accent">↵</span>, run: () => go(`${L("/add")}?url=${encodeURIComponent(`https://github.com/${full}`)}`) });
    }
    const words = query.split(/\s+/).filter(Boolean).length;
    if (words >= 3) {
      out.push({ key: "c:stackq", section: d.stackSec, title: d.stackFor(query), sub: d.stackForSub, icon: <CmdIcon>✦</CmdIcon>, right: <span className="kbd kbd-accent">↵</span>, run: () => go(`${L("/stack")}?q=${encodeURIComponent(query)}`) });
    }
    const hits = searchDocs(data.docs, query, { limit: 9 });
    out.push(...hits.map((h) => repoItem(h.doc, d.repos)));
    const ql = query.toLowerCase();
    const cats = data.cats.filter((c) => c.name.toLocaleLowerCase(lang === "tr" ? "tr-TR" : "en-US").includes(ql) || c.slug.includes(ql)).slice(0, 3);
    out.push(...cats.map((c) => ({ key: `cat:${c.slug}`, section: d.categories, title: c.name, icon: <CatIcon color={c.color} glyph={c.glyph} />, right: <span className="kbd">{c.count}</span>, run: () => go(L(`/c/${c.slug}`)) })));
    const tags = data.tags.filter((t) => t.tag.includes(ql.replace(/\s+/g, "-"))).slice(0, 4);
    out.push(...tags.map((tg) => ({ key: `tag:${tg.tag}`, section: d.tags, title: `#${tg.tag}`, icon: <CmdIcon>#</CmdIcon>, right: <span className="kbd">{tg.count}</span>, run: () => go(L(`/t/${tg.tag}`)) })));
    const cm = cmds.filter((c) => (c.title + " " + (c.sub ?? "")).toLowerCase().includes(ql));
    out.push(...cm);
    if (words < 3 && hits.length < 3) out.push({ ...cmds[0], key: "c:stack2", section: d.stackSec, title: d.stackFor(query) });
    return out;
  }, [data, q, go, repoItem, L, d, lang]);

  useEffect(() => {
    setSel(0);
    setActionsOpen(false);
  }, [q]);

  useEffect(() => {
    listRef.current?.querySelector(`[data-i="${sel}"]`)?.scrollIntoView({ block: "nearest" });
  }, [sel]);

  const current = items[sel];
  const actions: Action[] = current?.actions ?? [{ label: d.open, kbd: "↵", run: () => current?.run() }];

  function onKey(e: React.KeyboardEvent) {
    const meta = e.metaKey || e.ctrlKey;
    if (meta && e.key.toLowerCase() === "k") {
      e.preventDefault();
      e.stopPropagation();
      setActSel(0);
      setActionsOpen((o) => !o);
      return;
    }
    if (actionsOpen) {
      if (e.key === "ArrowDown") { e.preventDefault(); setActSel((s) => (s + 1) % actions.length); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setActSel((s) => (s - 1 + actions.length) % actions.length); }
      else if (e.key === "Enter") { e.preventDefault(); actions[actSel]?.run(); setActionsOpen(false); }
      else if (e.key === "Escape") { e.preventDefault(); setActionsOpen(false); }
      return;
    }
    if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(items.length - 1, s + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
    else if (e.key === "Enter") {
      e.preventDefault();
      if (meta && current?.actions?.[1]) current.actions[1].run();
      else current?.run();
    } else if (e.key === "Escape") {
      e.preventDefault();
      if (q) setQ("");
      else onClose?.();
    }
  }

  let lastSection = "";
  return (
    <div className="panel palette" data-inline-palette={modal ? undefined : ""} onKeyDown={onKey}>
      <div className="search-row">
        <SearchIcon />
        <input
          ref={inputRef}
          className="search-input"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label={d.aria}
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-results"
          aria-activedescendant={current ? `pi-${sel}` : undefined}
          autoComplete="off"
          spellCheck={false}
        />
        {!q && (
          <div className="search-ghost" aria-hidden>
            <span className="caret" />
            <span>{d.placeholders(data?.docs.length ?? 500)[ph]}</span>
          </div>
        )}
        {modal ? <span className="kbd">esc</span> : <span className="kbd">⌘K</span>}
      </div>
      <div className="results" id="palette-results" role="listbox" ref={listRef}>
        {!data && <div className="empty">{d.loading}</div>}
        {data && !items.length && (
          <div className="empty">
            {d.noResults}<b>“{q}”</b>.<br />
            {d.escClear}<span className="kbd">esc</span>{d.escClear2}
            <a href={`${L("/stack")}?q=${encodeURIComponent(q)}`} style={{ color: "var(--accent)" }}>
              {d.tryStack}
            </a>
            .
          </div>
        )}
        {items.map((it, i) => {
          const head = it.section !== lastSection;
          lastSection = it.section;
          return (
            <div key={it.key}>
              {head && <div className="section-title">{it.section}</div>}
              <div
                id={`pi-${i}`}
                data-i={i}
                role="option"
                aria-selected={i === sel}
                className={`row${i === sel ? " sel" : ""}`}
                onMouseMove={() => sel !== i && setSel(i)}
                onClick={() => it.run()}
              >
                {it.icon}
                <span className="row-main">
                  <span className="row-name">{it.title}</span>
                  {it.sub && <span className="row-sub">{it.sub}</span>}
                </span>
                {it.right && <span className="row-right">{it.right}</span>}
              </div>
            </div>
          );
        })}
      </div>
      {actionsOpen && current && (
        <div className="actions-pop" role="menu">
          <div className="section-title" style={{ paddingTop: 6 }}>{current.title}</div>
          {actions.map((a, i) => (
            <div key={a.label} role="menuitem" className={`row${i === actSel ? " sel" : ""}`} onMouseMove={() => setActSel(i)} onClick={() => { a.run(); setActionsOpen(false); }}>
              <span className="row-main"><span className="row-name">{a.label}</span></span>
              {a.kbd && <span className="kbd">{a.kbd}</span>}
            </div>
          ))}
        </div>
      )}
      <div className="actionbar">
        <span className="left">
          <span className="brand-mark" style={{ width: 16, height: 16, fontSize: 9, borderRadius: 4 }}>i</span>
          <span className="hide-sm">{data ? d.count(data.docs.length, data.cats.length) : "AIRepo"}</span>
          <span className="hide-sm" style={{ color: "var(--text-3)" }}>·</span>
          <span style={{ color: "var(--text-3)" }}>{d.move}</span>
        </span>
        <span className="right">
          <button type="button" className="act" onClick={() => current?.run()}>
            {d.open} <span className="kbd">↵</span>
          </button>
          <span className="sep" />
          <button type="button" className="act" onClick={() => { setActSel(0); setActionsOpen((o) => !o); inputRef.current?.focus(); }}>
            {d.actions} <span className="kbd">⌘K</span>
          </button>
        </span>
      </div>
    </div>
  );
}
