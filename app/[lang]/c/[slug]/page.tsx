import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import RepoRow from "@/components/RepoRow";
import { CatIcon, JsonLd } from "@/components/ui";
import { categoryCounts, fmtStars, hasTagPage, reposInCategory } from "@/lib/data";
import { alternates, catL, isLang, lhref, t, social } from "@/lib/i18n";
import { SITE } from "@/lib/site";
import { CATEGORY_MAP } from "@/lib/taxonomy";
import { roundupPath, roundupsFor } from "@/lib/roundups";
import { guidePath, guides } from "@/lib/guides";

type P = PageProps<"/[lang]/c/[slug]">;
export const dynamicParams = false;

export function generateStaticParams() {
  return categoryCounts().filter((c) => c.count).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang, slug } = await params;
  const base = CATEGORY_MAP[slug];
  if (!base || !isLang(lang)) return {};
  const c = catL(base, lang);
  const d = t(lang).cat;
  const items = reposInCategory(slug);
  const title = d.metaTitle(c.name, new Date().getFullYear(), items.length);
  const description = d.metaDesc(c.blurb, items.slice(0, 4).map((r) => r.name).join(", "));
  return {
    title,
    description,
    alternates: alternates(lang, `/c/${slug}`, { "text/markdown": `/c/${slug}.md` }),
    ...social(lang, `/c/${slug}`, `${title} · AIRepo`, description, { url: lang === "tr" ? `/og/c/${slug}/tr` : `/og/c/${slug}`, alt: c.name }),
  };
}

export default async function CategoryPage({ params }: P) {
  const { lang, slug } = await params;
  const base = CATEGORY_MAP[slug];
  if (!base || !isLang(lang)) notFound();
  const c = catL(base, lang);
  const T = t(lang);
  const d = T.cat;
  const L = (p: string) => lhref(lang, p);
  const items = reposInCategory(slug);
  const primary = items.filter((r) => r.category === slug);
  const secondary = items.filter((r) => r.category !== slug);
  const tagCount = new Map<string, number>();
  for (const r of items) for (const tg of r.tags) tagCount.set(tg, (tagCount.get(tg) ?? 0) + 1);
  const topTags = [...tagCount.entries()].filter(([tg, n]) => n >= 2 && hasTagPage(tg)).sort((a, b) => b[1] - a[1]).slice(0, 16);
  const faq = [
    { q: d.faqBest(c.name), a: d.faqBestA(c.name, primary.slice(0, 5).map((r) => `${r.fullName} (${fmtStars(r.stars)}★)`).join(", ")) },
    { q: d.faqWhen(c.name), a: d.useThese(c.useWhen) },
  ];
  const url = `${SITE.url}${L(`/c/${slug}`)}`;

  return (
    <main className="wrap wrap-wide">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            { "@type": "CollectionPage", name: d.collection(c.name), url, inLanguage: lang, description: c.blurb, mainEntity: { "@type": "ItemList", numberOfItems: items.length, itemListElement: items.slice(0, 50).map((r, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE.url}${L(`/r/${r.owner}/${r.name}`)}`, name: r.fullName })) } },
            { "@type": "FAQPage", inLanguage: lang, mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
            { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "AIRepo", item: `${SITE.url}${L("/")}` }, { "@type": "ListItem", position: 2, name: T.crumbs.categories, item: `${SITE.url}${L("/c")}` }, { "@type": "ListItem", position: 3, name: c.name, item: url }] },
          ],
        }}
      />
      <nav className="crumbs"><Link href={L("/")}>{T.crumbs.home}</Link> <span>/</span> <Link href={L("/c")}>{T.crumbs.categories}</Link> <span>/</span> <span>{c.name}</span></nav>
      <section className="panel">
        <div className="panel-head">
          <CatIcon color={c.color} glyph={c.glyph} lg />
          <div style={{ flex: 1 }}>
            <h1>{c.name}</h1>
            <div className="sub">{c.blurb}</div>
          </div>
          <span className="kbd">{items.length}</span>
        </div>
        <div className="panel-pad" style={{ borderBottom: "1px solid var(--line-soft)" }}>
          <p className="prose" style={{ margin: 0 }}>{d.useThese(c.useWhen)}</p>
          {lang === "tr" && roundupsFor(slug).length > 0 && (
            <p className="prose" style={{ margin: "10px 0 0" }}>
              <b>Türkçe listeler:</b>{" "}
              {roundupsFor(slug).map((u, i) => <span key={u.slug}>{i > 0 && " · "}<Link href={L(roundupPath(u))}>{u.title}</Link></span>)}
            </p>
          )}
          {lang === "tr" && guides().some((g) => g.r.category === slug) && (
            <p className="prose" style={{ margin: "10px 0 0" }}>
              <b>Türkçe kurulum rehberleri:</b>{" "}
              {guides().filter((g) => g.r.category === slug).slice(0, 12).map((g, i) => <span key={g.key}>{i > 0 && " · "}<Link href={L(guidePath(g))}>{g.tool} kurulumu</Link></span>)}
              {" · "}<Link href={L("/kurulum")}>tüm rehberler →</Link>
            </p>
          )}
          {topTags.length > 0 && (
            <div className="chips" style={{ marginTop: 12 }}>
              {topTags.map(([tg, n]) => <Link key={tg} href={L(`/t/${tg}`)} className="chip">#{tg} <span style={{ color: "var(--text-3)" }}>{n}</span></Link>)}
            </div>
          )}
        </div>
        <div className="panel-body">
          <div className="section-title">{d.ranked}</div>
          {primary.map((r, i) => <RepoRow key={r.id} r={r} rank={i + 1} lang={lang} />)}
          {secondary.length > 0 && <div className="section-title">{d.alsoUseful}</div>}
          {secondary.map((r) => <RepoRow key={r.id} r={r} lang={lang} />)}
        </div>
        <div className="actionbar">
          <span className="left">{d.askAi}<span className="mono" style={{ color: "var(--text)" }}>{SITE.url.replace("https://", "")}/c/{slug}.md</span></span>
          <span className="right"><a className="act" href={`/c/${slug}.md`}>Markdown <span className="kbd">.md</span></a></span>
        </div>
      </section>
      <section className="panel stack-gap faq">
        <div className="panel-body">
          {faq.map((f) => (<details key={f.q} open><summary>{f.q}</summary><p>{f.a}</p></details>))}
        </div>
      </section>
    </main>
  );
}
