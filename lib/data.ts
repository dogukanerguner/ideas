import index from "../data/index.json";
import { CATEGORIES, getCategory } from "./taxonomy.ts";
import type { Doc, Repo } from "./types.ts";
import { canonId } from "./moved.ts";
import { agoL, catL, num, t, type Lang } from "./i18n.ts";

const DAY = 86_400_000;
const NOW = Date.now();

export const GENERATED_AT: string = (index as { generatedAt: string }).generatedAt;

export function daysSince(iso: string): number {
  return Math.max(0, Math.floor((NOW - new Date(iso).getTime()) / DAY));
}

/** 0–100: popularity (log stars) + freshness + hygiene. */
export function vibeScore(r: Repo): number {
  const pop = Math.min(1, Math.log10(Math.max(10, r.stars)) / Math.log10(250_000)) * 58;
  const d = daysSince(r.pushedAt);
  const fresh = r.archived ? 0 : d <= 7 ? 24 : d <= 30 ? 20 : d <= 90 ? 14 : d <= 365 ? 6 : 0;
  const hygiene = (r.license ? 6 : 0) + (r.homepage ? 4 : 0) + (r.topics.length >= 3 ? 4 : 0) + (r.readme ? 4 : 0);
  return Math.round(Math.min(100, pop + fresh + hygiene));
}

const repos: (Repo & { vibe: number })[] = ((index as { repos: Repo[] }).repos ?? []).map((r) => ({ ...r, vibe: vibeScore(r) }));
const byId = new Map(repos.map((r) => [r.id, r]));

export type RepoV = Repo & { vibe: number };

export function allRepos(): RepoV[] {
  return repos;
}

export function getRepo(owner: string, name: string): RepoV | undefined {
  return byId.get(canonId(`${owner}/${name}`));
}

export function toDoc(r: RepoV): Doc {
  return {
    id: r.id, fullName: r.fullName, owner: r.owner, name: r.name, description: richDescription(r), stars: r.stars,
    language: r.language, category: r.category, categories: r.categories, tags: r.tags, topics: r.topics,
    vibe: r.vibe, avatar: r.avatar, addedAt: r.addedAt, readme: r.readme,
  };
}

/** GitHub descriptions are sometimes empty or just the name ("Friction Graphics"): fall back to the README's first sentence */
export function richDescription(r: Repo): string {
  const d = r.description.trim();
  if (d.length >= 40 || !r.readme) return d;
  const first = r.readme.split(/(?<=[.!?])\s/)[0].slice(0, 160).trim();
  return d ? `${d} · ${first}` : first;
}

let docsCache: Doc[] | null = null;
export function allDocs(): Doc[] {
  return (docsCache ??= repos.map(toDoc));
}

export function reposInCategory(slug: string): RepoV[] {
  return repos.filter((r) => r.categories.includes(slug)).sort((a, b) => (a.category === slug ? 0 : 1) - (b.category === slug ? 0 : 1) || b.vibe - a.vibe);
}

export function categoryCounts(): { slug: string; count: number }[] {
  return CATEGORIES.map((c) => ({ slug: c.slug, count: repos.filter((r) => r.category === c.slug).length }));
}

let tagCache: Map<string, RepoV[]> | null = null;
export function tagIndex(): Map<string, RepoV[]> {
  if (tagCache) return tagCache;
  const m = new Map<string, RepoV[]>();
  for (const r of repos) for (const t of r.tags) (m.get(t) ?? m.set(t, []).get(t)!).push(r);
  for (const l of m.values()) l.sort((a, b) => b.vibe - a.vibe);
  return (tagCache = m);
}

/** tags with at least `min` repos — only these get their own pages (no thin content) */
export function popularTags(min = 3): { tag: string; count: number }[] {
  return [...tagIndex().entries()].filter(([, l]) => l.length >= min).map(([tag, l]) => ({ tag, count: l.length })).sort((a, b) => b.count - a.count);
}

/** true when /t/{tag} exists (same threshold as the tag page's generateStaticParams) */
export function hasTagPage(tag: string): boolean {
  return (tagIndex().get(tag)?.length ?? 0) >= 3;
}

export function alternatives(r: RepoV, n = 6): RepoV[] {
  return reposInCategory(r.category).filter((x) => x.id !== r.id).slice(0, n);
}

/** tags too broad to say two repos do the same job: languages, frameworks, vendors/integrations, platforms */
const BROAD_TAGS = new Set([
  "typescript", "python", "javascript", "rust", "go", "node", "cpp", "c", "java", "kotlin", "swift", "ruby", "php", "csharp", "shell",
  "ai", "llm", "generative-ai", "framework", "open-source", "developer-tools", "library", "tool",
  "claude", "claude-code", "anthropic", "openai", "chatgpt", "codex", "gpt", "gemini", "cursor", "deepseek",
  "react", "nextjs", "vue", "tailwindcss", "self-hosted", "docker", "macos", "linux", "windows",
]);

export type Alt = { r: RepoV; shared: string[] };

const catTagFreq = new Map<string, Map<string, number>>();
/** share of the category's repos that carry each tag ("llm" inside LLM & Inference says nothing) */
function tagFreq(cat: string): Map<string, number> {
  let m = catTagFreq.get(cat);
  if (m) return m;
  const items = repos.filter((x) => x.categories.includes(cat));
  m = new Map();
  for (const x of items) for (const t of x.tags) m.set(t, (m.get(t) ?? 0) + 1);
  for (const [t, n] of m) m.set(t, n / Math.max(1, items.length));
  catTagFreq.set(cat, m);
  return m;
}

/**
 * Open-source alternatives for the /alternatives page: non-archived repos filed under the same category that share
 * at least 2 specific tags with it (no languages, vendors or generic tags, and no tag that more than a fifth of the
 * category carries). Learning resources only count as alternatives to other learning resources.
 * The n closest by shared-tag rarity are picked, then shown ranked by GitHub stars. Catalog data only.
 */
export function alternativesRanked(r: RepoV, n = 10): Alt[] {
  const freq = tagFreq(r.category);
  const mine = new Set(r.tags.filter((t) => !BROAD_TAGS.has(t) && (freq.get(t) ?? 0) <= 0.2));
  const learning = r.categories.includes("learning");
  return repos
    .filter((x) => x.id !== r.id && !x.archived && x.categories.includes(r.category) && (learning || !x.categories.includes("learning")))
    .map((x) => {
      const shared = x.tags.filter((t) => mine.has(t));
      return { r: x, shared, score: shared.reduce((s, t) => s - Math.log(freq.get(t) ?? 1), 0) };
    })
    .filter((a) => a.shared.length >= 2)
    .sort((a, b) => b.score - a.score || b.r.stars - a.r.stars)
    .slice(0, n)
    .sort((a, b) => b.r.stars - a.r.stars)
    .map(({ r: x, shared }) => ({ r: x, shared }));
}

let altCache: Set<string> | null = null;
/** repos that get an /alternatives page (and a sitemap entry): at least 3 alternatives */
export function hasAlternativesPage(r: RepoV): boolean {
  altCache ??= new Set(repos.filter((x) => alternativesRanked(x, 3).length >= 3).map((x) => x.id));
  return altCache.has(r.id);
}
export function reposWithAlternatives(): RepoV[] {
  return repos.filter(hasAlternativesPage);
}

export function related(r: RepoV, n = 6, exclude: Set<string> = new Set()): RepoV[] {
  const tags = new Set(r.tags);
  return repos
    .filter((x) => x.id !== r.id && !exclude.has(x.id))
    .map((x) => ({ x, s: x.tags.filter((t) => tags.has(t)).length + (x.categories.includes(r.category) ? 1 : 0) }))
    .filter((o) => o.s >= 2)
    .sort((a, b) => b.s - a.s || b.x.vibe - a.x.vibe)
    .slice(0, n)
    .map((o) => o.x);
}

export function fmtStars(n: number): string {
  return n >= 1000 ? `${(n / 1000).toFixed(n >= 100_000 ? 0 : 1).replace(/\.0$/, "")}k` : String(n);
}

export function ago(iso: string, lang: Lang = "en"): string {
  return agoL(lang, daysSince(iso));
}

export function useWhenSentence(r: RepoV, lang: Lang = "en"): string {
  const c = catL(getCategory(r.category), lang);
  const tags = r.tags.filter((t) => t !== (r.language ?? "").toLowerCase()).slice(0, 4).join(", ");
  return t(lang).repo.useWhen(r.name, c.useWhen, r.language, tags);
}

export function maintenanceSentence(r: RepoV, lang: Lang = "en"): string {
  const d = t(lang).repo;
  if (r.archived) return d.archived(r.fullName);
  const days = daysSince(r.pushedAt);
  const status = d.status[days <= 30 ? 0 : days <= 180 ? 1 : days <= 365 ? 2 : 3];
  return d.maint(r.fullName, status, ago(r.pushedAt, lang), r.pushedAt.slice(0, 10), num(lang, r.stars), num(lang, r.openIssues));
}
