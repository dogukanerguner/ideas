import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/ui";
import { guidePath, guides, guideTitle } from "@/lib/guides";
import { lhref, num, social } from "@/lib/i18n";
import { SITE } from "@/lib/site";
import { videoThumb } from "@/lib/videos";

type P = PageProps<"/[lang]/kurulum">;

const TITLE = "Yapay zekâ araçları kurulum rehberleri (Türkçe, videolu)";
const DESC = "Claude Code ve yapay zekâ ajanları için araçların Türkçe kurulum rehberleri: adım adım komutlar, gerekenler, lisans ve AIRepo'nun kurulum videosu.";

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang } = await params;
  if (lang !== "tr") return {};
  return {
    title: TITLE,
    description: DESC,
    alternates: { canonical: "/tr/kurulum", languages: { tr: "/tr/kurulum" } },
    ...social("tr", "/kurulum", `${TITLE} · AIRepo`, DESC),
  };
}

export default async function GuidesIndex({ params }: P) {
  const { lang } = await params;
  if (lang !== "tr") notFound();
  const list = guides();
  return (
    <main className="wrap wrap-wide" lang="tr">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: TITLE,
          description: DESC,
          inLanguage: "tr",
          url: `${SITE.url}/tr/kurulum`,
          mainEntity: {
            "@type": "ItemList",
            itemListElement: list.map((g, i) => ({ "@type": "ListItem", position: i + 1, name: guideTitle(g), url: `${SITE.url}${lhref("tr", guidePath(g))}` })),
          },
        }}
      />
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/tr">Ana sayfa</Link> <span>/</span> <span style={{ color: "var(--text-2)" }}>Kurulum rehberleri</span>
      </nav>
      <article className="panel">
        <header className="panel-pad">
          <h1 style={{ margin: 0 }}>{TITLE}</h1>
          <p className="prose" style={{ margin: "8px 0 0" }}>{DESC} Videosu yayında olanlar üstte; diğerlerinin videosu yayınlanınca sayfasına eklenir. Hangi aracı seçeceğine karar veremediysen <Link href="/tr/en-iyi">en iyi listelere</Link> bak.</p>
        </header>
        <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {list.map((g) => (
            <li key={g.id} style={{ borderTop: "1px solid var(--line-soft)" }}>
              <Link href={lhref("tr", guidePath(g))} className="panel-pad" style={{ display: "flex", gap: 14, alignItems: "center", textDecoration: "none" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {g.video ? (
                  <img src={videoThumb(g.video)} alt="" width={160} height={90} loading="lazy" style={{ borderRadius: 8, objectFit: "cover", flexShrink: 0 }} />
                ) : (
                  <img src={g.r.avatar} alt="" width={90} height={90} loading="lazy" style={{ borderRadius: 8, objectFit: "cover", flexShrink: 0, margin: "0 35px" }} />
                )}
                <span style={{ minWidth: 0 }}>
                  <span style={{ display: "block", color: "var(--text)", fontWeight: 600 }}>{guideTitle(g)}</span>
                  <span className="muted" style={{ fontSize: 13 }}>
                    {g.r.fullName} · ★ {num("tr", g.r.stars)}{g.video ? " · ▶ videolu" : ""}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </article>
    </main>
  );
}
