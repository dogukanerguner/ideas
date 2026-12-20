import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar, JsonLd } from "@/components/ui";
import { alternates, isLang, lhref, num, t, type Lang, social } from "@/lib/i18n";
import { SITE } from "@/lib/site";
import { facts } from "@/lib/trend";
import { dayHref, dayLabel, dayNeighbours, trendDay, trendDays, type DayItem } from "@/lib/trend-days";

type P = PageProps<"/[lang]/trending/[date]">;
export const dynamicParams = false;

export function generateStaticParams() {
  return trendDays().map((date) => ({ date }));
}

const COPY = {
  en: {
    crumb: "Trending",
    archive: "Archive",
    title: (d: string) => `Trending AI repos on GitHub on ${d} — AIRepo Radar`,
    h1: (d: string) => `Trending AI repos on ${d}`,
    desc: (d: string, top: string) => `The open-source AI repositories gaining GitHub stars fastest on ${d}, ranked by measured star velocity: ${top}. A daily snapshot of AIRepo Radar.`,
    lead: (d: string, x: DayItem, f: string, n: number) => `On ${d}, ${x.fullName} topped AIRepo Radar${f ? ` (${f})` : ""}. These are the ${n} open-source AI repos that were gaining stars fastest that day, as published by the radar. Star counts are from that day.`,
    prev: "Previous day",
    next: "Next day",
    today: "Today's list",
    note: "Snapshot published by AIRepo Radar that day. Figures were measured then (GitHub Trending, Hacker News, AIRepo's daily star snapshots) and are not updated.",
  },
  tr: {
    crumb: "Yükselenler",
    archive: "Arşiv",
    title: (d: string) => `${d} tarihinde GitHub'da yükselen yapay zekâ repoları — AIRepo Radar`,
    h1: (d: string) => `${d}: yükselen yapay zekâ repoları`,
    desc: (d: string, top: string) => `${d} tarihinde GitHub'da en hızlı yıldız toplayan açık kaynak yapay zekâ repoları, ölçülen yıldız hızına göre sıralı: ${top}. AIRepo Radar'ın günlük kaydı.`,
    lead: (d: string, x: DayItem, f: string, n: number) => `${d} tarihinde AIRepo Radar'ın zirvesinde ${x.fullName} vardı${f ? ` (${f})` : ""}. Aşağıda o gün en hızlı yıldız toplayan ${n} açık kaynak yapay zekâ reposu, radarın yayımladığı haliyle var. Yıldız sayıları o güne ait.`,
    prev: "Önceki gün",
    next: "Sonraki gün",
    today: "Bugünün listesi",
    note: "AIRepo Radar'ın o gün yayımladığı kayıt. Sayılar o gün ölçüldü (GitHub Trending, Hacker News, AIRepo'nun günlük yıldız kayıtları) ve güncellenmez.",
  },
};

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang, date } = await params;
  const day = trendDay(date);
  if (!isLang(lang) || !day?.items.length) return {};
  const c = COPY[lang];
  const d = dayLabel(lang, date, true);
  const description = c.desc(d, day.items.slice(0, 4).map((x) => x.fullName.split("/")[1]).join(", "));
  return {
    title: { absolute: c.title(d) },
    description,
    alternates: alternates(lang, `/trending/${date}`),
    ...social(lang, `/trending/${date}`, c.title(d), description),
  };
}

export default async function TrendDayPage({ params }: P) {
  const { lang: raw, date } = await params;
  if (!isLang(raw)) notFound();
  const lang: Lang = raw;
  const day = trendDay(date);
  if (!day?.items.length) notFound();
  const c = COPY[lang];
  const T = t(lang);
  const L = (p: string) => lhref(lang, p);
  const d = dayLabel(lang, date, true);
  const { prev, next } = dayNeighbours(date);
  const url = `${SITE.url}${L(`/trending/${date}`)}`;
  const abs = (x: DayItem) => { const h = dayHref(x); return h.internal ? `${SITE.url}${L(h.href)}` : h.href; };
  const items = day.items;

  return (
    <main className="wrap wrap-wide">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "CollectionPage", name: c.h1(d), url, inLanguage: lang, description: c.desc(d, items.slice(0, 4).map((x) => x.fullName).join(", ")), datePublished: day.generatedAt, dateModified: day.generatedAt,
              isPartOf: { "@id": `${SITE.url}/#website` },
              mainEntity: {
                "@type": "ItemList", itemListOrder: "https://schema.org/ItemListOrderDescending", numberOfItems: items.length,
                itemListElement: items.map((x, i) => ({
                  "@type": "ListItem", position: i + 1, url: abs(x),
                  item: { "@type": "SoftwareSourceCode", name: x.fullName, ...(x.description ? { description: x.description } : {}), codeRepository: `https://github.com/${x.fullName}`, url: abs(x), ...(x.language ? { programmingLanguage: x.language } : {}), ...(x.license ? { license: x.license } : {}), ...(x.createdAt ? { dateCreated: x.createdAt } : {}) },
                })),
              },
            },
            {
              "@type": "BreadcrumbList", itemListElement: [
                { "@type": "ListItem", position: 1, name: "AIRepo", item: `${SITE.url}${L("/")}` },
                { "@type": "ListItem", position: 2, name: c.crumb, item: `${SITE.url}${L("/trending")}` },
                { "@type": "ListItem", position: 3, name: c.archive, item: `${SITE.url}${L("/trending/archive")}` },
                { "@type": "ListItem", position: 4, name: date, item: url },
              ],
            },
          ],
        }}
      />
      <nav className="crumbs"><Link href={L("/")}>{T.crumbs.home}</Link> <span>/</span> <Link href={L("/trending")}>{c.crumb}</Link> <span>/</span> <Link href={L("/trending/archive")}>{c.archive}</Link> <span>/</span> <span>{date}</span></nav>
      <section className="panel">
        <div className="panel-head">
          <div style={{ flex: 1 }}>
            <h1>{c.h1(d)}</h1>
            <div className="sub"><time dateTime={day.generatedAt}>{day.generatedAt.slice(0, 16).replace("T", " ")} UTC</time></div>
          </div>
          <span className="kbd kbd-accent">{items.length}</span>
        </div>
        <div className="panel-pad" style={{ borderBottom: "1px solid var(--line-soft)" }}>
          <p className="prose" style={{ margin: 0 }}>{c.lead(d, items[0], facts(items[0], lang)[0] ?? "", items.length)}</p>
        </div>
        <div className="panel-body">
          <ol style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {items.map((x, i) => {
              const [owner, name] = x.fullName.split("/");
              const h = dayHref(x);
              const inner = (
                <>
                  <Avatar src={`https://avatars.githubusercontent.com/${owner}`} alt={T.repo.avatar(owner)} />
                  <span className="row-main row-stack">
                    <span className="row-name">{name} <span style={{ color: "var(--text-3)", fontWeight: 400 }}>· {owner}</span></span>
                    <span className="row-sub" style={{ whiteSpace: "normal", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>{x.description}</span>
                    <span className="mono" style={{ fontSize: 11.5, color: "var(--good)" }}>{facts(x, lang).join(" · ")}</span>
                  </span>
                  <span className="row-right">
                    <span className="hide-sm mono">#{i + 1}</span>
                    <span className="kbd">★ {num(lang, x.stars)}</span>
                  </span>
                </>
              );
              return <li key={x.id}>{h.internal ? <Link href={L(h.href)} className="row">{inner}</Link> : <a href={h.href} className="row" rel="noopener" target="_blank">{inner}</a>}</li>;
            })}
          </ol>
        </div>
        <div className="panel-pad" style={{ borderTop: "1px solid var(--line-soft)" }}>
          <p className="prose" style={{ margin: 0, fontSize: 13 }}>{c.note}</p>
        </div>
        <div className="actionbar">
          <span className="left">{prev ? <Link className="act" href={L(`/trending/${prev}`)} rel="prev">← {c.prev} · {dayLabel(lang, prev)}</Link> : null}</span>
          <span className="right">{next ? <Link className="act" href={L(`/trending/${next}`)} rel="next">{c.next} · {dayLabel(lang, next)} →</Link> : <Link className="act" href={L("/trending")}>{c.today} →</Link>}</span>
        </div>
      </section>
    </main>
  );
}
