import Link from "next/link";
import Palette from "@/components/Palette";
import Sepo from "@/components/brand/Sepo";
import RepoRow from "@/components/RepoRow";
import { CopyButton } from "@/components/client";
import { CatIcon, JsonLd } from "@/components/ui";
import { allRepos, categoryCounts, GENERATED_AT, popularTags } from "@/lib/data";
import { paletteData } from "@/lib/palette";
import { AI_PROMPT, SITE } from "@/lib/site";
import { getCategory } from "@/lib/taxonomy";
import { catL, isLang, lhref, t, type Lang } from "@/lib/i18n";
import { notFound } from "next/navigation";
import { facts, trendDate, trendHref, trending } from "@/lib/trend";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang: raw } = await params;
  if (!isLang(raw)) notFound();
  const lang: Lang = raw;
  const d = t(lang).home;
  const L = (p: string) => lhref(lang, p);
  const repos = allRepos();
  const data = paletteData(lang);
  const top = [...repos].sort((a, b) => b.vibe - a.vibe).slice(0, 12);
  const tags = popularTags(4).slice(0, 36);
  const counts = categoryCounts().filter((c) => c.count);
  const totalStars = repos.reduce((s, r) => s + r.stars, 0);

  return (
    <main>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: t(lang).title,
          url: `${SITE.url}${L("/")}`,
          description: t(lang).description,
          inLanguage: lang,
          mainEntity: { "@type": "ItemList", numberOfItems: repos.length, itemListElement: top.map((r, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE.url}${L(`/r/${r.owner}/${r.name}`)}`, name: r.fullName })) },
        }}
      />
      <div className="wrap">
        <section className="hero" style={{ position: "relative" }}>
          <div className="hero-idi" aria-hidden><Sepo pose="wave" size={170} /></div>
          <span className="kicker">
            <span className="dot" /> {d.kicker(repos.length, GENERATED_AT.slice(0, 10))}
          </span>
          <h1>
            {d.h1a}
            <br />
            {d.h1b}<em>{d.h1em}</em>.
          </h1>
          <p>{d.lede1}<b style={{ color: "var(--text)" }}>{d.say}</b>{d.lede2}</p>
          <ol className="shop-steps" aria-label={d.stepsLabel}>
            {d.steps.map((s, i) => <li key={s}><b>{i + 1}</b> {s}</li>)}
          </ol>
        </section>

        <Palette data={data} autoFocus lang={lang} />

        <div className="stats" aria-label={d.statsLabel}>
          <span><b>{repos.length}</b> {d.repos}</span>
          <span><b>{counts.length}</b> {d.categories}</span>
          <span><b>{(totalStars / 1_000_000).toFixed(1).replace(".", lang === "tr" ? "," : ".")}M</b> {d.stars}</span>
          <span><span className="kbd">/</span> {d.or} <span className="kbd">⌘K</span> {d.anywhere}</span>
        </div>

        <section className="panel stack-gap" aria-labelledby="ai-h">
          <div className="panel-head">
            <span className="ico ico-cmd">⌁</span>
            <div style={{ flex: 1 }}>
              <h2 id="ai-h">{d.aiH}</h2>
              <div className="sub">{d.aiSub}</div>
            </div>
          </div>
          <div className="panel-pad">
            <div className="code code-wrap" style={{ paddingRight: 70 }}>
              {AI_PROMPT}
              <CopyButton text={AI_PROMPT} msg={d.promptCopied} />
            </div>
            <div className="code" style={{ marginTop: 10, paddingRight: 70 }}>
              <span className="c"># Claude Code</span>
              {"\n"}claude mcp add --transport http airepo {SITE.url}/mcp
              <CopyButton text={`claude mcp add --transport http airepo ${SITE.url}/mcp`} msg={d.mcpCopied} />
            </div>
            <p className="muted" style={{ margin: "10px 2px 0", fontSize: 12.5 }}>
              {d.orSay}<span className="mono" style={{ color: "var(--text)" }}>{d.saySample}</span>{d.twin1}<span className="mono">.md</span>{d.twin2}<Link href={L("/ai")} style={{ color: "var(--accent)" }}>{d.allInt}</Link>
            </p>
          </div>
        </section>

        <section className="panel stack-gap" aria-labelledby="trend-h">
          <div className="section-title" style={{ padding: "14px 18px 4px" }}>
            <h2 id="trend-h" className="h">{lang === "tr" ? `GitHub'da bugün yükselen yapay zekâ repoları · ${trendDate(lang)}` : `Trending AI repos on GitHub today · ${trendDate(lang)}`}</h2>
            <Link href={L("/trending")}>{lang === "tr" ? "Tüm liste →" : "Full list →"}</Link>
          </div>
          <div className="panel-body">
            {trending(5).map((x, i) => {
              const inner = (
                <>
                  <span className="row-main"><span className="row-name">{x.fullName}</span><span className="row-sub">{x.description}</span></span>
                  <span className="row-right"><span className="mono hide-sm" style={{ color: "var(--good)" }}>{facts(x, lang)[0]}</span><span className="hide-sm mono">#{i + 1}</span></span>
                </>
              );
              return x.inCatalog ? <Link key={x.id} href={L(trendHref(x))} className="row">{inner}</Link> : <a key={x.id} href={trendHref(x)} className="row" rel="noopener" target="_blank">{inner}</a>;
            })}
          </div>
        </section>

        <section className="panel stack-gap" aria-labelledby="cat-h">
          <div className="section-title" style={{ padding: "14px 18px 4px" }}>
            <h2 id="cat-h" className="h">{d.catH}</h2>
            <Link href={L("/c")}>{d.all}</Link>
          </div>
          <div className="panel-body grid2">
            {counts.map(({ slug, count }) => {
              const c = catL(getCategory(slug), lang);
              return (
                <Link key={slug} href={L(`/c/${slug}`)} className="row">
                  <CatIcon color={c.color} glyph={c.glyph} />
                  <span className="row-main"><span className="row-name">{c.name}</span></span>
                  <span className="row-right"><span className="kbd">{count}</span></span>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="panel stack-gap" aria-labelledby="top-h">
          <div className="section-title" style={{ padding: "14px 18px 4px" }}>
            <h2 id="top-h" className="h">{d.topH}</h2>
            <span className="mono" style={{ fontSize: 11 }}>{d.vibeFormula}</span>
          </div>
          <div className="panel-body">
            {top.map((r, i) => <RepoRow key={r.id} r={r} rank={i + 1} lang={lang} />)}
          </div>
        </section>

        <section className="panel stack-gap" aria-labelledby="tag-h">
          <div className="section-title" style={{ padding: "14px 18px 4px" }}>
            <h2 id="tag-h" className="h">{d.tagH}</h2>
            <Link href={L("/t")}>{d.allTags}</Link>
          </div>
          <div className="panel-pad chips">
            {tags.map((tg) => (
              <Link key={tg.tag} href={L(`/t/${tg.tag}`)} className="chip">#{tg.tag} <span style={{ color: "var(--text-3)" }}>{tg.count}</span></Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
