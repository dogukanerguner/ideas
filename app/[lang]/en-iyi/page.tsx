import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/ui";
import { lhref, social } from "@/lib/i18n";
import { liveRoundups, roundupItems, roundupPath } from "@/lib/roundups";
import { SITE } from "@/lib/site";

type P = PageProps<"/[lang]/en-iyi">;

const TITLE = "En iyi açık kaynak yapay zekâ araçları: Türkçe listeler";
const DESC = "Kodlama ajanları, Claude Code alternatifleri, yerel LLM araçları, n8n alternatifleri ve Claude Code skill'leri: GitHub yıldızına göre sıralı, lisans ve Türkçe kurulum rehberiyle.";

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang } = await params;
  if (lang !== "tr") return {};
  return {
    title: TITLE,
    description: DESC,
    alternates: { canonical: "/tr/en-iyi", languages: { tr: "/tr/en-iyi" } },
    ...social("tr", "/en-iyi", `${TITLE} · AIRepo`, DESC),
  };
}

export default async function RoundupIndex({ params }: P) {
  const { lang } = await params;
  if (lang !== "tr") notFound();
  const list = liveRoundups();
  return (
    <main className="wrap wrap-wide" lang="tr">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: TITLE,
          description: DESC,
          inLanguage: "tr",
          url: `${SITE.url}/tr/en-iyi`,
          mainEntity: {
            "@type": "ItemList",
            itemListElement: list.map((u, i) => ({ "@type": "ListItem", position: i + 1, name: u.title, url: `${SITE.url}${lhref("tr", roundupPath(u))}` })),
          },
        }}
      />
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/tr">Ana sayfa</Link> <span>/</span> <span style={{ color: "var(--text-2)" }}>En iyi listeler</span>
      </nav>
      <article className="panel">
        <header className="panel-pad">
          <h1 style={{ margin: 0 }}>{TITLE}</h1>
          <p className="prose" style={{ margin: "8px 0 0" }}>{DESC}</p>
        </header>
        <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {list.map((u) => (
            <li key={u.slug} style={{ borderTop: "1px solid var(--line-soft)" }}>
              <Link href={lhref("tr", roundupPath(u))} className="panel-pad" style={{ display: "block", textDecoration: "none" }}>
                <span style={{ display: "block", color: "var(--text)", fontWeight: 600 }}>{u.title}</span>
                <span className="muted" style={{ fontSize: 13 }}>{roundupItems(u).slice(0, 5).map((x) => x.r.name).join(" · ")}</span>
              </Link>
            </li>
          ))}
        </ul>
      </article>
      <section className="panel stack-gap">
        <div className="panel-pad chips">
          <Link href="/tr/karsilastir" className="chip">⚖️ X vs Y karşılaştırmaları</Link>
          <Link href="/tr/kurulum" className="chip">Kurulum rehberleri</Link>
        </div>
      </section>
    </main>
  );
}
