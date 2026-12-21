import { alternativesRanked, categoryCounts, fmtStars, getRepo, hasAlternativesPage, reposInCategory } from "@/lib/data";
import { catL, type Lang } from "@/lib/i18n";
import { paletteOg } from "@/lib/og";
import { CATEGORY_MAP, getCategory } from "@/lib/taxonomy";

const notFound = () => new Response("Not found", { status: 404 });
const stars = (n: number, lang: Lang) => `${fmtStars(n)} ${lang === "tr" ? "yıldız" : "stars"}`;

/** Category social card: /og/c/{slug} (en) and /og/c/{slug}/tr */
export function categoryCard(slug: string, lang: Lang) {
  const base = CATEGORY_MAP[slug];
  if (!base) return notFound();
  const c = catL(base, lang);
  const items = reposInCategory(slug);
  const count = categoryCounts().find((x) => x.slug === slug)?.count ?? items.length;
  return paletteOg({
    query: `${c.name} · ${count} ${lang === "tr" ? "repo" : "repos"}`,
    rows: items.slice(0, 4).map((r, i) => ({ title: r.name, sub: r.description, right: stars(r.stars, lang), color: getCategory(r.category).color, selected: i === 0 })),
    footer: `${c.name} · airepo.store`,
    hint: lang === "tr" ? "Aç  |  İşlemler" : undefined,
  });
}

/** Alternatives social card: /og/alt/{owner}/{repo} (en) and /og/alt/{owner}/{repo}/tr */
export function alternativesCard(owner: string, repo: string, lang: Lang) {
  const r = getRepo(owner, repo);
  if (!r || !hasAlternativesPage(r)) return notFound();
  const alts = alternativesRanked(r, 10);
  const c = catL(getCategory(r.category), lang);
  return paletteOg({
    query: lang === "tr" ? `${r.name} alternatifleri · ${alts.length} açık kaynak` : `${r.name} alternatives · ${alts.length} open source`,
    rows: alts.slice(0, 4).map((a, i) => ({ title: a.r.name, sub: a.r.description, right: stars(a.r.stars, lang), color: getCategory(a.r.category).color, selected: i === 0 })),
    footer: `${c.name} · airepo.store`,
    hint: lang === "tr" ? "Karşılaştır" : "Compare",
  });
}
