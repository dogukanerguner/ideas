import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/ui";
import { comparePath, compareShort, comparisons } from "@/lib/compare";
import { lhref, num, social } from "@/lib/i18n";
import { SITE } from "@/lib/site";

type P = PageProps<"/[lang]/karsilastir">;

const TITLE = "Yapay zekâ araçları karşılaştırması: X vs Y (Türkçe)";
const DESC = "Dify vs Langflow, Ollama vs llama.cpp, n8n vs Activepieces, OpenCode vs Codex ve daha fazlası: GitHub yıldızı, lisans, dil, son güncelleme ve Türkçe kurulum rehberleri yan yana.";

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang } = await params;
  if (lang !== "tr") return {};
  return {
    title: TITLE,
    description: DESC,
    alternates: { canonical: "/tr/karsilastir", languages: { tr: "/tr/karsilastir" } },
    ...social("tr", "/karsilastir", `${TITLE} · AIRepo`, DESC),
  };
}

export default async function CompareIndex({ params }: P) {
  const { lang } = await params;
  if (lang !== "tr") notFound();
  const list = comparisons();
  return (
    <main className="wrap wrap-wide" lang="tr">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: TITLE,
          description: DESC,
          inLanguage: "tr",
          url: `${SITE.url}/tr/karsilastir`,
          mainEntity: {
            "@type": "ItemList",
            numberOfItems: list.length,
            itemListElement: list.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: compareShort(c), url: `${SITE.url}${lhref("tr", comparePath(c))}` })),
          },
        }}
      />
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/tr">Ana sayfa</Link> <span>/</span> <span style={{ color: "var(--text-2)" }}>Karşılaştırmalar</span>
      </nav>
      <article className="panel">
        <header className="panel-pad">
          <h1 style={{ margin: 0 }}>{TITLE}</h1>
          <p className="prose" style={{ margin: "8px 0 0" }}>{DESC}</p>
        </header>
        <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {list.map((c) => (
            <li key={c.slug} style={{ borderTop: "1px solid var(--line-soft)" }}>
              <Link href={lhref("tr", comparePath(c))} className="panel-pad" style={{ display: "block", textDecoration: "none" }}>
                <span style={{ display: "block", color: "var(--text)", fontWeight: 600 }}>{compareShort(c)}</span>
                <span className="muted" style={{ fontSize: 13 }}>
                  {c.a.r.fullName} ★ {num("tr", c.a.r.stars)} · {c.b.r.fullName} ★ {num("tr", c.b.r.stars)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </article>
      <section className="panel stack-gap">
        <div className="panel-pad chips">
          <Link href="/tr/en-iyi" className="chip">En iyi listeler</Link>
          <Link href="/tr/kurulum" className="chip">Kurulum rehberleri</Link>
        </div>
      </section>
    </main>
  );
}
