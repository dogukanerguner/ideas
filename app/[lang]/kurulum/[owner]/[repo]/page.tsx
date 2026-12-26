import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyButton } from "@/components/client";
import { Avatar, JsonLd } from "@/components/ui";
import { comparePath, comparisonsFor, compareShort, licTr } from "@/lib/compare";
import { extraSteps, firstCommand, mainSteps, stepName, stepShort, stepText, type Line, type Part, type Step } from "@/lib/guide-steps";
import { guideFor, guidePath, guides, guideTitle, secs, type Guide } from "@/lib/guides";
import { canonId } from "@/lib/moved";
import { liveRoundups, roundupPath } from "@/lib/roundups";
import { lhref, metaText, num, social } from "@/lib/i18n";
import { SITE } from "@/lib/site";
import { videoImage, videoLd, videoUrl } from "@/lib/videos";

type P = PageProps<"/[lang]/kurulum/[owner]/[repo]">;

export const dynamicParams = false;

/** Turkish only: the guides are built from our Turkish install videos (published or scheduled). */
export function generateStaticParams() {
  return guides().map((g) => ({ owner: g.r.owner, repo: g.r.name }));
}

function load(lang: string, owner: string, repo: string): Guide | undefined {
  if (lang !== "tr") return undefined;
  return guideFor({ owner, name: repo });
}

const LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1|SUNUCU_IP|host\.docker\.internal)\b/;
const muted = { fontSize: 12.5, color: "var(--text-2)" } as const;

/** a command, code block or agent request: its own box with a copy button; "$ " only for terminal commands */
function Block({ p }: { p: Part }) {
  const shell = p.kind === "cmd" && !p.src && !p.text.startsWith("/");
  return (
    <div style={{ display: "grid", gap: 3 }}>
      {p.label && <span style={muted}>{p.label}:</span>}
      <div className={p.kind === "say" ? "note" : "code code-wrap"} style={{ position: "relative", paddingRight: 70 }}>
        {shell && <span className="a" aria-hidden="true">$ </span>}
        {p.kind === "code" ? <code>{p.text}</code> : p.kind === "say" ? p.text : <code>{p.text}</code>}
        <CopyButton text={p.text} msg="Kopyalandı" />
      </div>
      {p.hint && <span style={muted}>{p.hint}</span>}
    </div>
  );
}

/** a link, option or explanation inside a step: inline text */
function Inline({ p }: { p: Part }) {
  const body =
    p.kind === "url" ? (LOCAL.test(p.text) ? <code>{p.text}</code> : <a href={p.text} target="_blank" rel="noopener nofollow">{p.text}</a>) : p.kind === "opt" ? <code>{p.text}</code> : p.text;
  return <>{p.label && `${p.label}: `}{body}{p.hint && ` ${p.hint}`}</>;
}

function GuideLine({ l, showLabel }: { l: Line; showLabel: boolean }) {
  const out: React.ReactNode[] = [];
  let inl: Part[] = [];
  const push = () => {
    if (!inl.length) return;
    const xs = inl;
    out.push(<p key={out.length} className="prose" style={{ margin: 0 }}>{xs.map((p, k) => <span key={k}>{k > 0 && " · "}<Inline p={p} /></span>)}</p>);
    inl = [];
  };
  for (const p of l.parts) {
    if (p.kind === "cmd" || p.kind === "code" || p.kind === "say") { push(); out.push(<Block key={out.length} p={p} />); }
    else inl.push(p);
  }
  push();
  return (
    <div style={{ display: "grid", gap: 6 }}>
      {showLabel && l.label && <b style={{ fontSize: 14 }}>{l.label}</b>}
      {out}
      {l.hint && <span style={muted}>{l.hint}</span>}
    </div>
  );
}

function GuideStep({ s }: { s: Step }) {
  return (
    <div style={{ display: "grid", gap: 8 }}>
      {s.choose && <b style={{ fontSize: 14 }}>Sistemine uygun olanı seç:</b>}
      {!s.choose && s.label && !s.lines[0].label && <b style={{ fontSize: 14 }}>{s.label}</b>}
      {s.lines.map((l, k) => <GuideLine key={k} l={l} showLabel />)}
      {s.tips.map((t, k) => <p key={k} className="muted" style={{ margin: 0, fontSize: 13 }}>Not: {t}</p>)}
    </div>
  );
}

function faq(g: Guide) {
  const t = g.tool;
  const first = mainSteps(g.how).slice(0, 3).map(stepShort).join("; ");
  return [
    { q: `${t} nasıl kurulur?`, a: g.video ? `AIRepo'nun Türkçe kurulum videosundaki komutlarla: ${first}. Tüm adımlar bu sayfada ve videoda.` : `${g.r.fullName} README'sindeki ve belgelerindeki komutlarla: ${first}. Tüm adımlar bu sayfada.` },
    { q: `${t} ne işe yarar?`, a: g.intro[0] },
    ...(g.needs.length ? [{ q: `${t} kurmak için ne gerekiyor?`, a: g.needs.join(", ") }] : []),
    { q: `${t} lisansı ne, açık kaynak mı?`, a: g.license },
    ...(g.video ? [{ q: `${t} için Türkçe kurulum videosu var mı?`, a: `Evet: "${g.video.title}" (AIRepo YouTube kanalı, ${videoUrl(g.video)}).` }] : []),
  ];
}

/** /tr/en-iyi lists and /tr/karsilastir pages this repo is part of, and other guides in the same category */
function related(g: Guide) {
  const lists = liveRoundups().filter((u) => u.ids.some((id) => canonId(id) === g.key));
  // start right after this guide and wrap around, so each page links different guides (not always the top ones)
  const ring = (xs: Guide[]) => { const i = xs.findIndex((o) => o.key === g.key); return [...xs.slice(i + 1), ...xs.slice(0, Math.max(i, 0))].filter((o) => o.key !== g.key); };
  const same = ring(guides().filter((o) => o.r.category === g.r.category || o.key === g.key)).slice(0, 6);
  const fill = ring(guides().filter((o) => o.video || o.key === g.key)).filter((o) => o.r.category !== g.r.category);
  const siblings = [...same, ...fill].slice(0, 6);
  return { lists, pairs: comparisonsFor(g.r), siblings };
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang, owner, repo } = await params;
  const g = load(lang, owner, repo);
  if (!g) return {};
  const path = guidePath(g);
  const title = guideTitle(g);
  const description = metaText(`${g.tool} kurulumu adım adım, Türkçe ${g.video ? "video ve komutlarla" : "anlatım ve komutlarla"}. ${g.intro[0]}`, 155);
  return {
    title,
    description,
    keywords: [`${g.tool} kurulum`, `${g.tool} kurulumu`, `${g.tool} nasıl kurulur`, `${g.tool} türkçe`, `${g.r.name} kurulum`, g.r.fullName],
    alternates: { canonical: lhref("tr", path), languages: { tr: lhref("tr", path) }, types: { "text/markdown": `${lhref("tr", path)}.md` } },
    // the video's largest YouTube thumbnail, with its real size; without a video, the repo's own 1200×630 card
    ...social("tr", path, `${title} · AIRepo`, description, g.video ? { ...videoImage(g.video), alt: g.video.title ?? title } : { url: `/og/${g.r.owner}/${g.r.name}`, alt: title }),
  };
}

export default async function GuidePage({ params }: P) {
  const { lang, owner, repo } = await params;
  const g = load(lang, owner, repo);
  if (!g) notFound();
  const path = guidePath(g);
  const url = `${SITE.url}${lhref("tr", path)}`;
  const repoPath = lhref("tr", `/r/${g.r.owner}/${g.r.name}`);
  const qa = faq(g);
  const title = guideTitle(g);
  const v = g.video;
  const { lists, pairs, siblings } = related(g);
  const how = mainSteps(g.how);
  const extra = extraSteps(g.how);
  const first = firstCommand(g.how);

  return (
    <main className="wrap wrap-wide" lang="tr">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "HowTo",
              "@id": `${url}#howto`,
              name: title,
              description: g.intro[0],
              inLanguage: "tr",
              url,
              ...(v ? { image: videoImage(v).url, video: { "@id": `${url}#video` } } : {}),
              ...(g.needs.length ? { supply: g.needs.map((n) => ({ "@type": "HowToSupply", name: n })) } : {}),
              // install/use steps only: alternatives are one step, updates/uninstall/links and notes are left out
              step: how.map((s, i) => ({ "@type": "HowToStep", position: i + 1, name: stepName(s, i), text: stepText(s), url: `${url}#adim-${i + 1}` })),
              about: { "@type": "SoftwareSourceCode", name: g.r.name, codeRepository: g.r.url, url: `${SITE.url}${repoPath}` },
            },
            ...(v
              ? [
                  {
                    ...videoLd(v),
                    "@id": `${url}#video`,
                    description: g.intro.join(" "),
                    ...(g.chapters.length
                      ? { hasPart: g.chapters.map((c) => ({ "@type": "Clip", name: c.title, startOffset: secs(c.at), url: `${videoUrl(v)}&t=${secs(c.at)}s` })) }
                      : {}),
                  },
                ]
              : []),
            { "@type": "FAQPage", inLanguage: "tr", mainEntity: qa.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "AIRepo", item: `${SITE.url}/tr` },
                { "@type": "ListItem", position: 2, name: "Kurulum rehberleri", item: `${SITE.url}/tr/kurulum` },
                { "@type": "ListItem", position: 3, name: `${g.tool} kurulumu`, item: url },
              ],
            },
          ],
        }}
      />
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/tr">Ana sayfa</Link> <span>/</span> <Link href="/tr/kurulum">Kurulum rehberleri</Link> <span>/</span>{" "}
        <span style={{ color: "var(--text-2)" }}>{g.tool}</span>
      </nav>

      <article className="panel">
        <header className="detail-title">
          <Avatar src={g.r.avatar} alt={`${g.r.owner} avatarı`} lg />
          <div style={{ flex: 1, minWidth: 0 }}>
            <h1>{title}</h1>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8, alignItems: "center" }}>
              <Link href={repoPath} className="kbd">{g.r.fullName}</Link>
              <span className="kbd">★ {num("tr", g.r.stars)}</span>
              <span className="kbd">Lisans: {licTr(g.r.license)}</span>
            </div>
          </div>
        </header>
        {g.intro.map((p, i) => (
          <p key={i} className={i === 0 ? "lede" : "prose"} style={i ? { padding: "0 18px", margin: "0 0 12px" } : undefined}>{p}</p>
        ))}

        <section className="panel-pad" aria-labelledby="ozet" style={{ borderTop: "1px solid var(--line-soft)" }}>
          <h2 className="h" id="ozet" style={{ marginBottom: 8 }}>Özet</h2>
          <dl className="meta" style={{ margin: 0 }}>
            {g.needs.length > 0 && <div><dt>Gerekenler</dt><dd title={g.needs.join(", ")}>{g.needs.join(", ")}</dd></div>}
            <div><dt>Adım sayısı</dt><dd><a href="#adim-1">{how.length} adım</a></dd></div>
            <div><dt>Lisans</dt><dd title={g.license}>{licTr(g.r.license)}</dd></div>
            <div><dt>Kaynak</dt><dd>{v ? <a href={videoUrl(v)} target="_blank" rel="noopener">Türkçe video</a> : `README${g.readmeCheckedAt ? ` · ${g.readmeCheckedAt.slice(0, 10).split("-").reverse().join(".")}` : ""}`}</dd></div>
          </dl>
          {first && (
            <div style={{ marginTop: 10 }}>
              <span style={muted}>İlk komut{first.label ? ` (${first.label})` : ""}{first.more ? " · diğer sistemler 1. adımda" : ""}:</span>
              <div className="code code-wrap" style={{ position: "relative", paddingRight: 70, marginTop: 3 }}>
                {!first.text.startsWith("/") && <span className="a" aria-hidden="true">$ </span>}
                <code>{first.text}</code>
                <CopyButton text={first.text} msg="Kopyalandı" />
              </div>
            </div>
          )}
          <p className="prose" style={{ margin: "10px 0 0", fontSize: 13 }}>{g.license}</p>
        </section>

        {v && (
        <div className="panel-pad" style={{ borderTop: "1px solid var(--line-soft)" }}>
          <h2 className="h" style={{ marginBottom: 8 }}>Kurulum videosu</h2>
          <div style={{ position: "relative", aspectRatio: "16 / 9", borderRadius: 10, overflow: "hidden", background: "#000", maxWidth: 860 }}>
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${v.id}`}
              title={v.title ?? title}
              loading="lazy"
              allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: 0 }}
            />
          </div>
          <p className="muted" style={{ fontSize: 12, margin: "6px 0 0" }}>
            <a href={videoUrl(v)} target="_blank" rel="noopener">▶ {v.title}</a> · AIRepo YouTube kanalı
          </p>
        </div>
        )}

        <div className="panel-pad" style={{ borderTop: "1px solid var(--line-soft)" }}>
          <h2 className="h" style={{ marginBottom: 8 }}>Adım adım kurulum</h2>
          {g.needs.length > 0 && <p className="prose" style={{ margin: "0 0 10px" }}><b>Gerekenler:</b> {g.needs.join(", ")}</p>}
          {g.tips.map((t, k) => <p key={k} className="prose" style={{ margin: "0 0 10px" }}>{t}</p>)}
          <ol style={{ margin: 0, paddingLeft: 22, display: "grid", gap: 14 }}>
            {how.map((s, i) => (
              <li key={i} id={`adim-${i + 1}`} style={{ scrollMarginTop: 80 }}>
                <GuideStep s={s} />
              </li>
            ))}
          </ol>
          {extra.length > 0 && (
            <>
              <h3 style={{ fontSize: 14, margin: "16px 0 8px" }}>Güncelleme, kaldırma ve bağlantılar</h3>
              <ul style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 10 }}>
                {extra.map((s, i) => <li key={i}><GuideStep s={s} /></li>)}
              </ul>
            </>
          )}
          <p className="muted" style={{ fontSize: 12, margin: "10px 0 0" }}>
            {v
              ? "Komutlar videonun açıklamasından, olduğu gibi."
              : `Komutlar ${g.r.fullName} README'sinden ve resmî belgelerinden${g.readmeCheckedAt ? ` (README son kontrol: ${g.readmeCheckedAt.slice(0, 10).split("-").reverse().join(".")})` : ""}.`}{" "}
            Kurmadan önce {g.r.fullName} deposundaki README&apos;ye de bak; sürümler değişebilir.
          </p>
          {g.notes.length > 0 && <p className="muted" style={{ fontSize: 12, margin: "4px 0 0" }}>{g.notes.join(" ")}</p>}
        </div>

        {v && g.chapters.length > 0 && (
          <div className="panel-pad" style={{ borderTop: "1px solid var(--line-soft)" }}>
            <h2 className="h" style={{ marginBottom: 8 }}>Videodaki bölümler</h2>
            <ul style={{ margin: 0, paddingLeft: 18, columns: 2, columnGap: 24 }}>
              {g.chapters.map((c) => (
                <li key={c.at}>
                  <a href={`${videoUrl(v)}&t=${secs(c.at)}s`} target="_blank" rel="noopener"><span className="muted">{c.at}</span> {c.title}</a>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="panel-pad" style={{ borderTop: "1px solid var(--line-soft)" }}>
          <h2 className="h" style={{ marginBottom: 8 }}>Sık sorulanlar</h2>
          {qa.map((f) => (
            <details key={f.q} style={{ margin: "0 0 8px" }}>
              <summary style={{ cursor: "pointer" }}>{f.q}</summary>
              <p className="prose" style={{ margin: "6px 0 0" }}>{f.a}</p>
            </details>
          ))}
        </div>

        {(lists.length > 0 || pairs.length > 0) && (
          <div className="panel-pad" style={{ borderTop: "1px solid var(--line-soft)" }}>
            <h2 className="h" style={{ marginBottom: 8 }}>İlgili sayfalar</h2>
            <ul style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 4 }}>
              {lists.map((u) => (
                <li key={u.slug}><Link href={lhref("tr", roundupPath(u))}>{u.title}</Link></li>
              ))}
              {pairs.map((c) => (
                <li key={c.slug}><Link href={lhref("tr", comparePath(c))}>{compareShort(c)}: karşılaştırma</Link></li>
              ))}
            </ul>
          </div>
        )}

        {siblings.length > 0 && (
          <div className="panel-pad" style={{ borderTop: "1px solid var(--line-soft)" }}>
            <h2 className="h" style={{ marginBottom: 8 }}>Diğer kurulum rehberleri</h2>
            <ul style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 4 }}>
              {siblings.map((o) => (
                <li key={o.key}><Link href={lhref("tr", guidePath(o))}>{o.tool} kurulumu</Link> <span className="muted">· {o.r.fullName}</span></li>
              ))}
            </ul>
          </div>
        )}

        <div className="panel-pad" style={{ borderTop: "1px solid var(--line-soft)", display: "flex", gap: 14, flexWrap: "wrap" }}>
          <Link href={repoPath}>{g.r.fullName} sayfası ve benzerleri →</Link>
          <a href={g.r.url} target="_blank" rel="noopener">GitHub →</a>
          <Link href="/tr/kurulum">Tüm kurulum rehberleri →</Link>
        </div>
      </article>
    </main>
  );
}
