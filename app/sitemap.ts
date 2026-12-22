import type { MetadataRoute } from "next";
import { allRepos, categoryCounts, GENERATED_AT, popularTags, reposWithAlternatives } from "@/lib/data";
import { lhref } from "@/lib/i18n";
import { SITE } from "@/lib/site";
import { TREND_AT } from "@/lib/trend";
import { trendDay, trendDays } from "@/lib/trend-days";
import { guidePath, guides } from "@/lib/guides";
import { liveRoundups, roundupPath } from "@/lib/roundups";
import { comparePath, comparisons } from "@/lib/compare";

type Entry = MetadataRoute.Sitemap[number];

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
    ...categoryCounts().filter((c) => c.count).flatMap((c) => both(`/c/${c.slug}`, { lastModified: now, changeFrequency: "daily", priority: 0.8 })),
    ...allRepos().flatMap((r) => both(`/r/${r.owner}/${r.name}`, { lastModified: new Date(r.updatedAt), changeFrequency: "weekly", priority: 0.6 })),
    ...reposWithAlternatives().flatMap((r) => both(`/alternatives/${r.owner}/${r.name}`, { lastModified: now, changeFrequency: "weekly", priority: 0.5 })),
    // Turkish-only install guides: no English twin, so no hreflang pair
    { url: `${SITE.url}/tr/kurulum`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    ...guides().map((g): Entry => ({ url: `${SITE.url}/tr${guidePath(g)}`, lastModified: new Date(g.video?.date ?? g.fetchedAt), changeFrequency: "monthly", priority: 0.8 })),
    { url: `${SITE.url}/tr/en-iyi`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    ...liveRoundups().map((u): Entry => ({ url: `${SITE.url}/tr${roundupPath(u)}`, lastModified: now, changeFrequency: "daily", priority: 0.8 })),
    { url: `${SITE.url}/tr/karsilastir`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    ...comparisons().map((c): Entry => ({ url: `${SITE.url}/tr${comparePath(c)}`, lastModified: now, changeFrequency: "weekly", priority: 0.7 })),
    ...popularTags(5).flatMap((tg) => both(`/t/${tg.tag}`, { lastModified: now, changeFrequency: "weekly", priority: 0.4 })),
  ];
}
