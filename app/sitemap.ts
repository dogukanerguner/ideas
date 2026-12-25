import type { MetadataRoute } from "next";
import { allRepos, alternativesRanked, categoryCounts, GENERATED_AT, popularTags, reposInCategory, reposWithAlternatives, tagIndex, type RepoV } from "@/lib/data";
import { lhref } from "@/lib/i18n";
import { SITE } from "@/lib/site";
import { TREND_AT } from "@/lib/trend";
import { trendDay, trendDays } from "@/lib/trend-days";
import { guideFor, guidePath, guides, type Guide } from "@/lib/guides";
import { liveRoundups, roundupItems, roundupPath } from "@/lib/roundups";
import { comparePath, comparisons } from "@/lib/compare";

type Entry = MetadataRoute.Sitemap[number];

/* lastmod = the newest real date behind a page; build time only when the data has none */
const ms = (d: string | undefined) => { const t = d ? Date.parse(d) : NaN; return Number.isFinite(t) && t <= Date.now() ? t : 0; };
const newest = (dates: (string | undefined)[], fallback: Date) => { const t = Math.max(0, ...dates.map(ms)); return t ? new Date(t) : fallback; };
/** a guide changes when it is written, its README is re-checked or its video goes public */
const guideDates = (g: Guide) => [g.fetchedAt, g.readmeCheckedAt, g.video?.date];
/** a repo page changes when the repo joins the catalog, gets a new push, or gets a guide */
const repoDates = (r: RepoV) => { const g = guideFor(r); return [r.addedAt, r.pushedAt, ...(g ? guideDates(g) : [])]; };
const reposMod = (rs: RepoV[], fallback: Date) => newest(rs.flatMap(repoDates), fallback);

/** Every page twice (English at the root, Turkish under /tr), each pointing at the other through hreflang. */
function both(path: string, e: Omit<Entry, "url" | "alternates">): Entry[] {
  const languages = { en: `${SITE.url}${path === "/" ? "" : path}`, tr: `${SITE.url}${lhref("tr", path)}` };
  return [
    { ...e, url: languages.en, alternates: { languages } },
    { ...e, url: languages.tr, alternates: { languages } },
  ];
}

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date(GENERATED_AT);
  return [
    ...both("/", { lastModified: now, changeFrequency: "daily", priority: 1 }),
    ...both("/trending", { lastModified: new Date(TREND_AT), changeFrequency: "daily", priority: 0.9 }),
    ...both("/trending/archive", { lastModified: new Date(TREND_AT), changeFrequency: "daily", priority: 0.6 }),
    ...trendDays().flatMap((d) => both(`/trending/${d}`, { lastModified: new Date(trendDay(d)?.generatedAt ?? `${d}T12:00:00Z`), changeFrequency: "yearly", priority: 0.5 })),
    ...["/stack", "/c", "/t", "/ai", "/add", "/brand"].flatMap((p) => both(p, { lastModified: now, changeFrequency: "weekly", priority: 0.7 })),
    ...categoryCounts().filter((c) => c.count).flatMap((c) => both(`/c/${c.slug}`, { lastModified: reposMod(reposInCategory(c.slug), now), changeFrequency: "daily", priority: 0.8 })),
    ...allRepos().flatMap((r) => both(`/r/${r.owner}/${r.name}`, { lastModified: newest(repoDates(r), new Date(r.updatedAt)), changeFrequency: "weekly", priority: 0.6 })),
    ...reposWithAlternatives().flatMap((r) => both(`/alternatives/${r.owner}/${r.name}`, { lastModified: reposMod([r, ...alternativesRanked(r, 10).map((a) => a.r)], now), changeFrequency: "weekly", priority: 0.5 })),
    // Turkish-only install guides: no English twin, so no hreflang pair
    { url: `${SITE.url}/tr/kurulum`, lastModified: newest(guides().flatMap(guideDates), now), changeFrequency: "weekly", priority: 0.8 },
    ...guides().map((g): Entry => ({ url: `${SITE.url}/tr${guidePath(g)}`, lastModified: newest(guideDates(g), now), changeFrequency: "monthly", priority: 0.8 })),
    { url: `${SITE.url}/tr/en-iyi`, lastModified: reposMod(liveRoundups().flatMap((u) => roundupItems(u).map((x) => x.r)), now), changeFrequency: "weekly", priority: 0.8 },
    ...liveRoundups().map((u): Entry => ({ url: `${SITE.url}/tr${roundupPath(u)}`, lastModified: reposMod(roundupItems(u).map((x) => x.r), now), changeFrequency: "daily", priority: 0.8 })),
    { url: `${SITE.url}/tr/karsilastir`, lastModified: reposMod(comparisons().flatMap((c) => [c.a.r, c.b.r]), now), changeFrequency: "weekly", priority: 0.7 },
    ...comparisons().map((c): Entry => ({ url: `${SITE.url}/tr${comparePath(c)}`, lastModified: reposMod([c.a.r, c.b.r], now), changeFrequency: "weekly", priority: 0.7 })),
    ...popularTags(5).flatMap((tg) => both(`/t/${tg.tag}`, { lastModified: reposMod(tagIndex().get(tg.tag) ?? [], now), changeFrequency: "weekly", priority: 0.4 })),
  ];
}
