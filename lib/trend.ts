/* Trend Radar data (written daily by scripts/radar.ts → data/trend/radar.json).
   Every figure shown is measured: GitHub Trending's "stars today / this week", our own daily star snapshots
   (only once a snapshot that old exists), a young repo's stars over its age, Hacker News points. */
import radar from "../data/trend/radar.json";
import { getRepo, type RepoV } from "./data.ts";
import { num, type Lang } from "./i18n.ts";
import { SITE } from "./site.ts";
import { isShown } from "./trend-filter.ts";

export type TrendItem = {
  id: string; fullName: string; description: string; stars: number; forks: number; language: string | null; topics: string[]; license: string | null; homepage: string | null;
  createdAt: string; ageDays: number; avgPerDay: number | null; d1: number | null; d1Since: string | null; d7: number | null; d7Since: string | null;
  trendingToday: number | null; trendingWeek: number | null; hn: { points: number; id: string; title: string } | null; sources: string[];
  score: number; flags: string[]; inCatalog: boolean; category: string; ai: boolean;
};
type Radar = { generatedAt: string; trackingSince: string; sources: string[]; items: TrendItem[] };
const R = radar as unknown as Radar;

export const TREND_AT: string = R.generatedAt;
export const TRACKING_SINCE: string = R.trackingSince;

/** shown publicly: has a measured velocity, no warning flags (possible bought stars, awesome-lists) */
const shown = R.items.filter(isShown);

export function trending(n = 30): TrendItem[] {
  return shown.slice(0, n);
}

export function trendFor(id: string): TrendItem | undefined {
  return shown.find((x) => x.id === id.toLowerCase());
}

export function catalogRepo(x: Pick<TrendItem, "fullName" | "inCatalog">): RepoV | undefined {
  const [o, n] = x.fullName.split("/");
  return x.inCatalog ? getRepo(o, n) : undefined;
}

/** "/r/Owner/Name" in the catalog's casing (a radar id may be lowercase or a renamed repo's old name: those 308) */
export function catalogPath(x: Pick<TrendItem, "fullName" | "inCatalog">): string | undefined {
  const r = catalogRepo(x);
  return r ? `/r/${r.owner}/${r.name}` : x.inCatalog ? `/r/${x.fullName}` : undefined;
}

export function trendHref(x: TrendItem): string {
  return catalogPath(x) ?? `https://github.com/${x.fullName}`;
}

const fmtDate = (lang: Lang, iso: string) => new Date(iso).toLocaleDateString(lang === "tr" ? "tr-TR" : "en-US", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
export const trendDate = (lang: Lang) => fmtDate(lang, TREND_AT);

/** the measured facts behind a repo's rank, strongest first, as short phrases */
export function facts(x: Pick<TrendItem, "trendingToday" | "d1" | "d7" | "d7Since" | "trendingWeek" | "ageDays" | "stars" | "hn">, lang: Lang): string[] {
  const n = (v: number) => num(lang, v);
  const tr = lang === "tr";
  const out: string[] = [];
  if (x.trendingToday) out.push(tr ? `bugün +${n(x.trendingToday)}★` : `+${n(x.trendingToday)}★ today`);
  else if (x.d1 && x.d1 > 0) out.push(tr ? `son 24 saatte +${n(x.d1)}★` : `+${n(x.d1)}★ in 24h`);
  if (x.d7 && x.d7 > 0 && x.d7Since) out.push(tr ? `${fmtDate(lang, x.d7Since)} tarihinden beri +${n(x.d7)}★` : `+${n(x.d7)}★ since ${fmtDate(lang, x.d7Since)}`);
  else if (x.trendingWeek) out.push(tr ? `bu hafta +${n(x.trendingWeek)}★` : `+${n(x.trendingWeek)}★ this week`);
  if (x.ageDays <= 60) out.push(tr ? `${x.ageDays} günde ${n(x.stars)}★` : `${n(x.stars)}★ in ${x.ageDays} days`);
  if (x.hn) out.push(tr ? `Hacker News'te ${n(x.hn.points)} puan` : `${n(x.hn.points)} points on Hacker News`);
  return out;
}

export function headlineGain(x: TrendItem): number {
  return x.trendingToday ?? (x.d1 && x.d1 > 0 ? x.d1 : 0) ?? 0;
}

const SRC: Record<string, string> = { "github-trending": "GitHub Trending", "hacker-news": "Hacker News", "github-search": "GitHub search" };
export const sourceName = (s: string) => SRC[s] ?? s;

export function trendingMd(n = 30): string {
  const items = trending(n);
  const lines = items.map((x, i) => {
    const p = catalogPath(x);
    const page = p ? `${SITE.url}${p}.md` : `https://github.com/${x.fullName}`;
    return `${i + 1}. **[${x.fullName}](${page})** — ${x.description || "(no description)"}\n   ${facts(x, "en").join(" · ")} · ★${x.stars.toLocaleString("en-US")} total · ${x.language ?? "—"} · ${x.license ?? "no license"} · sources: ${x.sources.map(sourceName).join(", ") || "snapshot"}`;
  });
  return `# Trending AI repositories on GitHub — ${trendDate("en")}

> The fastest-rising open-source AI repositories (agents, LLM tools, MCP servers, coding agents, RAG, generative media), ranked by measured star velocity.
> Updated daily from GitHub Trending, Hacker News and GitHub search plus AIRepo's own daily star snapshots (tracking since ${TRACKING_SINCE}). Updated ${TREND_AT}.

${lines.join("\n")}

---
Page: ${SITE.url}/trending · JSON: ${SITE.url}/api/trending · MCP tool: trending_repos at ${SITE.url}/mcp · Catalog: ${SITE.url}/llms.txt
`;
}
