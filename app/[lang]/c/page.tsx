import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CatIcon, JsonLd } from "@/components/ui";
import { categoryCounts, reposInCategory } from "@/lib/data";
import { alternates, catL, isLang, lhref, t, social } from "@/lib/i18n";
import { SITE } from "@/lib/site";
import { getCategory } from "@/lib/taxonomy";

export async function generateMetadata({ params }: PageProps<"/[lang]/c">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const d = t(lang).cats;
  return { title: d.metaTitle, description: d.metaDesc, alternates: alternates(lang, "/c"), ...social(lang, "/c", `${d.metaTitle} · AIRepo`, d.metaDesc) };
}

export default async function Categories({ params }: PageProps<"/[lang]/c">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const d = t(lang);
  const L = (p: string) => lhref(lang, p);
  const counts = categoryCounts().filter((c) => c.count);
  return (
    <main className="wrap wrap-wide">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", name: d.cats.listName, inLanguage: lang, itemListElement: counts.map((c, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE.url}${L(`/c/${c.slug}`)}`, name: catL(getCategory(c.slug), lang).name })) }} />
      <nav className="crumbs"><Link href={L("/")}>{d.crumbs.home}</Link> <span>/</span> <span>{d.crumbs.categories}</span></nav>
      <section className="panel">
        <div className="panel-head">
          <span className="ico ico-cmd">▦</span>
          <div><h1>{d.cats.h1}</h1><div className="sub">{d.cats.sub(counts.length)}</div></div>
        </div>
        <div className="panel-body">
          {counts.map(({ slug, count }) => {
            const c = catL(getCategory(slug), lang);
            const top = reposInCategory(slug).slice(0, 3).map((r) => r.name).join(", ");
            return (
              <Link key={slug} href={L(`/c/${slug}`)} className="row">
                <CatIcon color={c.color} glyph={c.glyph} />
                <span className="row-main"><span className="row-name">{c.name}</span><span className="row-sub">{top}</span></span>
                <span className="row-right"><span className="kbd">{count}</span></span>
              </Link>
            );
          })}
        </div>
      </section>
    </main>
  );
}
