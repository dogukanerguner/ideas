import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import RepoRow from "@/components/RepoRow";
import { JsonLd } from "@/components/ui";
import { popularTags, tagIndex } from "@/lib/data";
import { alternates, isLang, lhref, t, social } from "@/lib/i18n";
import { SITE } from "@/lib/site";

type P = PageProps<"/[lang]/t/[tag]">;
export const dynamicParams = false;

export function generateStaticParams() {
  return popularTags(3).map((tg) => ({ tag: tg.tag }));
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang, tag } = await params;
  const items = tagIndex().get(decodeURIComponent(tag)) ?? [];
  if (!items.length || !isLang(lang)) return {};
  const d = t(lang).tag;
  const title = d.metaTitle(items.length, tag);
  const description = d.metaDesc(tag, items.slice(0, 5).map((r) => r.name).join(", "));
  return {
    title,
    description,
    alternates: alternates(lang, `/t/${tag}`, { "text/markdown": `/t/${tag}.md` }),
    ...(items.length < 5 ? { robots: { index: false, follow: true } } : {}), // thin tag page: kept for people, left out of the index and the sitemap
    ...social(lang, `/t/${tag}`, `${title} · AIRepo`, description),
  };
}

export default async function TagPage({ params }: P) {
  const { lang, tag: raw } = await params;
  if (!isLang(lang)) notFound();
  const tag = decodeURIComponent(raw);
  const items = tagIndex().get(tag);
  if (!items || items.length < 3) notFound();
  const d = t(lang);
  const L = (p: string) => lhref(lang, p);
  return (
    <main className="wrap wrap-wide">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            { "@type": "CollectionPage", name: d.tag.collection(tag), inLanguage: lang, url: `${SITE.url}${L(`/t/${tag}`)}`, mainEntity: { "@type": "ItemList", numberOfItems: items.length, itemListElement: items.slice(0, 50).map((r, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE.url}${L(`/r/${r.owner}/${r.name}`)}`, name: r.fullName })) } },
            {
              "@type": "BreadcrumbList", itemListElement: [
                { "@type": "ListItem", position: 1, name: d.crumbs.home, item: `${SITE.url}${L("/")}` },
                { "@type": "ListItem", position: 2, name: d.crumbs.tags, item: `${SITE.url}${L("/t")}` },
                { "@type": "ListItem", position: 3, name: `#${tag}`, item: `${SITE.url}${L(`/t/${tag}`)}` },
              ],
            },
          ],
        }}
      />
      <nav className="crumbs"><Link href={L("/")}>{d.crumbs.home}</Link> <span>/</span> <Link href={L("/t")}>{d.crumbs.tags}</Link> <span>/</span> <span>#{tag}</span></nav>
      <section className="panel">
        <div className="panel-head"><span className="ico ico-cmd">#</span><div style={{ flex: 1 }}><h1>#{tag}</h1><div className="sub">{d.tag.sub(tag)}</div></div><span className="kbd">{items.length}</span></div>
        <div className="panel-body">{items.map((r, i) => <RepoRow key={r.id} r={r} rank={i + 1} lang={lang} />)}</div>
        <div className="actionbar"><span className="left">{d.nav.machine}</span><span className="right"><a className="act" href={`/t/${tag}.md`}>Markdown <span className="kbd">.md</span></a></span></div>
      </section>
    </main>
  );
}
