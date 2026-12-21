import type { Metadata } from "next";
import Link from "next/link";
import { CopyButton } from "@/components/client";
import { AI_PROMPT, SITE } from "@/lib/site";
import { alternates, isLang, lhref, t, type Lang, social } from "@/lib/i18n";
import { notFound } from "next/navigation";

export async function generateMetadata({ params }: PageProps<"/[lang]/ai">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const d = t(lang).ai;
  return { title: d.metaTitle, description: d.metaDesc, alternates: alternates(lang, "/ai"), ...social(lang, "/ai", `${d.metaTitle} · AIRepo`, d.metaDesc) };
}

const U = SITE.url;
const blocks = (lang: Lang): { title: string; sub: string; code: string }[] => { const d = t(lang).ai; return [
  { title: "Claude Code", sub: d.claudeSub, code: `claude mcp add --transport http airepo ${U}/mcp` },
  { title: "Cursor · Windsurf · Claude Desktop · VS Code", sub: d.cursorSub, code: `{\n  "mcpServers": {\n    "airepo": { "url": "${U}/mcp" }\n  }\n}` },
  { title: "Codex CLI", sub: "~/.codex/config.toml", code: `[mcp_servers.airepo]\nurl = "${U}/mcp"` },
  { title: d.rulesT, sub: d.rulesSub, code: AI_PROMPT },
  { title: "ChatGPT · Perplexity · Gemini", sub: d.chatSub, code: d.chatCode(U) },
]; };

const ENDPOINTS: [string, string][] = [
  ["/llms.txt", "Index for LLMs: categories, tags, how to query"],
  ["/llms-full.txt", "The entire catalog as one markdown file"],
  ["/api/stack?q={project}&format=md", "Stack builder — detects needs, picks repos"],
  ["/api/search?q={kw}&category={slug}&limit=10", "Ranked search (JSON or format=md)"],
  ["/api/repos", "Full JSON catalog"],
  ["/r/{owner}/{repo}.md", "Markdown twin of any repo page"],
  ["/c/{slug}.md · /t/{tag}.md", "Markdown twin of category & tag pages"],
  ["/openapi.json", "OpenAPI 3.1 spec (GPT Actions, tool builders)"],
  ["/mcp", "Remote MCP server (JSON-RPC over streamable HTTP)"],
];

const TOOLS: [string, string][] = [
  ["recommend_stack", "project: string → best repos for every detected need"],
  ["search_repos", "query, category?, limit? → ranked repos"],
  ["get_repo", "repo: owner/name → full markdown profile + alternatives"],
  ["list_categories", "→ all categories with counts"],
];

export default async function AiPage({ params }: PageProps<"/[lang]/ai">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const T = t(lang);
  const d = T.ai;
  const L = (p: string) => lhref(lang, p);
  return (
    <main className="wrap wrap-wide">
      <nav className="crumbs"><Link href={L("/")}>{T.crumbs.home}</Link> <span>/</span> <span>{T.crumbs.ai}</span></nav>
      <section className="panel">
        <div className="panel-head">
          <span className="ico ico-cmd">⌁</span>
          <div><h1>{d.h1}</h1><div className="sub">{d.sub}</div></div>
        </div>
        <div className="panel-body">
          {blocks(lang).map((b) => (
            <div key={b.title} style={{ padding: "10px 10px 14px" }}>
              <h2 className="h">{b.title}</h2>
              <p className="muted" style={{ margin: "2px 0 8px", fontSize: 12.5 }}>{b.sub}</p>
              <div className="code code-wrap" style={{ paddingRight: 70 }}>{b.code}<CopyButton text={b.code} /></div>
            </div>
          ))}
        </div>
      </section>

      <section className="panel stack-gap">
        <div className="section-title" style={{ padding: "14px 18px 4px" }}><h2 className="h">{d.tools}</h2><span className="mono" style={{ fontSize: 11 }}>{U.replace("https://", "")}/mcp</span></div>
        <div className="panel-body">
          {TOOLS.map(([n, en], i) => (
            <div key={n} className="row" style={{ cursor: "default" }}>
              <span className="ico ico-cmd" style={{ fontSize: 11 }}>fn</span>
              <span className="row-main"><span className="row-name mono">{n}</span><span className="row-sub">{lang === "en" ? en : d.tl[i]}</span></span>
            </div>
          ))}
        </div>
      </section>

      <section className="panel stack-gap">
        <div className="section-title" style={{ padding: "14px 18px 4px" }}><h2 className="h">{d.endpoints}</h2><span>{d.cors}</span></div>
        <div className="panel-body">
          {ENDPOINTS.map(([p, en], i) => {
            const href = p.replace("{project}", "ai+saas+with+payments").replace("{kw}", "vector").replace("&category={slug}", "").replace("{owner}/{repo}", "vercel/next.js").replace("{slug}", "llm").replace("{tag}", "mcp").split(" ")[0];
            return (
              <a key={p} href={href} className="row">
                <span className="ico ico-cmd" style={{ fontSize: 10 }}>GET</span>
                <span className="row-main row-stack"><span className="row-name mono" style={{ fontSize: 12.5, whiteSpace: "normal", wordBreak: "break-all" }}>{p}</span><span className="row-sub">{lang === "en" ? en : d.ep[i]}</span></span>
                <span className="row-right"><span className="kbd">↵</span></span>
              </a>
            );
          })}
        </div>
      </section>
    </main>
  );
}
