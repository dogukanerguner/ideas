// Trend Radar: finds AI repos that are taking off on GitHub, every day.
//   node scripts/radar.ts            # discover + snapshot stars + score → data/trend/{stars,radar}.json
//   node scripts/radar.ts --propose  # also open review issues (add-repo + pending + radar) for the best new candidates
//
// Sources: GitHub search (new repos with AI topics), github.com/trending (daily + weekly), Hacker News (Algolia).
// GitHub no longer lists stargazers with timestamps, so velocity comes from our own daily snapshots
// (data/trend/stars.json, since tracking began) and from Trending's "stars today / this week" counts.
// Every number written here is measured; nothing is estimated.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { classify } from "../lib/classify.ts";
import { SITE } from "../lib/site.ts";
import type { Repo } from "../lib/types.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const trendDir = join(root, "data", "trend");
const starsFile = join(trendDir, "stars.json");
const radarFile = join(trendDir, "radar.json");
mkdirSync(trendDir, { recursive: true });

const DAY = 86_400_000;
const now = Date.now();
const today = new Date(now).toISOString().slice(0, 10);
const KEEP_DAYS = 90;
const AI_CATS = new Set(["ai-agents", "llm", "mcp", "ai-coding", "rag", "genmedia"]);
const AI_RE = /\b(llms?|ai agents?|ai[- ]powered|generative ai|gpt|claude|gemini|agents?|agentic|mcp|rag|embeddings?|diffusion|transformers?|inference|copilot|openai|anthropic|ollama|qwen|deepseek|llama|vlm|tts|speech|prompts?|fine-?tun\w*|multimodal|model context protocol)\b/i;

function token(): string {
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN;
  try {
    return execSync("gh auth token", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    throw new Error("GITHUB_TOKEN missing");
  }
}
const TOKEN = token();
const H = { Authorization: `Bearer ${TOKEN}`, "User-Agent": "airepo-radar", Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };

const log = (...a: unknown[]) => console.log("[radar]", ...a);
const daysAgoIso = (n: number) => new Date(now - n * DAY).toISOString().slice(0, 10);
const idOf = (s: string) => s.toLowerCase();

// ---------- catalog + history ----------
const catalog = new Map<string, Repo>();
for (const f of readdirSync(join(root, "data", "repos")).filter((f) => f.endsWith(".json"))) {
  const r = JSON.parse(readFileSync(join(root, "data", "repos", f), "utf8")) as Repo;
  catalog.set(r.id, r);
}
type Hist = Record<string, [string, number][]>;
const hist: Hist = existsSync(starsFile) ? JSON.parse(readFileSync(starsFile, "utf8")) : {};
type Prev = { items?: { id: string }[] };
const prevRadar: Prev = existsSync(radarFile) ? JSON.parse(readFileSync(radarFile, "utf8")) : {};

// ---------- discovery ----------
type Signal = { search?: boolean; trendingToday?: number; trendingWeek?: number; hn?: { points: number; id: string; title: string } };
const signals = new Map<string, Signal>();
const sig = (id: string) => signals.get(id) ?? signals.set(id, {}).get(id)!;
const names = new Map<string, string>(); // id → owner/name as seen

async function searchNew() {
  const since = daysAgoIso(30);
  const qs = ["llm", "ai-agents", "agents", "mcp", "claude-code", "rag", "generative-ai", "agentic-ai", "ai"].map((t) => `topic:${t} created:>=${since} stars:>=80`);
  qs.push(`agent in:name,description created:>=${since} stars:>=200`, `llm in:name,description created:>=${since} stars:>=200`, `mcp in:name,description created:>=${since} stars:>=150`);
  for (const q of qs) {
    try {
      const res = await fetch(`https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&sort=stars&order=desc&per_page=50`, { headers: H });
      if (!res.ok) { log("search", res.status, q); continue; }
      const j = (await res.json()) as { items: { full_name: string }[] };
      for (const it of j.items) { const id = idOf(it.full_name); names.set(id, it.full_name); sig(id).search = true; }
    } catch (e) { log("search failed", q, (e as Error).message); }
    await new Promise((r) => setTimeout(r, 2500)); // search API: 30 requests/minute
  }
}

/** github.com/trending has no API; parse it, and never let a markup change fail the run */
async function trending() {
  const pages: [string, "trendingToday" | "trendingWeek"][] = [
    ["https://github.com/trending?since=daily", "trendingToday"],
    ["https://github.com/trending/python?since=daily", "trendingToday"],
    ["https://github.com/trending/typescript?since=daily", "trendingToday"],
    ["https://github.com/trending?since=weekly", "trendingWeek"],
    ["https://github.com/trending/python?since=weekly", "trendingWeek"],
    ["https://github.com/trending/typescript?since=weekly", "trendingWeek"],
  ];
  for (const [url, key] of pages) {
    try {
      const html = await (await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (airepo-radar)" } })).text();
      let n = 0;
      for (const art of html.split('<article class="Box-row').slice(1)) {
        const m = art.match(/<h2[^>]*>\s*<a[^>]*href="\/([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)"/);
        const s = art.match(/([\d,]+)\s+stars\s+(?:today|this week)/);
        if (!m || !s) continue;
        const id = idOf(m[1]);
        names.set(id, m[1]);
        sig(id)[key] = Math.max(sig(id)[key] ?? 0, Number(s[1].replace(/,/g, "")));
        n++;
      }
      log("trending", url.replace("https://github.com/trending", "") || "/", n);
    } catch (e) { log("trending failed", url, (e as Error).message); }
  }
}

async function hackerNews() {
  const since = Math.floor((now - 7 * DAY) / 1000);
  try {
    const res = await fetch(`https://hn.algolia.com/api/v1/search_by_date?tags=story&query=github.com&numericFilters=points%3E%3D40,created_at_i%3E${since}&hitsPerPage=200`);
    const j = (await res.json()) as { hits: { url?: string; points: number; objectID: string; title: string }[] };
    let n = 0;
    for (const h of j.hits) {
      const m = h.url?.match(/^https?:\/\/github\.com\/([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)/);
      if (!m || /^(orgs|sponsors|features|topics|marketplace)\//.test(m[1])) continue;
      const full = m[1].replace(/\.git$/, "");
      const id = idOf(full);
      names.set(id, full);
      const prev = sig(id).hn;
      if (!prev || h.points > prev.points) sig(id).hn = { points: h.points, id: h.objectID, title: h.title };
      n++;
    }
    log("hn", n);
  } catch (e) { log("hn failed", (e as Error).message); }
}

// ---------- snapshot (GraphQL, 50 repos per query) ----------
type Meta = { id: string; fullName: string; stars: number; forks: number; createdAt: string; pushedAt: string; description: string; topics: string[]; language: string | null; archived: boolean; fork: boolean; license: string | null; homepage: string | null };
async function snapshot(ids: string[]): Promise<Map<string, Meta>> {
  const out = new Map<string, Meta>();
  for (let i = 0; i < ids.length; i += 50) {
    const chunk = ids.slice(i, i + 50);
    const fields = chunk.map((id, k) => {
      const [o, n] = (names.get(id) ?? catalog.get(id)?.fullName ?? id).split("/");
      return `r${k}: repository(owner: ${JSON.stringify(o)}, name: ${JSON.stringify(n)}) { nameWithOwner stargazerCount forkCount createdAt pushedAt description homepageUrl isArchived isFork primaryLanguage { name } licenseInfo { spdxId } repositoryTopics(first: 12) { nodes { topic { name } } } }`;
    });
    try {
      const res = await fetch("https://api.github.com/graphql", { method: "POST", headers: H, body: JSON.stringify({ query: `{ ${fields.join("\n")} }` }) });
      const j = (await res.json()) as { data?: Record<string, any> };
      chunk.forEach((id, k) => {
        const r = j.data?.[`r${k}`];
        if (!r) return; // deleted, renamed away or private
        const m: Meta = {
          id: idOf(r.nameWithOwner), fullName: r.nameWithOwner, stars: r.stargazerCount, forks: r.forkCount, createdAt: r.createdAt, pushedAt: r.pushedAt,
          description: (r.description ?? "").trim(), topics: r.repositoryTopics.nodes.map((x: any) => x.topic.name), language: r.primaryLanguage?.name ?? null,
          archived: r.isArchived, fork: r.isFork, license: r.licenseInfo?.spdxId && r.licenseInfo.spdxId !== "NOASSERTION" ? r.licenseInfo.spdxId : null, homepage: r.homepageUrl || null,
        };
        out.set(id, m);
      });
    } catch (e) { log("graphql failed", i, (e as Error).message); }
  }
  return out;
}

// ---------- run ----------
await Promise.all([searchNew(), trending(), hackerNews()]);
const recent = new Set((prevRadar.items ?? []).map((x) => x.id));
const watch = Object.entries(hist).filter(([id, h]) => !catalog.has(id) && h.length && (recent.has(id) || h.at(-1)![0] >= daysAgoIso(14))).map(([id]) => id);
const ids = [...new Set([...catalog.keys(), ...watch, ...signals.keys()])];
log(`snapshot ${ids.length} repos (catalog ${catalog.size}, watch ${watch.length}, discovered ${signals.size})`);
const meta = await snapshot(ids);

for (const m of meta.values()) {
  const h = (hist[m.id] ??= []);
  if (h.at(-1)?.[0] === today) h[h.length - 1] = [today, m.stars];
  else h.push([today, m.stars]);
}
const cutoff = daysAgoIso(KEEP_DAYS);
for (const [id, h] of Object.entries(hist)) {
  hist[id] = h.filter(([d]) => d >= cutoff);
  if (!hist[id].length || (!catalog.has(id) && hist[id].at(-1)![0] < daysAgoIso(30))) delete hist[id];
}
writeFileSync(starsFile, JSON.stringify(hist, Object.keys(hist).sort()).replace(/\],"/g, '],\n"') + "\n");

/** stars gained since the newest snapshot that is at least `days` old (null if we have no snapshot that old yet) */
function delta(id: string, days: number, stars: number): { gain: number; since: string } | null {
  const h = hist[id] ?? [];
  const limit = daysAgoIso(days);
  for (let i = h.length - 1; i >= 0; i--) if (h[i][0] <= limit) return { gain: stars - h[i][1], since: h[i][0] };
  return null;
}

const trackingSince = Object.values(hist).reduce((min, h) => (h[0]?.[0] && h[0][0] < min ? h[0][0] : min), today);
type Item = {
  id: string; fullName: string; description: string; stars: number; forks: number; language: string | null; topics: string[]; license: string | null; homepage: string | null;
  createdAt: string; ageDays: number; avgPerDay: number | null; d1: number | null; d1Since: string | null; d7: number | null; d7Since: string | null;
  trendingToday: number | null; trendingWeek: number | null; hn: Signal["hn"] | null; sources: string[];
  score: number; flags: string[]; inCatalog: boolean; category: string; ai: boolean;
};
const items: Item[] = [];
for (const id of ids) {
  const m = meta.get(id);
  if (!m || m.fork || m.archived) continue;
  const s = signals.get(id) ?? {};
  const inCatalog = catalog.has(m.id);
  const c = catalog.get(m.id);
  const cat = c?.category ?? classify({ name: m.fullName.split("/")[1], description: m.description, topics: m.topics, language: m.language, readme: "" }).category;
  const ai = AI_CATS.has(cat) || (c?.categories ?? []).some((x) => AI_CATS.has(x)) || AI_RE.test(`${m.fullName} ${m.description} ${m.topics.join(" ")}`);
  if (!ai) continue;
  const ageDays = Math.max(1, Math.floor((now - Date.parse(m.createdAt)) / DAY));
  const a = delta(m.id, 1, m.stars);
  const b = delta(m.id, 7, m.stars);
  const v1 = Math.max(a?.gain ?? 0, s.trendingToday ?? 0);
  // a young repo's whole history is short: its average daily gain is measured, not guessed
  const avgPerDay = ageDays <= 60 ? Math.round(m.stars / ageDays) : null;
  const v7 = Math.max(b?.gain ?? 0, s.trendingWeek ?? 0, ageDays <= 7 ? m.stars : 0, avgPerDay ? Math.min(m.stars, avgPerDay * 7) : 0);
  const sources = [s.trendingToday || s.trendingWeek ? "github-trending" : "", s.hn ? "hacker-news" : "", s.search ? "github-search" : ""].filter(Boolean);
  if (!v1 && !v7 && !sources.length) continue;
  const growth = m.stars ? v7 / m.stars : 0; // share of all stars earned this week
  const score = Math.round(
    Math.log10(1 + v1) * 30 + Math.log10(1 + v7 / 7) * 25 + Math.min(15, growth * 30) + (ageDays <= 30 ? 10 : ageDays <= 90 ? 5 : 0) + sources.length * 6 + (s.hn ? Math.min(8, s.hn.points / 50) : 0),
  );
  const flags: string[] = [];
  if (v1 >= 1000 || (v1 >= 300 && v1 >= m.stars * 0.1)) flags.push("breakout");
  if (ageDays <= 30) flags.push("new");
  if (m.stars >= 1500 && m.forks < m.stars * 0.01) flags.push("low-forks"); // many stars, almost no forks: possible bought stars
  if (/^awesome/i.test(m.fullName.split("/")[1])) flags.push("list");
  // scope rule: builder-useful AI tooling. Brand-unsafe ("uncensored", NSFW) and offensive-security tools stay off the page and the queue.
  if (/uncensored|nsfw|jailbreak|porn|deepfake/i.test(`${m.fullName} ${m.description} ${m.topics.join(" ")}`)) flags.push("brand");
  if (/\b(hacking|red[- ]team|exploit|pentest(ing)?|malware|offensive security)\b/i.test(`${m.description} ${m.topics.join(" ")}`)) flags.push("offsec");
  items.push({
    id: m.id, fullName: m.fullName, description: m.description, stars: m.stars, forks: m.forks, language: m.language, topics: m.topics, license: m.license, homepage: m.homepage,
    createdAt: m.createdAt, ageDays, avgPerDay, d1: a?.gain ?? null, d1Since: a?.since ?? null, d7: b?.gain ?? null, d7Since: b?.since ?? null,
    trendingToday: s.trendingToday ?? null, trendingWeek: s.trendingWeek ?? null, hn: s.hn ?? null, sources, score, flags, inCatalog, category: cat, ai,
  });
}
items.sort((x, y) => y.score - x.score);
const top = items.slice(0, 150);
writeFileSync(radarFile, JSON.stringify({ generatedAt: new Date(now).toISOString(), trackingSince, sources: ["github-search", "github-trending", "hacker-news"], items: top }, null, 1) + "\n");
log(`radar: ${items.length} AI repos scored, top ${top.length} written; tracking since ${trackingSince}`);
for (const it of top.slice(0, 15)) log(String(it.score).padStart(3), it.fullName.padEnd(40), `★${it.stars}`, `24h:${it.trendingToday ?? it.d1 ?? "-"}`, `7d:${it.trendingWeek ?? it.d7 ?? "-"}`, it.sources.join(","), it.flags.join(","), it.inCatalog ? "· in catalog" : "");

// ---------- review queue ----------
/** quality bar for proposing a repo: real traction, a README-worthy description, no warning flags */
export function proposable(it: Item): boolean {
  return !it.inCatalog && it.stars >= 100 && it.score >= 60 && it.description.length >= 20 && !it.flags.some((f) => ["low-forks", "list", "brand", "offsec"].includes(f)) && AI_CATS.has(it.category);
}
if (process.argv.includes("--propose")) {
  const repo = process.env.GITHUB_REPOSITORY ?? SITE.repo;
  const seen = new Set<string>();
  for (let page = 1; page <= 10; page++) {
    const r = await fetch(`https://api.github.com/repos/${repo}/issues?labels=add-repo&state=all&per_page=100&page=${page}`, { headers: H });
    const list = (await r.json()) as { title: string }[];
    for (const i of list) seen.add(i.title.trim().toLowerCase().replace(/^add /, ""));
    if (list.length < 100) break;
  }
  const picks = top.filter((it) => proposable(it) && !seen.has(it.id)).slice(0, 5);
  for (const it of picks) {
    const why = [
      it.trendingToday ? `${it.trendingToday} stars today on GitHub Trending` : "",
      it.trendingWeek ? `${it.trendingWeek} stars this week on GitHub Trending` : "",
      it.d7 !== null ? `+${it.d7} stars since ${it.d7Since}` : "",
      it.hn ? `Hacker News: ${it.hn.points} points (https://news.ycombinator.com/item?id=${it.hn.id})` : "",
      `${it.ageDays} days old`,
    ].filter(Boolean).join(" · ");
    const body = [
      "### Repository URL", "", `https://github.com/${it.fullName}`, "",
      "### Category (optional — leave as auto to let the classifier decide)", "", "auto", "",
      "### Why is it useful?", "", "_No response_", "",
      "---",
      `🛰️ Trend Radar · score ${it.score} · ★ ${it.stars} · ${why}`,
      `Flags: ${it.flags.join(", ") || "none"} · classifier guess: ${it.category}`,
      "Add the `approved` label to publish it, or close it with `rejected`.",
    ].join("\n");
    const res = await fetch(`https://api.github.com/repos/${repo}/issues`, { method: "POST", headers: H, body: JSON.stringify({ title: `add ${it.fullName}`, body, labels: ["add-repo", "pending", "radar"] }) });
    log("proposed", it.fullName, res.status);
  }
}
