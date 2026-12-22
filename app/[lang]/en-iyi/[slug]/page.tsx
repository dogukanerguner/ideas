import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar, JsonLd } from "@/components/ui";
import { ago } from "@/lib/data";
import { guidePath } from "@/lib/guides";
import { lhref, metaText, num, social } from "@/lib/i18n";
import { isOsiLicense, liveRoundups, roundup, roundupItems, roundupPath, type Item, type Roundup } from "@/lib/roundups";
import { SITE } from "@/lib/site";
import { comparePath, compareShort, comparisonsWithin } from "@/lib/compare";

type P = PageProps<"/[lang]/en-iyi/[slug]">;

export const dynamicParams = false;

/** Turkish only (like /tr/kurulum): English visits 404. */
export function generateStaticParams() {
  return liveRoundups().map((u) => ({ slug: u.slug }));
}

function load(lang: string, slug: string): Roundup | undefined {
  if (lang !== "tr") return undefined;
  const u = roundup(slug);
  return u && liveRoundups().includes(u) ? u : undefined;
}

const lic = (l: string | null) => (l ? (l === "Other" ? "Diğer (LICENSE dosyasına bak)" : l) : "belirtilmemiş");

/** questions answered only from catalog data */
function faq(u: Roundup, items: Item[]) {
  const top = items.slice(0, 3).map((x) => `${x.r.fullName} (★ ${num("tr", x.r.stars)})`).join(", ");
  const osi = items.filter((x) => isOsiLicense(x.r.license)).map((x) => `${x.r.name} (${x.r.license})`);
  const vids = items.filter((x) => x.guide?.video);
  return [
    { q: `${u.short}: en popülerleri hangileri?`, a: `GitHub yıldız sayısına göre ilk üç: ${top}. Tam liste bu sayfada.` },
    ...(osi.length ? [{ q: "Hangilerinin lisansı açık kaynak?", a: `GitHub'ın bildirdiği lisansa göre: ${osi.join(", ")}. Diğerlerinin lisans koşulları için deponun LICENSE dosyasına bak.` }] : []),
    ...(u.faq ?? []),
    ...(vids.length ? [{ q: "Türkçe kurulum videosu olanlar hangileri?", a: `${vids.map((x) => x.guide!.tool).join(", ")}: her birinin adım adım Türkçe kurulum rehberi ve videosu AIRepo'da var.` }] : []),
    { q: "Bu liste nasıl hazırlandı?", a: "Araçlar AIRepo kataloğundan seçildi; yıldız, lisans, açıklama ve son güncelleme bilgisi GitHub'dan alınıyor ve katalog her gün yenileniyor. Sıralama yıldız sayısına göre." },
  ];
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang, slug } = await params;
  const u = load(lang, slug);
  if (!u) return {};
  const path = roundupPath(u);
  const year = new Date().getFullYear();
  const title = `${u.title} (${year})`;
  const description = metaText(`${u.description} ${roundupItems(u).slice(0, 4).map((x) => x.r.name).join(", ")}…`, 155);
  return {
    title,
    description,
    keywords: u.keywords,
    alternates: { canonical: lhref("tr", path), languages: { tr: lhref("tr", path) } },
    ...social("tr", path, `${title} · AIRepo`, description),
  };
}

export default async function RoundupPage({ params }: P) {
  const { lang, slug } = await params;
  const u = load(lang, slug);
  if (!u) notFound();
  const items = roundupItems(u);
  const qa = faq(u, items);
  const url = `${SITE.url}${lhref("tr", roundupPath(u))}`;
  const others = liveRoundups().filter((x) => x.slug !== u.slug);

  return (
    <main className="wrap wrap-wide" lang="tr">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "CollectionPage",
              name: u.title,
              description: u.description,
              inLanguage: "tr",
              url,
              mainEntity: {
                "@type": "ItemList",
                name: u.title,
                itemListOrder: "https://schema.org/ItemListOrderDescending",
                numberOfItems: items.length,
                itemListElement: items.map((x, i) => ({
                  "@type": "ListItem",
                  position: i + 1,
                  url: `${SITE.url}${lhref("tr", `/r/${x.r.owner}/${x.r.name}`)}`,
                  name: x.r.fullName,
                })),
              },
            },
            { "@type": "FAQPage", inLanguage: "tr", mainEntity: qa.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "AIRepo", item: `${SITE.url}/tr` },
                { "@type": "ListItem", position: 2, name: "En iyi listeler", item: `${SITE.url}/tr/en-iyi` },
                { "@type": "ListItem", position: 3, name: u.short, item: url },
              ],
            },
          ],
        }}
      />
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/tr">Ana sayfa</Link> <span>/</span> <Link href="/tr/en-iyi">En iyi listeler</Link> <span>/</span> <span style={{ color: "var(--text-2)" }}>{u.short}</span>
      </nav>
      <article className="panel">
        <header className="panel-pad">
          <h1 style={{ margin: 0 }}>{u.title}</h1>
          {u.intro.map((p, i) => <p key={i} className="prose" style={{ margin: "10px 0 0" }}>{p}</p>)}
        </header>
        <ol style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {items.map((x, i) => (
            <li key={x.r.id} className="panel-pad" style={{ borderTop: "1px solid var(--line-soft)", display: "flex", gap: 14, alignItems: "flex-start" }}>
              <span className="kbd" style={{ flexShrink: 0, minWidth: 28, textAlign: "center" }}>{i + 1}</span>
              <Avatar src={x.r.avatar} alt={`${x.r.owner} avatarı`} />
              <div style={{ minWidth: 0, flex: 1 }}>
                <h2 style={{ margin: 0, fontSize: 17 }}>
                  <Link href={lhref("tr", `/r/${x.r.owner}/${x.r.name}`)}>{x.r.name}</Link>{" "}
                  <span className="muted" style={{ fontSize: 13, fontWeight: 400 }}>{x.r.fullName}</span>
                </h2>
                <p className="prose" style={{ margin: "4px 0 6px" }}>{x.r.description}</p>
                <div className="chips">
                  <span className="kbd">★ {num("tr", x.r.stars)}</span>
                  <span className="kbd">Lisans: {lic(x.r.license)}</span>
                  {x.r.language && <span className="kbd">{x.r.language}</span>}
                  <span className="kbd">Son güncelleme: {ago(x.r.pushedAt, "tr")}</span>
                </div>
                {x.guide && (
                  <p style={{ margin: "8px 0 0" }}>
                    <Link href={lhref("tr", guidePath(x.guide))}>📋 {x.guide.tool} kurulumu: {x.guide.video ? "Türkçe video ve adım adım komutlar" : "adım adım Türkçe rehber"} →</Link>
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
        <p className="muted panel-pad" style={{ fontSize: 12, margin: 0, borderTop: "1px solid var(--line-soft)" }}>
          Yıldız, lisans ve açıklamalar GitHub&apos;dan alınır; açıklamalar projelerin kendi (İngilizce) GitHub açıklamalarıdır. Liste her gün yenilenen AIRepo kataloğundan üretilir.
        </p>
      </article>
      <section className="panel stack-gap faq">
        <div className="panel-body">
          {qa.map((f) => (<details key={f.q} open><summary>{f.q}</summary><p>{f.a}</p></details>))}
        </div>
      </section>
      {comparisonsWithin(u.ids).length > 0 && (
        <section className="panel stack-gap">
          <div className="panel-pad">
            <h2 className="h" style={{ marginBottom: 8 }}>Karşılaştırmalar</h2>
            <div className="chips">
              {comparisonsWithin(u.ids).map((x) => <Link key={x.slug} href={lhref("tr", comparePath(x))} className="chip">⚖️ {compareShort(x)}</Link>)}
            </div>
          </div>
        </section>
      )}
      {others.length > 0 && (
        <section className="panel stack-gap">
          <div className="panel-pad">
            <h2 className="h" style={{ marginBottom: 8 }}>Diğer listeler</h2>
            <div className="chips">
              {others.map((o) => <Link key={o.slug} href={lhref("tr", roundupPath(o))} className="chip">{o.short}</Link>)}
              <Link href="/tr/kurulum" className="chip">Kurulum rehberleri</Link>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
