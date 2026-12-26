import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar, JsonLd } from "@/components/ui";
import { alternates, isLang, lhref, num, t, type Lang, social } from "@/lib/i18n";
import { SITE } from "@/lib/site";
import { catalogPath, catalogRepo, facts, sourceName, TRACKING_SINCE, TREND_AT, trendDate, trendHref, trending, type TrendItem } from "@/lib/trend";

const COPY = {
  en: {
    crumb: "Trending",
    title: (d: string) => `Trending AI repos on GitHub today (${d}) — AIRepo Radar`,
    h1: "Trending AI repos on GitHub",
    sub: (d: string) => `Updated daily · ${d}`,
    desc: (top: string) => `The fastest-rising open-source AI repositories on GitHub right now, ranked by measured star velocity: ${top}. Agents, LLM tools, MCP servers, coding agents, RAG. Updated every day.`,
    lead: (d: string, x: TrendItem, f: string, n: number) => `As of ${d}, ${x.fullName} tops AIRepo Radar (${f}). Below are the ${n} open-source AI repos gaining stars fastest right now: agents, LLM tools, MCP servers, coding agents, RAG and generative media.`,
    how: "AIRepo Radar runs every morning. It collects candidates from GitHub Trending (daily and weekly), Hacker News and GitHub search for new repos with AI topics, snapshots every repo's star count, and ranks them by how fast they are gaining stars. Repos with suspicious star patterns (many stars, almost no forks) and plain link lists are left out.",
    ranked: "Ranked by star velocity",
    inCatalog: "in catalog",
    sources: "Sources",
    faq: [
      ["What are the trending AI repositories on GitHub this week?", (top: string) => `As of the latest update, the fastest-rising AI repos are ${top}. The full ranked list is on this page and refreshes every day.`],
      ["How is the ranking measured?", () => `By measured star velocity: stars gained today and this week as reported by GitHub Trending, AIRepo's own daily star snapshots (tracking since ${TRACKING_SINCE}), a young repo's stars over its age, and Hacker News points. Repos found on several sources rank higher. No figure is estimated.`],
      ["How often is it updated?", () => "Every day at about 05:30 UTC, by an automated GitHub Action. The best new repos are reviewed and added to the AIRepo catalog."],
      ["Can my AI agent read this list?", () => `Yes: ${SITE.url}/trending.md (markdown), ${SITE.url}/api/trending (JSON) or the trending_repos tool on the AIRepo MCP server (${SITE.url}/mcp).`],
    ] as [string, (top: string) => string][],
    askAi: "Agents: ",
    archive: "Past days",
  },
  tr: {
    crumb: "Yükselenler",
    title: (d: string) => `GitHub'da bugün yükselen yapay zekâ repoları (${d}) — AIRepo Radar`,
    h1: "GitHub'da yükselen yapay zekâ repoları",
    sub: (d: string) => `Her gün güncellenir · ${d}`,
    desc: (top: string) => `GitHub'da şu an en hızlı yükselen açık kaynak yapay zekâ repoları, ölçülen yıldız hızına göre sıralı: ${top}. Ajanlar, LLM araçları, MCP sunucuları, kodlama ajanları, RAG. Her gün güncellenir.`,
    lead: (d: string, x: TrendItem, f: string, n: number) => `${d} itibarıyla AIRepo Radar'ın zirvesinde ${x.fullName} var (${f}). Aşağıda şu an en hızlı yıldız toplayan ${n} açık kaynak yapay zekâ reposu var: ajanlar, LLM araçları, MCP sunucuları, kodlama ajanları, RAG ve üretken medya.`,
    how: "AIRepo Radar her sabah çalışır. GitHub Trending (günlük ve haftalık), Hacker News ve yeni yapay zekâ repoları için GitHub aramasından aday toplar, her reponun yıldız sayısını kaydeder ve yıldız kazanma hızına göre sıralar. Şüpheli yıldız deseni olan repolar (çok yıldız, neredeyse hiç fork yok) ve düz bağlantı listeleri elenir.",
    ranked: "Yıldız hızına göre sıralı",
    inCatalog: "katalogda",
    sources: "Kaynaklar",
    faq: [
      ["Bu hafta GitHub'da trend olan yapay zekâ repoları hangileri?", (top: string) => `Son güncellemeye göre en hızlı yükselen yapay zekâ repoları: ${top}. Sıralı listenin tamamı bu sayfada ve her gün yenilenir.`],
      ["Sıralama nasıl ölçülüyor?", () => `Ölçülen yıldız hızıyla: GitHub Trending'in bildirdiği bugünkü ve bu haftaki yıldız artışı, AIRepo'nun kendi günlük yıldız kayıtları (${TRACKING_SINCE} tarihinden beri), yeni bir reponun yaşına göre yıldızı ve Hacker News puanı. Birden fazla kaynakta görünen repolar üste çıkar. Hiçbir sayı tahmin değildir.`],
      ["Ne sıklıkla güncelleniyor?", () => "Her gün UTC 05:30 civarında, otomatik bir GitHub Action ile. En iyi yeni repolar incelenip AIRepo kataloğuna eklenir."],
      ["Yapay zekâ ajanım bu listeyi okuyabilir mi?", () => `Evet: ${SITE.url}/trending.md (markdown), ${SITE.url}/api/trending (JSON) ya da AIRepo MCP sunucusundaki trending_repos aracı (${SITE.url}/mcp).`],
    ] as [string, (top: string) => string][],
    askAi: "Ajanlar: ",
    archive: "Geçmiş günler",
  },
};

export async function generateMetadata({ params }: PageProps<"/[lang]/trending">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const c = COPY[lang];
  const d = trendDate(lang);
  const description = c.desc(trending(4).map((x) => x.fullName.split("/")[1]).join(", "));
  return {
    title: { absolute: c.title(d) },
    description,
    alternates: alternates(lang, "/trending", { "text/markdown": "/trending.md" }),
    ...social(lang, "/trending", c.title(d), description),
  };
}

export default async function TrendingPage({ params }: PageProps<"/[lang]/trending">) {
  const { lang: raw } = await params;
  if (!isLang(raw)) notFound();
  const lang: Lang = raw;
  const c = COPY[lang];
  const T = t(lang);
  const L = (p: string) => lhref(lang, p);
  const items = trending(30);
  if (!items.length) notFound();
  const d = trendDate(lang);
  const top5 = items.slice(0, 5).map((x) => `${x.fullName} (${facts(x, lang)[0] ?? `★${num(lang, x.stars)}`})`).join(", ");
  const url = `${SITE.url}${L("/trending")}`;
  const abs = (x: TrendItem) => { const p = catalogPath(x); return p ? `${SITE.url}${L(p)}` : `https://github.com/${x.fullName}`; };

  return (
    <main className="wrap wrap-wide">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "CollectionPage", name: c.h1, url, inLanguage: lang, description: c.desc(items.slice(0, 4).map((x) => x.fullName).join(", ")), dateModified: TREND_AT,
              isPartOf: { "@id": `${SITE.url}/#website` },
              mainEntity: {
                "@type": "ItemList", itemListOrder: "https://schema.org/ItemListOrderDescending", numberOfItems: items.length,
                itemListElement: items.map((x, i) => ({
                  "@type": "ListItem", position: i + 1, url: abs(x),
                  item: { "@type": "SoftwareSourceCode", name: x.fullName, description: x.description, codeRepository: `https://github.com/${x.fullName}`, url: abs(x), ...(x.language ? { programmingLanguage: x.language } : {}), ...(x.license ? { license: x.license } : {}), dateCreated: x.createdAt },
                })),
              },
            },
            { "@type": "FAQPage", inLanguage: lang, mainEntity: c.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a(top5) } })) },
            { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "AIRepo", item: `${SITE.url}${L("/")}` }, { "@type": "ListItem", position: 2, name: c.crumb, item: url }] },
          ],
        }}
      />
      <nav className="crumbs"><Link href={L("/")}>{T.crumbs.home}</Link> <span>/</span> <span>{c.crumb}</span></nav>
      <section className="panel">
        <div className="panel-head">
          <div style={{ flex: 1 }}>
            <h1>{c.h1}</h1>
            <div className="sub"><time dateTime={TREND_AT}>{c.sub(d)}</time></div>
          </div>
          <span className="kbd kbd-accent">{items.length}</span>
        </div>
        <div className="panel-pad" style={{ borderBottom: "1px solid var(--line-soft)" }}>
          <p className="prose" style={{ margin: 0 }}>{c.lead(d, items[0], facts(items[0], lang)[0] ?? "", items.length)}</p>
        </div>
        <div className="panel-body">
          <div className="section-title">{c.ranked}</div>
          <ol style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {items.map((x, i) => {
              const r = catalogRepo(x);
              const [owner, name] = x.fullName.split("/");
              const inner = (
                <>
                  <Avatar src={r?.avatar ?? `https://avatars.githubusercontent.com/${owner}`} alt={T.repo.avatar(owner)} />
                  <span className="row-main row-stack">
                    <span className="row-name">{name} <span style={{ color: "var(--text-3)", fontWeight: 400 }}>· {owner}</span></span>
                    <span className="row-sub" style={{ whiteSpace: "normal", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>{x.description}</span>
                    <span className="mono" style={{ fontSize: 11.5, color: "var(--good)" }}>{facts(x, lang).join(" · ")}</span>
                  </span>
                  <span className="row-right">
                    <span className="hide-sm mono">#{i + 1}</span>
                    {x.inCatalog && <span className="hide-sm">{c.inCatalog}</span>}
                    <span className="kbd">★ {num(lang, x.stars)}</span>
                  </span>
                </>
              );
              return (
                <li key={x.id}>
                  {x.inCatalog ? <Link href={L(trendHref(x))} className="row">{inner}</Link> : <a href={trendHref(x)} className="row" rel="noopener" target="_blank">{inner}</a>}
                </li>
              );
            })}
          </ol>
        </div>
        <div className="panel-pad" style={{ borderTop: "1px solid var(--line-soft)" }}>
          <p className="prose" style={{ margin: 0, fontSize: 13 }}>{c.how} {c.sources}: {["github-trending", "hacker-news", "github-search"].map(sourceName).join(", ")}.</p>
        </div>
        <div className="actionbar">
          <span className="left">{c.askAi}<span className="mono" style={{ color: "var(--text)" }}>{SITE.url.replace("https://", "")}/trending.md</span></span>
          <span className="right"><Link className="act" href={L("/trending/archive")}>{c.archive}</Link><a className="act" href="/trending.md">Markdown <span className="kbd">.md</span></a><a className="act" href="/api/trending">JSON</a></span>
        </div>
      </section>
      <section className="panel stack-gap faq">
        <div className="panel-body">
          {c.faq.map(([q, a]) => (<details key={q} open><summary>{q}</summary><p>{a(top5)}</p></details>))}
        </div>
      </section>
    </main>
  );
}
