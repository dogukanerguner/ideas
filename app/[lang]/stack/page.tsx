import type { Metadata } from "next";
import Link from "next/link";
import { CopyButton } from "@/components/client";
import { Avatar, CatIcon, SearchIcon } from "@/components/ui";
import { allDocs, fmtStars } from "@/lib/data";
import { stackMd } from "@/lib/md";
import { buildStack } from "@/lib/search";
import { SITE } from "@/lib/site";
import { getCategory } from "@/lib/taxonomy";
import { alternates, catL, isLang, lhref, needLabel, t, social } from "@/lib/i18n";
import { notFound } from "next/navigation";

type P = PageProps<"/[lang]/stack">;


export async function generateMetadata({ params, searchParams }: P): Promise<Metadata> {
  const { lang } = await params;
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  if (!isLang(lang)) return {};
  const d = t(lang).stack;
  return q
    ? { title: d.metaTitleQ(q.slice(0, 80)), description: d.metaDescQ(q.slice(0, 140)), robots: { index: false, follow: true }, alternates: alternates(lang, "/stack") }
    : { title: d.metaTitle, description: d.metaDesc, alternates: alternates(lang, "/stack"), ...social(lang, "/stack", `${d.metaTitle} · AIRepo`, d.metaDesc) };
}

export default async function StackPage({ params, searchParams }: P) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const T = t(lang);
  const d = T.stack;
  const L = (p: string) => lhref(lang, p);
  const query = q.trim().slice(0, 300);
  const result = query ? buildStack(allDocs(), query) : null;

  return (
    <main className="wrap wrap-wide">
      <nav className="crumbs"><Link href={L("/")}>{T.crumbs.home}</Link> <span>/</span> <span>{T.crumbs.stack}</span></nav>
      <section className="panel">
        <form action={L("/stack")} method="get" className="search-row" role="search">
          <SearchIcon />
          <input name="q" className="search-input" defaultValue={query} placeholder={d.placeholder} autoFocus={!query} aria-label={d.aria} autoComplete="off" />
          <button className="btn btn-accent btn-sm" type="submit">{d.build} <span style={{ opacity: 0.7 }}>↵</span></button>
        </form>

        {!result && (
          <div className="panel-body">
            <div className="section-title">{d.tryOne}</div>
            {d.examples.map((e) => (
              <Link key={e} href={`${L("/stack")}?q=${encodeURIComponent(e)}`} className="row">
                <span className="ico ico-cmd">✦</span>
                <span className="row-main"><span className="row-name" style={{ whiteSpace: "normal" }}>{e}</span></span>
                <span className="row-right"><span className="kbd">↵</span></span>
              </Link>
            ))}
          </div>
        )}

        {result && (
          <div className="panel-body">
            {result.needs.length === 0 && result.more.length === 0 && (
              <div className="empty">{d.nothing1}<b>“{query}”</b>{d.nothing2}</div>
            )}
            {result.needs.map((n) => {
              const c = catL(getCategory(n.category), lang);
              return (
                <div key={n.id} className="need">
                  <div className="section-title">
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                      <span className="swatch" style={{ background: c.color }} /> {needLabel(lang, n.id, n.label)}
                    </span>
                    <Link href={L(`/c/${c.slug}`)}>{c.name} →</Link>
                  </div>
                  {n.picks.map((x, i) => (
                    <Link key={x.id} href={L(`/r/${x.owner}/${x.name}`)} className={`row${i === 0 ? " sel" : ""}`}>
                      <Avatar src={x.avatar} alt="" />
                      <span className="row-main">
                        <span className="row-name">{x.name}</span>
                        <span className="row-sub">{x.description}</span>
                      </span>
                      <span className="row-right">
                        {i === 0 && <span className="kbd kbd-accent hide-sm">{d.bestFit}</span>}
                        <span className="kbd">★ {fmtStars(x.stars)}</span>
                      </span>
                    </Link>
                  ))}
                </div>
              );
            })}
            {result.more.length > 0 && (
              <div className="need">
                <div className="section-title">{d.also}</div>
                {result.more.map((x) => (
                  <Link key={x.id} href={L(`/r/${x.owner}/${x.name}`)} className="row">
                    <Avatar src={x.avatar} alt="" />
                    <span className="row-main"><span className="row-name">{x.name}</span><span className="row-sub">{x.description}</span></span>
                    <span className="row-right"><CatIcon color={getCategory(x.category).color} glyph={getCategory(x.category).glyph} /></span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="actionbar">
          <span className="left">{result ? d.needs(result.needs.length) : d.one}</span>
          {result && (
            <span className="right">
              <CopyButton className="act" text={stackMd(result)} label={d.copyMd} msg={d.copied} />
              <span className="sep hide-sm" />
              <a className="act hide-sm" href={`/api/stack?q=${encodeURIComponent(query)}&format=md`}>API <span className="kbd">.md</span></a>
            </span>
          )}
        </div>
      </section>

      <section className="panel stack-gap">
        <div className="panel-pad">
          <h2 className="h" style={{ marginBottom: 8 }}>{d.letAi}</h2>
          <p className="muted" style={{ margin: "0 0 10px" }}>{d.letAiSub}</p>
          <div className="code code-wrap" style={{ paddingRight: 70 }}>
            GET {SITE.url}/api/stack?q=<span className="a">{"{your project}"}</span>&amp;format=md
            <CopyButton text={`${SITE.url}/api/stack?q=&format=md`} />
          </div>
        </div>
      </section>
    </main>
  );
}
