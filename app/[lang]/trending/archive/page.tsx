import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/ui";
import { alternates, isLang, lhref, t, type Lang, social } from "@/lib/i18n";
import { SITE } from "@/lib/site";
import { TRACKING_SINCE } from "@/lib/trend";
import { dayLabel, trendDay, trendDays } from "@/lib/trend-days";

const COPY = {
  en: {
    crumb: "Trending",
    archive: "Archive",
    title: "Trending AI repos archive — every day of AIRepo Radar",
    h1: "Trending AI repos: daily archive",
    desc: "Every daily snapshot of AIRepo Radar: which open-source AI repositories were gaining GitHub stars fastest on each day, with the figures measured that day.",
    lead: (since: string) => `AIRepo Radar publishes a ranked list of the fastest-rising open-source AI repos every morning (star tracking since ${since}). Each day is kept here exactly as it was published.`,
    top: "top",
  },
  tr: {
    crumb: "Yükselenler",
    archive: "Arşiv",
    title: "Yükselen yapay zekâ repoları arşivi: AIRepo Radar'ın her günü",
    h1: "Yükselen yapay zekâ repoları: günlük arşiv",
    desc: "AIRepo Radar'ın tüm günlük kayıtları: her gün GitHub'da en hızlı yıldız toplayan açık kaynak yapay zekâ repoları, o gün ölçülen sayılarla.",
    lead: (since: string) => `AIRepo Radar her sabah en hızlı yükselen açık kaynak yapay zekâ repolarının sıralı listesini yayımlar (yıldız takibi ${since} tarihinden beri). Her gün burada yayımlandığı haliyle saklanır.`,
    top: "zirvede",
  },
};

export async function generateMetadata({ params }: PageProps<"/[lang]/trending/archive">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const c = COPY[lang];
  return { title: { absolute: c.title }, description: c.desc, alternates: alternates(lang, "/trending/archive"), ...social(lang, "/trending/archive", c.title, c.desc) };
}

export default async function TrendArchive({ params }: PageProps<"/[lang]/trending/archive">) {
  const { lang: raw } = await params;
  if (!isLang(raw)) notFound();
  const lang: Lang = raw;
  const c = COPY[lang];
  const T = t(lang);
  const L = (p: string) => lhref(lang, p);
  const days = trendDays().map((date) => ({ date, top: trendDay(date)?.items.slice(0, 3).map((x) => x.fullName) ?? [] }));
  const url = `${SITE.url}${L("/trending/archive")}`;
  return (
    <main className="wrap wrap-wide">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            { "@type": "CollectionPage", name: c.h1, url, inLanguage: lang, description: c.desc, isPartOf: { "@id": `${SITE.url}/#website` }, mainEntity: { "@type": "ItemList", itemListOrder: "https://schema.org/ItemListOrderDescending", numberOfItems: days.length, itemListElement: days.map((d, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE.url}${L(`/trending/${d.date}`)}`, name: d.date })) } },
            { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "AIRepo", item: `${SITE.url}${L("/")}` }, { "@type": "ListItem", position: 2, name: c.crumb, item: `${SITE.url}${L("/trending")}` }, { "@type": "ListItem", position: 3, name: c.archive, item: url }] },
          ],
        }}
      />
      <nav className="crumbs"><Link href={L("/")}>{T.crumbs.home}</Link> <span>/</span> <Link href={L("/trending")}>{c.crumb}</Link> <span>/</span> <span>{c.archive}</span></nav>
      <section className="panel">
        <div className="panel-head"><div style={{ flex: 1 }}><h1>{c.h1}</h1></div><span className="kbd kbd-accent">{days.length}</span></div>
        <div className="panel-pad" style={{ borderBottom: "1px solid var(--line-soft)" }}><p className="prose" style={{ margin: 0 }}>{c.lead(TRACKING_SINCE)}</p></div>
        <div className="panel-body">
          <ol style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {days.map((d) => (
              <li key={d.date}>
                <Link href={L(`/trending/${d.date}`)} className="row">
                  <span className="row-main row-stack">
                    <span className="row-name">{dayLabel(lang, d.date, true)}</span>
                    <span className="row-sub">{c.top}: {d.top.join(", ")}</span>
                  </span>
                  <span className="row-right"><span className="kbd">{d.date}</span></span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </main>
  );
}
