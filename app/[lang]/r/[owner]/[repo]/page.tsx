import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import RepoRow from "@/components/RepoRow";
import { CopyButton } from "@/components/client";
import { Avatar, CatIcon, JsonLd, Vibe } from "@/components/ui";
import { chapterSecs, videoFor, videoLdFull, videoUrl } from "@/lib/videos";
import { firstCommand, mainSteps, stepShort } from "@/lib/guide-steps";
import { guideFor, guidePath } from "@/lib/guides";
import { comparePath, comparisonsFor } from "@/lib/compare";
import { facts, trendFor } from "@/lib/trend";
import { ago, allRepos, alternatives, fmtStars, getRepo, hasAlternativesPage, hasTagPage, maintenanceSentence, related, useWhenSentence } from "@/lib/data";
import { SITE } from "@/lib/site";
import { getCategory } from "@/lib/taxonomy";
import { alternates, catL, isLang, lhref, num, t, metaText } from "@/lib/i18n";

type P = PageProps<"/[lang]/r/[owner]/[repo]">;

export const dynamicParams = false;

export function generateStaticParams() {
  return allRepos().map((r) => ({ owner: r.owner, repo: r.name }));
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang, owner, repo } = await params;
  const r = getRepo(owner, repo);
  if (!r || !isLang(lang)) return {};
  const c = catL(getCategory(r.category), lang);
  const d = t(lang).repo;
  const title = d.metaTitle(r.name, c.short, fmtStars(r.stars));
  const g = lang === "tr" ? guideFor(r) : undefined;
  // a Turkish install guide gives the Turkish page a Turkish summary instead of the English GitHub description
  const description = g ? `${metaText(g.intro[0], 100)} · Türkçe adım adım kurulum rehberi ve alternatifler.` : metaText(r.description || r.fullName, 140) + d.metaDescTail(c.name, r.language ?? d.multiLang);
  const path = `/r/${r.owner}/${r.name}`;
  const image = { url: `/og/${r.owner}/${r.name}`, width: 1200, height: 630, alt: r.fullName };
  return {
    title,
    description,
    keywords: [r.name, r.fullName, ...r.tags, c.name, d.alternativesKw(r.name)],
    alternates: alternates(lang, path, { "text/markdown": `${path}.md` }),
    openGraph: { title: `${r.fullName} · AIRepo`, description, url: lhref(lang, path), type: "article", locale: t(lang).ogLocale, images: [image] },
    twitter: { card: "summary_large_image", title: `${r.fullName} · AIRepo`, description, images: [image.url] },
  };
}

export default async function RepoPage({ params }: P) {
  const { lang, owner, repo } = await params;
  const r = getRepo(owner, repo);
  if (!r || !isLang(lang)) notFound();
  const c = catL(getCategory(r.category), lang);
  const T = t(lang);
  const d = T.repo;
  const L = (p: string) => lhref(lang, p);
  const alts = alternatives(r, 6);
  const video = videoFor(r);
  const guide = guideFor(r);
  const rel = related(r, 6, new Set(alts.map((a) => a.id)));
  const path = `/r/${r.owner}/${r.name}`;
  const clone = `git clone https://github.com/${r.fullName}.git`;
  // an install guide knows the real install command (npm i -g …, brew …); git clone is only the fallback
  const fc = guide ? firstCommand(guide.how) : undefined;
  const quickCmd = fc?.text.split("\n")[0] ?? clone;
  const aiPrompt = d.aiPrompt(`${SITE.url}${path}.md`, r.fullName);
  const faq = [
    { q: d.faqWhat(r.name), a: d.faqWhatA(r.fullName, c.short, lang === "tr" && guide ? guide.intro[0] : `${r.description || d.noDesc}${r.readme ? ` ${r.readme.split(/(?<=[.!?])\s/)[0]}` : ""}`) },
    { q: d.faqWhen(r.name), a: useWhenSentence(r, lang) },
    { q: d.faqAlt(r.name), a: alts.length ? d.faqAltA(c.name, alts.slice(0, 5).map((a) => `${a.fullName} (${fmtStars(a.stars)}★)`).join(", ")) : d.faqAltNone(c.name) },
    { q: d.faqMaint(r.name), a: maintenanceSentence(r, lang) },
    { q: d.faqLic(r.name), a: r.license ? d.faqLicA(r.fullName, r.license) : d.faqLicNone },
    ...(lang === "tr" && guide
      ? [{ q: `${guide.tool} nasıl kurulur?`, a: `Kısaca: ${mainSteps(guide.how).slice(0, 3).map(stepShort).join("; ")}. Gerekenler, tüm komutlar ve lisans notu Türkçe kurulum rehberinde: ${SITE.url}${lhref("tr", guidePath(guide))}` }]
      : []),
  ];

  return (
    <main className="wrap wrap-wide">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "SoftwareSourceCode",
              "@id": `${SITE.url}${path}#code`,
              name: r.name,
              description: r.description ? metaText(r.description, 500) : undefined,
              codeRepository: r.url,
              url: `${SITE.url}${L(path)}`,
              inLanguage: lang,
              programmingLanguage: r.language ?? undefined,
              license: r.license ?? undefined,
              keywords: r.tags.join(", "),
              dateCreated: r.createdAt,
              dateModified: r.pushedAt,
              author: { "@type": "Organization", name: r.owner, url: `https://github.com/${r.owner}` },
              applicationCategory: c.name,
              ...(r.homepage ? { sameAs: [r.homepage] } : {}),
              interactionStatistic: [
                { "@type": "InteractionCounter", interactionType: "https://schema.org/LikeAction", userInteractionCount: r.stars, name: "GitHub stars" },
                { "@type": "InteractionCounter", interactionType: "https://schema.org/ShareAction", userInteractionCount: r.forks, name: "GitHub forks" },
              ],
            },
            ...(video ? [{ ...videoLdFull(video), "@id": `${SITE.url}${path}#video`, about: { "@id": `${SITE.url}${path}#code` } }] : []),
            { "@type": "FAQPage", inLanguage: lang, mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "AIRepo", item: `${SITE.url}${L("/")}` },
                { "@type": "ListItem", position: 2, name: c.name, item: `${SITE.url}${L(`/c/${c.slug}`)}` },
                { "@type": "ListItem", position: 3, name: r.fullName, item: `${SITE.url}${L(path)}` },
              ],
            },
          ],
        }}
      />
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href={L("/")}>{T.crumbs.home}</Link> <span>/</span> <Link href={L(`/c/${c.slug}`)}>{c.name}</Link> <span>/</span> <span style={{ color: "var(--text-2)" }}>{r.fullName}</span>
      </nav>

      <article className="panel">
        <header className="detail-title">
          <Avatar src={r.avatar} alt={d.avatar(r.owner)} lg />
          <div style={{ flex: 1, minWidth: 0 }}>
            <h1>
              <span>{r.owner}/</span>
              {r.name}
            </h1>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8, alignItems: "center" }}>
              <span className="kbd">★ {num(lang, r.stars)}</span>
              {r.language && <span className="kbd">{r.language}</span>}
              {r.license && <span className="kbd">{r.license}</span>}
              {r.archived && <span className="kbd kbd-accent">{d.archivedBadge}</span>}
              <Vibe v={r.vibe} />
            </div>
          </div>
        </header>
        <p className="lede">{r.description || d.noDesc}</p>

        {r.note && (
          <div style={{ padding: "0 18px 16px" }}>
            <div className="note"><b>{d.curatorNote}</b> {r.note}</div>
          </div>
        )}

        <div className="panel-pad" style={{ borderTop: "1px solid var(--line-soft)" }}>
          <h2 className="h" style={{ marginBottom: 8 }}>{d.whatItIs}</h2>
          <div className="prose" lang="en"><p>{r.readme || r.description}</p></div>
          {d.readmeNote && <p className="muted" style={{ fontSize: 12, margin: "4px 0 0" }}>{d.readmeNote}</p>}
          <h2 className="h" style={{ margin: "16px 0 8px" }}>{d.whenToUse}</h2>
          <div className="prose"><p>{useWhenSentence(r, lang)}</p></div>
          {trendFor(r.id) && (
            <p className="prose" style={{ margin: "12px 0 0" }}>
              <Link href={L("/trending")} style={{ color: "var(--good)" }}>{lang === "tr" ? "🔥 Yükselişte" : "🔥 Trending"}</Link>{" "}
              {lang === "tr" ? `${r.fullName} şu an GitHub'da en hızlı yükselen yapay zekâ repoları arasında: ${facts(trendFor(r.id)!, lang).join(", ")}.` : `${r.fullName} is one of the fastest-rising AI repos on GitHub right now: ${facts(trendFor(r.id)!, lang).join(", ")}.`}
            </p>
          )}
        </div>

        <dl className="meta" style={{ margin: 0, borderTop: "1px solid var(--line-soft)" }}>
          <div><dt>{d.category}</dt><dd><Link href={L(`/c/${c.slug}`)}>{c.name}</Link></dd></div>
          <div><dt>{d.alsoIn}</dt><dd>{r.categories.slice(1).map((s) => catL(getCategory(s), lang).name).join(", ") || "—"}</dd></div>
          <div><dt>{d.starsL}</dt><dd>{num(lang, r.stars)}</dd></div>
          <div><dt>{d.forks}</dt><dd>{num(lang, r.forks)}</dd></div>
          <div><dt>{d.lastPush}</dt><dd title={r.pushedAt}>{ago(r.pushedAt, lang)}</dd></div>
          <div><dt>{d.created}</dt><dd>{r.createdAt.slice(0, 10)}</dd></div>
          <div><dt>{d.issues}</dt><dd>{num(lang, r.openIssues)}</dd></div>
          <div><dt>{d.website}</dt><dd>{r.homepage ? <a href={r.homepage} rel="nofollow noopener" target="_blank">{r.homepage.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</a> : "—"}</dd></div>
        </dl>

        <div className="panel-pad">
          <div className="chips">
            {r.tags.map((tg) => hasTagPage(tg) ? <Link key={tg} href={L(`/t/${tg}`)} className="chip">#{tg}</Link> : <span key={tg} className="chip">#{tg}</span>)}
          </div>
        </div>

        <div className="panel-pad" style={{ borderTop: "1px solid var(--line-soft)" }}>
          <h2 className="h" style={{ marginBottom: 8 }}>{d.quick}</h2>
          <div className="code" style={{ paddingRight: 70 }}>
            <span className="a">$</span> {quickCmd}
            <CopyButton text={quickCmd} msg={fc ? (lang === "tr" ? "Komut kopyalandı" : "Command copied") : d.cloneCopied} />
          </div>
          {fc?.label && (
            <p className="muted" style={{ fontSize: 12, margin: "6px 0 0" }}>{fc.label}{fc.more ? (lang === "tr" ? " · diğer sistemler aşağıdaki rehberde" : " · other systems in the guide below") : ""}</p>
          )}
          {video && (
            <>
              <h2 className="h" style={{ margin: "16px 0 8px" }}>{lang === "tr" ? "Video: kurulum ve kullanım" : "Video: install and usage (in Turkish)"}</h2>
              <div style={{ position: "relative", aspectRatio: "16 / 9", borderRadius: 10, overflow: "hidden", background: "#000", maxWidth: 860 }}>
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${video.id}`}
                  title={video.title ?? r.fullName}
                  loading="lazy"
                  allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                  style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: 0 }}
                />
              </div>
              <p className="muted" style={{ fontSize: 12, margin: "6px 0 0" }}>
                <a href={videoUrl(video)} target="_blank" rel="noopener">▶ {video.title}</a> · {lang === "tr" ? "AIRepo YouTube kanalı" : "AIRepo YouTube channel"}
              </p>
              {video.desc && <p className="prose" lang="tr" style={{ margin: "8px 0 0" }}>{video.desc}</p>}
              {video.chapters && video.chapters.length > 0 && (
                <div className="chips" style={{ marginTop: 8 }}>
                  {video.chapters.map((c) => (
                    <a key={c.at} className="chip" lang="tr" href={`${videoUrl(video)}&t=${chapterSecs(c.at)}s`} target="_blank" rel="noopener">
                      <span className="muted">{c.at}</span> {c.title}
                    </a>
                  ))}
                </div>
              )}
            </>
          )}
          {guide && (
            <p style={{ margin: video ? "8px 0 0" : "12px 0 0" }}>
              <Link href={lhref("tr", guidePath(guide))}>{lang === "tr" ? `📋 ${guide.tool} kurulumu: adım adım Türkçe rehber →` : `📋 Step-by-step ${guide.tool} install guide (Turkish) →`}</Link>
            </p>
          )}
          <h2 className="h" style={{ margin: "16px 0 8px" }}>{d.handAi}</h2>
          <div className="code code-wrap" style={{ paddingRight: 70 }}>
            {aiPrompt}
            <CopyButton text={aiPrompt} msg={d.promptCopied} />
          </div>
        </div>

        <div className="actionbar">
          <span className="left">
            <CatIcon color={c.color} glyph={c.glyph} />
            <span>{c.name}</span>
          </span>
          <span className="right">
            <a className="act hide-sm" href={`${path}.md`}>Markdown <span className="kbd">.md</span></a>
            <span className="sep hide-sm" />
            <a className="act" href={r.url} target="_blank" rel="noopener">{d.openGh} <span className="kbd">↵</span></a>
          </span>
        </div>
      </article>

      {comparisonsFor(r).length > 0 && (
        <section className="panel stack-gap" aria-labelledby="cmp-h">
          <div className="panel-pad">
            <h2 id="cmp-h" className="h" style={{ marginBottom: 8 }}>{lang === "tr" ? "Karşılaştırmalar" : "Comparisons (in Turkish)"}</h2>
            <div className="chips">
              {comparisonsFor(r).map((x) => <Link key={x.slug} href={lhref("tr", comparePath(x))} className="chip">⚖️ {x.a.r.name} vs {x.b.r.name}</Link>)}
            </div>
          </div>
        </section>
      )}

      {alts.length > 0 && (
        <section className="panel stack-gap" aria-labelledby="alt-h">
          <div className="section-title" style={{ padding: "14px 18px 4px" }}>
            <h2 id="alt-h" className="h">{d.alts(r.name)}</h2>
            {hasAlternativesPage(r) ? (
              <Link href={L(`/alternatives/${r.owner}/${r.name}`)}>{lang === "tr" ? "Tüm alternatifleri karşılaştır →" : "Compare all alternatives →"}</Link>
            ) : (
              <Link href={L(`/c/${c.slug}`)}>{d.allCat(c.name)}</Link>
            )}
          </div>
          <div className="panel-body">{alts.map((a) => <RepoRow key={a.id} r={a} lang={lang} />)}</div>
        </section>
      )}

      {rel.length > 0 && (
        <section className="panel stack-gap" aria-labelledby="rel-h">
          <div className="section-title" style={{ padding: "14px 18px 4px" }}>
            <h2 id="rel-h" className="h">{d.pairs}</h2>
          </div>
          <div className="panel-body">{rel.map((a) => <RepoRow key={a.id} r={a} lang={lang} />)}</div>
        </section>
      )}

      <section className="panel stack-gap faq" aria-labelledby="faq-h">
        <div className="section-title" style={{ padding: "14px 18px 4px" }}>
          <h2 id="faq-h" className="h">{d.faq}</h2>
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
