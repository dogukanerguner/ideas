import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar, JsonLd } from "@/components/ui";
import { ago, alternativesRanked, daysSince, fmtStars, getRepo, hasAlternativesPage, reposWithAlternatives, type Alt, type RepoV } from "@/lib/data";
import { alternates, catL, isLang, lhref, num, t, type Lang, social } from "@/lib/i18n";
import { SITE } from "@/lib/site";
import { getCategory } from "@/lib/taxonomy";

type P = PageProps<"/[lang]/alternatives/[owner]/[repo]">;
export const dynamicParams = false;

export function generateStaticParams() {
  return reposWithAlternatives().map((r) => ({ owner: r.owner, repo: r.name }));
}

const COPY = {
  en: {
    crumb: "Alternatives",
    title: (n: string, k: number) => `${k} open-source alternatives to ${n}`,
    desc: (n: string, cat: string, top: string) => `Open-source alternatives to ${n} in ${cat}, ranked by GitHub stars: ${top}. Compare stars, license, language and last commit.`,
    lead: (full: string, cat: string, k: number) => `${k} open-source repositories in AIRepo's ${cat} category that cover the same ground as ${full}: each shares at least two specific topic tags with it. Ranked by GitHub stars. Numbers come from the catalog snapshot and update daily.`,
    shared: "shared tags",
    pushed: "last commit",
    back: (n: string) => `← ${n} profile`,
    allCat: (c: string) => `All ${c} repos →`,
    q1: (n: string) => `What are the best open-source alternatives to ${n}?`,
    a1: (n: string, list: string) => `By GitHub stars, the top open-source alternatives to ${n} in the AIRepo catalog are ${list}.`,
    q2: (n: string) => `Which alternative to ${n} has the most GitHub stars?`,
    a2: (x: string, s: string) => `${x}, with ${s} GitHub stars.`,
    q3: (n: string) => `Which alternatives to ${n} are actively maintained?`,
    a3: (list: string) => `These had a commit in the last 30 days: ${list}.`,
    a3none: "None of the listed alternatives had a commit in the last 30 days.",
  },
  tr: {
    crumb: "Alternatifler",
    title: (n: string, k: number) => `${n} yerine kullanılabilecek ${k} açık kaynak alternatif`,
    desc: (n: string, cat: string, top: string) => `${cat} kategorisinde ${n} için açık kaynak alternatifler, GitHub yıldızına göre sıralı: ${top}. Yıldız, lisans, dil ve son commit karşılaştırması.`,
    lead: (full: string, cat: string, k: number) => `AIRepo'nun ${cat} kategorisinde ${full} ile aynı işe yarayan ${k} açık kaynak repo: her biri onunla en az iki özel konu etiketini paylaşıyor. GitHub yıldızına göre sıralı. Sayılar katalog kaydından geliyor ve her gün güncelleniyor.`,
    shared: "ortak etiketler",
    pushed: "son commit",
    back: (n: string) => `← ${n} sayfası`,
    allCat: (c: string) => `Tüm ${c} repoları →`,
    q1: (n: string) => `${n} için en iyi açık kaynak alternatifler hangileri?`,
    a1: (n: string, list: string) => `GitHub yıldızına göre AIRepo kataloğunda ${n} için öne çıkan açık kaynak alternatifler: ${list}.`,
    q2: (n: string) => `${n} alternatiflerinden hangisinin GitHub yıldızı en fazla?`,
    a2: (x: string, s: string) => `${s} GitHub yıldızıyla ${x}.`,
    q3: (n: string) => `${n} alternatiflerinden hangileri aktif olarak geliştiriliyor?`,
    a3: (list: string) => `Son 30 günde commit alanlar: ${list}.`,
    a3none: "Listelenen alternatiflerin hiçbiri son 30 günde commit almamış.",
  },
};

function load(owner: string, repo: string): { r: RepoV; alts: Alt[] } | undefined {
  const r = getRepo(owner, repo);
  if (!r || !hasAlternativesPage(r)) return undefined;
  return { r, alts: alternativesRanked(r, 10) };
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang, owner, repo } = await params;
  const x = load(owner, repo);
  if (!x || !isLang(lang)) return {};
  const c = COPY[lang];
  const cat = catL(getCategory(x.r.category), lang);
  const path = `/alternatives/${x.r.owner}/${x.r.name}`;
  const title = c.title(x.r.name, x.alts.length);
  const description = c.desc(x.r.name, cat.name, x.alts.slice(0, 4).map((a) => a.r.name).join(", "));
  return {
    title,
    description,
    alternates: alternates(lang, path),
    ...social(lang, path, `${title} · AIRepo`, description, { url: `/og/alt/${x.r.owner}/${x.r.name}${lang === "tr" ? "/tr" : ""}`, alt: title }),
  };
}

export default async function AlternativesPage({ params }: P) {
  const { lang: raw, owner, repo } = await params;
  if (!isLang(raw)) notFound();
  const lang: Lang = raw;
  const x = load(owner, repo);
  if (!x) notFound();
  const { r, alts } = x;
  const c = COPY[lang];
  const T = t(lang);
  const cat = catL(getCategory(r.category), lang);
  const L = (p: string) => lhref(lang, p);
  const path = `/alternatives/${r.owner}/${r.name}`;
  const url = `${SITE.url}${L(path)}`;
  const active = alts.filter((a) => daysSince(a.r.pushedAt) <= 30);
  const faq = [
    { q: c.q1(r.name), a: c.a1(r.name, alts.slice(0, 5).map((a) => `${a.r.fullName} (${fmtStars(a.r.stars)}★)`).join(", ")) },
    { q: c.q2(r.name), a: c.a2(alts[0].r.fullName, num(lang, alts[0].r.stars)) },
    { q: c.q3(r.name), a: active.length ? c.a3(active.map((a) => a.r.fullName).join(", ")) : c.a3none },
  ];

  return (
    <main className="wrap wrap-wide">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "CollectionPage", name: c.title(r.name, alts.length), url, inLanguage: lang,
              about: { "@id": `${SITE.url}/r/${r.owner}/${r.name}#code` },
              mainEntity: {
                "@type": "ItemList", itemListOrder: "https://schema.org/ItemListOrderDescending", numberOfItems: alts.length,
                itemListElement: alts.map((a, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE.url}${L(`/r/${a.r.owner}/${a.r.name}`)}`, name: a.r.fullName })),
              },
            },
            { "@type": "FAQPage", inLanguage: lang, mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
            {
              "@type": "BreadcrumbList", itemListElement: [
                { "@type": "ListItem", position: 1, name: "AIRepo", item: `${SITE.url}${L("/")}` },
                { "@type": "ListItem", position: 2, name: cat.name, item: `${SITE.url}${L(`/c/${cat.slug}`)}` },
                { "@type": "ListItem", position: 3, name: r.fullName, item: `${SITE.url}${L(`/r/${r.owner}/${r.name}`)}` },
                { "@type": "ListItem", position: 4, name: c.crumb, item: url },
              ],
            },
          ],
        }}
      />
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href={L("/")}>{T.crumbs.home}</Link> <span>/</span> <Link href={L(`/c/${cat.slug}`)}>{cat.name}</Link> <span>/</span> <Link href={L(`/r/${r.owner}/${r.name}`)}>{r.fullName}</Link> <span>/</span> <span>{c.crumb}</span>
      </nav>
      <section className="panel">
        <div className="panel-head">
          <Avatar src={r.avatar} alt={T.repo.avatar(r.owner)} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <h1>{c.title(r.name, alts.length)}</h1>
            <div className="sub">{r.description}</div>
          </div>
          <span className="kbd">★ {fmtStars(r.stars)}</span>
        </div>
        <div className="panel-pad" style={{ borderBottom: "1px solid var(--line-soft)" }}>
          <p className="prose" style={{ margin: 0 }}>{c.lead(r.fullName, cat.name, alts.length)}</p>
        </div>
        <div className="panel-body">
          <ol style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {alts.map((a, i) => (
              <li key={a.r.id}>
                <Link href={L(`/r/${a.r.owner}/${a.r.name}`)} className="row">
                  <Avatar src={a.r.avatar} alt={T.repo.avatar(a.r.owner)} />
                  <span className="row-main" style={{ flexDirection: "column", alignItems: "flex-start", gap: 2 }}>
                    <span className="row-name">{a.r.fullName}</span>
                    <span className="row-sub" style={{ maxWidth: "100%" }}>{a.r.description}</span>
                    <span className="row-sub mono" style={{ fontSize: 12, maxWidth: "100%" }}>
                      {[a.r.language, a.r.license, `${c.pushed} ${ago(a.r.pushedAt, lang)}`, `${c.shared}: ${a.shared.map((s) => `#${s}`).join(" ")}`].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  <span className="row-right">
                    <span className="hide-sm mono">#{i + 1}</span>
                    <span className="kbd">★ {fmtStars(a.r.stars)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
        <div className="actionbar">
          <span className="left"><Link className="act" href={L(`/r/${r.owner}/${r.name}`)}>{c.back(r.name)}</Link></span>
          <span className="right"><Link className="act" href={L(`/c/${cat.slug}`)}>{c.allCat(cat.name)}</Link></span>
        </div>
      </section>

      <section className="panel stack-gap faq" aria-labelledby="faq-h">
        <div className="section-title" style={{ padding: "14px 18px 4px" }}>
          <h2 id="faq-h" className="h">{T.repo.faq}</h2>
        </div>
        <div className="panel-body">
          {faq.map((f, i) => (
            <details key={f.q} open={i === 0}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </main>
  );
}
