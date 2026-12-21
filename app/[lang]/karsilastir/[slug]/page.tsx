import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { Avatar, JsonLd } from "@/components/ui";
import { ago, hasAlternativesPage } from "@/lib/data";
import { comparePath, compareFaq, compareShort, compareTitle, comparison, comparisons, guidePath, licTr, summary, type Compare, type Side } from "@/lib/compare";
import { lhref, metaText, num, social } from "@/lib/i18n";
import { SITE } from "@/lib/site";
import { videoLd, videoThumb, videoUrl } from "@/lib/videos";

type P = PageProps<"/[lang]/karsilastir/[slug]">;

export const dynamicParams = false;

/** Turkish only (like /tr/kurulum and /tr/en-iyi): English visits 404. */
export function generateStaticParams() {
  return comparisons().map((c) => ({ slug: c.slug }));
}

const load = (lang: string, slug: string): Compare | undefined => (lang === "tr" ? comparison(slug) : undefined);
const rp = (s: Side) => lhref("tr", `/r/${s.r.owner}/${s.r.name}`);

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang, slug } = await params;
  const c = load(lang, slug);
  if (!c) return {};
  const path = comparePath(c);
  const title = `${c.a.r.name} vs ${c.b.r.name} (${new Date().getFullYear()}): yıldız, lisans ve kurulum karşılaştırması`;
  const description = metaText(`${c.a.r.name} ve ${c.b.r.name} karşılaştırması: GitHub yıldızı, lisans, dil, son güncelleme ve Türkçe kurulum rehberleri yan yana. ${summary(c)[0]}`, 158);
  return {
    title,
    description,
    keywords: c.keywords,
    alternates: { canonical: lhref("tr", path), languages: { tr: lhref("tr", path) } },
    ...social("tr", path, `${compareShort(c)} · AIRepo`, description),
  };
}

function Head({ s }: { s: Side }) {
  return (
    <div style={{ display: "flex", gap: 10, alignItems: "center", minWidth: 0 }}>
      <Avatar src={s.r.avatar} alt={`${s.r.owner} avatarı`} />
      <div style={{ minWidth: 0 }}>
        <Link href={rp(s)} style={{ fontWeight: 600 }}>{s.r.name}</Link>
        <div className="muted" style={{ fontSize: 12 }}>{s.r.fullName}</div>
      </div>
    </div>
  );
}

export default async function ComparePage({ params }: P) {
  const { lang, slug } = await params;
  const c = load(lang, slug);
  if (!c) notFound();
  const { a, b } = c;
  const url = `${SITE.url}${lhref("tr", comparePath(c))}`;
  const qa = compareFaq(c);
  const sum = summary(c);
  const rows: [string, (s: Side) => ReactNode][] = [
    ["GitHub yıldızı", (s) => `★ ${num("tr", s.r.stars)}`],
    ["Lisans (GitHub)", (s) => licTr(s.r.license)],
    ["Ana dil", (s) => s.r.language ?? "—"],
    ["Son güncelleme", (s) => ago(s.r.pushedAt, "tr")],
    ["Açıklama (GitHub)", (s) => s.r.description],
    ["Türkçe kurulum", (s) => (s.guide ? <Link href={lhref("tr", guidePath(s.guide))}>📋 {s.guide.tool} kurulum rehberi →</Link> : s.video ? <a href={videoUrl(s.video)} target="_blank" rel="noopener">▶ Kurulum videosu</a> : "—")],
    ["Alternatifler", (s) => (hasAlternativesPage(s.r) ? <Link href={lhref("tr", `/alternatives/${s.r.owner}/${s.r.name}`)}>{s.r.name} alternatifleri →</Link> : "—")],
  ];
  const others = comparisons().filter((x) => x.slug !== c.slug);
  const vids = [a, b].filter((s) => s.video);

  return (
    <main className="wrap wrap-wide" lang="tr">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebPage",
              name: compareTitle(c),
              description: sum.join(" "),
              inLanguage: "tr",
              url,
              about: [a, b].map((s) => ({ "@type": "SoftwareSourceCode", name: s.r.name, codeRepository: s.r.url, programmingLanguage: s.r.language ?? undefined, url: `${SITE.url}${rp(s)}` })),
              mainEntity: {
                "@type": "ItemList",
                numberOfItems: 2,
                itemListElement: [a, b].map((s, i) => ({ "@type": "ListItem", position: i + 1, name: s.r.fullName, url: `${SITE.url}${rp(s)}` })),
              },
            },
            ...vids.map((s) => videoLd(s.video!)),
            { "@type": "FAQPage", inLanguage: "tr", mainEntity: qa.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "AIRepo", item: `${SITE.url}/tr` },
                { "@type": "ListItem", position: 2, name: "Karşılaştırmalar", item: `${SITE.url}/tr/karsilastir` },
                { "@type": "ListItem", position: 3, name: compareShort(c), item: url },
              ],
            },
          ],
        }}
      />
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/tr">Ana sayfa</Link> <span>/</span> <Link href="/tr/karsilastir">Karşılaştırmalar</Link> <span>/</span> <span style={{ color: "var(--text-2)" }}>{compareShort(c)}</span>
      </nav>
      <article className="panel">
        <header className="panel-pad">
          <h1 style={{ margin: 0 }}>{compareTitle(c)}</h1>
          <ul className="prose" style={{ margin: "10px 0 0", paddingLeft: 18 }}>
            {sum.map((s) => <li key={s}>{s}</li>)}
          </ul>
        </header>
        <div className="panel-pad" style={{ borderTop: "1px solid var(--line-soft)", overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
            <thead>
              <tr>
                <th style={{ textAlign: "left", width: "18%" }}></th>
                <th style={{ textAlign: "left", padding: "6px 8px" }}><Head s={a} /></th>
                <th style={{ textAlign: "left", padding: "6px 8px" }}><Head s={b} /></th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, f]) => (
                <tr key={label} style={{ borderTop: "1px solid var(--line-soft)" }}>
                  <th scope="row" className="muted" style={{ textAlign: "left", fontWeight: 500, padding: "8px 8px 8px 0", verticalAlign: "top" }}>{label}</th>
                  <td style={{ padding: 8, verticalAlign: "top" }}>{f(a)}</td>
                  <td style={{ padding: 8, verticalAlign: "top" }}>{f(b)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {vids.length > 0 && (
          <div className="panel-pad" style={{ borderTop: "1px solid var(--line-soft)" }}>
            <h2 className="h" style={{ marginBottom: 8 }}>Kurulum videoları</h2>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
              {vids.map((s) => (
                <a key={s.r.id} href={videoUrl(s.video!)} target="_blank" rel="noopener" style={{ display: "flex", gap: 12, alignItems: "center", textDecoration: "none", maxWidth: 420 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={videoThumb(s.video!)} alt="" width={160} height={90} loading="lazy" style={{ borderRadius: 8, objectFit: "cover", flexShrink: 0 }} />
                  <span>
                    <span style={{ display: "block", color: "var(--text)" }}>▶ {s.video!.title}</span>
                    <span className="muted" style={{ fontSize: 12 }}>AIRepo YouTube kanalı · Türkçe</span>
                  </span>
                </a>
              ))}
            </div>
          </div>
        )}
        <p className="muted panel-pad" style={{ fontSize: 12, margin: 0, borderTop: "1px solid var(--line-soft)" }}>
          Yıldız, lisans, dil ve açıklamalar GitHub&apos;dan alınır ve AIRepo kataloğu her gün yenilenir. Açıklamalar projelerin kendi (İngilizce) GitHub açıklamalarıdır; bu sayfa özellik karşılaştırması yapmaz.
        </p>
      </article>
      <section className="panel stack-gap faq">
        <div className="panel-body">
          {qa.map((f) => (<details key={f.q} open><summary>{f.q}</summary><p>{f.a}</p></details>))}
        </div>
      </section>
      {others.length > 0 && (
        <section className="panel stack-gap">
          <div className="panel-pad">
            <h2 className="h" style={{ marginBottom: 8 }}>Diğer karşılaştırmalar</h2>
            <div className="chips">
              {others.map((o) => <Link key={o.slug} href={lhref("tr", comparePath(o))} className="chip">{compareShort(o)}</Link>)}
              <Link href="/tr/en-iyi" className="chip">En iyi listeler</Link>
              <Link href="/tr/kurulum" className="chip">Kurulum rehberleri</Link>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
