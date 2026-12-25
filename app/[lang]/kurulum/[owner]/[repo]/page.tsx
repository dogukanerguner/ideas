import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyButton } from "@/components/client";
import { Avatar, JsonLd } from "@/components/ui";
import { comparePath, comparisonsFor, compareShort, licTr } from "@/lib/compare";
import { guideFor, guidePath, guides, guideTitle, secs, type Guide } from "@/lib/guides";
import { canonId } from "@/lib/moved";
import { liveRoundups, roundupPath } from "@/lib/roundups";
import { lhref, metaText, num, social } from "@/lib/i18n";
import { SITE } from "@/lib/site";
import { videoLd, videoThumb, videoUrl } from "@/lib/videos";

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

/** the part of a command line that can be pasted into a terminal, when the line is a plain command */
function pasteable(line: string): string | null {
  const rest = line.replace(/^[^:/]{1,30}:\s+(?!\/\/)/, ""); // drop a "macOS / Linux: " style label
  const cmd = rest.split(/\s{3,}|\s+·\s+|\s+\(/)[0].trim();
  if (!cmd || /^https?:/.test(cmd)) return null;
  const first = cmd.split(/\s/)[0];
  return /^(\/[\w-]|[A-Z_]+=|[a-z][\w.@-]*$)/.test(first) && !first.endsWith(",") ? cmd : null;
}

function faq(g: Guide) {
  const t = g.tool;
  const first = g.steps.slice(0, 3).join("; ");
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
    // YouTube's hqdefault thumbnail is 480×360; without a video, the repo's own 1200×630 card
    ...social("tr", path, `${title} · AIRepo`, description, g.video ? { url: videoThumb(g.video), alt: g.video.title ?? title, width: 480, height: 360 } : { url: `/og/${g.r.owner}/${g.r.name}`, alt: title }),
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
              ...(v ? { image: videoThumb(v), video: { "@id": `${url}#video` } } : {}),
              ...(g.needs.length ? { supply: g.needs.map((n) => ({ "@type": "HowToSupply", name: n })) } : {}),
              step: g.steps.map((s, i) => ({ "@type": "HowToStep", position: i + 1, name: `Adım ${i + 1}`, text: s, url: `${url}#adim-${i + 1}` })),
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
          <ol style={{ margin: 0, paddingLeft: 22, display: "grid", gap: 8 }}>
            {g.steps.map((s, i) => {
              const cmd = pasteable(s);
              return (
                <li key={i} id={`adim-${i + 1}`}>
                  <div className="code code-wrap" style={{ paddingRight: cmd ? 70 : undefined }}>
                    {cmd && <span className="a">$ </span>}
                    {s}
                    {cmd && <CopyButton text={cmd} msg="Kopyalandı" />}
                  </div>
                </li>
              );
            })}
          </ol>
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
