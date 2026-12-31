// AIRepo YouTube install videos ↔ catalog repos: data/videos.json → "Install video" on /r/{owner}/{repo} + VideoObject JSON-LD.
//   node scripts/videos.ts            # rebuild the list from the channel calendar (vaybkod/uzun/TAKVIM.md, local only), then refresh
//   node scripts/videos.ts --refresh  # (CI) only check which listed videos are public now and record their real YouTube title
// "Public" is decided by YouTube's oEmbed endpoint: 200 for a public video, 401/403/404 for scheduled or private ones.
// Pages show a video only when it is public AND its calendar date has passed, so nothing unpublished is linked.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(root, "data", "videos.json");
const CAL = join(root, "vaybkod", "uzun", "TAKVIM.md");
const RANK = join(root, "vaybkod", "uzun", "siralama.json");

export type Video = {
  id: string; repo: string; label: string; date: string; title: string | null; public: boolean; maxres?: boolean;
  /** from the public YouTube description we wrote: its first two intro paragraphs, the "⏱️ Bölümler" chapters, and the length in seconds */
  desc?: string; chapters?: { at: string; title: string }[]; seconds?: number;
};

/** calendar names that don't match a repo name one-to-one */
const OVERRIDES: Record<string, string> = {
  freefall: "walidboulanouar/freefall",
  opuscar: "lemomo-ai/lemo-opuscar",
  stickman: "doorlessai/stickman-video-director",
  securityaudit: "cloudflare/security-audit-skill",
  shadcnui: "shadcn-ui/ui",
  uiuxpromax: "nextlevelbuilder/ui-ux-pro-max-skill",
};

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const MOVED = JSON.parse(readFileSync(join(root, "data", "moved.json"), "utf8")) as Record<string, string>;
const canon = (id: string) => { let k = id.toLowerCase(); for (let i = 0; i < 5 && MOVED[k]; i++) k = MOVED[k].toLowerCase(); return k; };

/** the public watch page: description + length, or null while the video is scheduled/private */
const pages = new Map<string, { desc: string; seconds?: number } | null>();
async function watchPage(id: string) {
  if (pages.has(id)) return pages.get(id)!;
  let out: { desc: string; seconds?: number } | null = null;
  try {
    const r = await fetch(`https://www.youtube.com/watch?v=${id}&hl=tr`, { headers: { "user-agent": "Mozilla/5.0 (compatible; AIRepo videos)", "accept-language": "tr" } });
    const html = r.ok ? await r.text() : "";
    const m = html.match(/"shortDescription":"((?:[^"\\]|\\.)*)"/);
    const len = html.match(/"lengthSeconds":"(\d+)"/)?.[1];
    if (m) out = { desc: JSON.parse(`"${m[1]}"`) as string, ...(len ? { seconds: Number(len) } : {}) };
  } catch { /* offline: leave the fields empty */ }
  pages.set(id, out);
  return out;
}
const URL_RE = /https?:\/\//;
/** first two intro paragraphs (everything before the first link / chapter / command block) and the chapter list, as written */
function describe(d: string) {
  const lines = d.split("\n");
  const stop = lines.findIndex((l) => URL_RE.test(l) || /^(⏱️|💻)/.test(l));
  const intro = lines.slice(0, stop < 0 ? lines.length : stop).join("\n").split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, " ").trim()).filter((p) => p && !URL_RE.test(p));
  const ci = lines.findIndex((l) => /^⏱️/.test(l));
  const chapters: { at: string; title: string }[] = [];
  if (ci >= 0) for (const l of lines.slice(ci + 1)) { if (!l.trim()) break; const m = l.trim().match(/^(\d+:\d\d(?::\d\d)?)\s+(.+)$/); if (m) chapters.push({ at: m[1], title: m[2] }); }
  return { desc: intro.slice(0, 2).join(" "), chapters };
}
const old: Video[] = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : [];

async function fromCalendar(): Promise<Video[]> {
  const catalog = new Map<string, string>(); // lowercased full name → canonical
  for (const f of readdirSync(join(root, "data", "repos"))) if (f.endsWith(".json")) { const n = f.slice(0, -5).replace("__", "/"); catalog.set(n.toLowerCase(), n); }
  const byName = new Map<string, string>();
  for (const x of JSON.parse(readFileSync(RANK, "utf8")) as { repo: string }[]) { const k = norm(x.repo.split("/")[1]); if (!byName.has(k)) byName.set(k, x.repo); }
  const prev = new Map(old.map((v) => [v.id, v]));
  const out: Video[] = [];
  for (const line of readFileSync(CAL, "utf8").split("\n")) {
    const c = line.split("|").map((s) => s.trim());
    if (c[3] !== "uzun") continue;
    const id = line.match(/youtu\.be\/([\w-]{11})/)?.[1];
    if (!id) continue;
    const [dd, mm] = c[1].split(".").map(Number);
    const year = mm >= 11 ? 2026 : 2027; // the calendar runs from late Nov 2026 into 2027
    const time = /^\d\d:\d\d$/.test(c[2]) ? c[2] : "18:00";
    const date = `${year}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}T${time}:00+03:00`;
    const label = c[4];
    const key = norm(label.split(" · ")[0]);
    const p = prev.get(id);
    // a listed video keeps its repo; a new one: override → the airepo.store/r/… link in its public description → ranking-list name
    let repo = p && catalog.get(canon(p.repo));
    if (!repo && !OVERRIDES[key] && Date.parse(date) <= Date.now()) {
      const link = (await watchPage(id))?.desc.match(/airepo\.store\/r\/([\w.-]+\/[\w.-]+)/)?.[1];
      if (link) repo = catalog.get(canon(link));
    }
    const guess = OVERRIDES[key] ?? byName.get(key);
    if (!repo && guess) repo = catalog.get(canon(guess));
    if (!repo) { console.warn(`skip (no catalog repo): ${label}`); continue; }
    out.push({ ...p, id, repo, label, date, title: p?.title ?? null, public: p?.public ?? false });
  }
  return out;
}

async function oembed(id: string): Promise<string | null> {
  const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`);
  if (!r.ok) return null;
  return ((await r.json()) as { title?: string }).title ?? null;
}

const list = process.argv.includes("--refresh") || !existsSync(CAL) ? old : await fromCalendar();
const now = Date.now();
for (const v of list) {
  if (Date.parse(v.date) > now) continue; // not due yet: leave as is
  if (!(v.public && v.title)) {
    const t = await oembed(v.id);
    if (t) { v.title = t; v.public = true; }
  }
  // the 1280×720 thumbnail exists only for some uploads (and can appear a while after publishing): record it, so pages never probe YouTube
  if (v.public && v.desc === undefined) {
    const w = await watchPage(v.id);
    if (w) { const { desc, chapters } = describe(w.desc); v.desc = desc; if (chapters.length) v.chapters = chapters; if (w.seconds) v.seconds = w.seconds; }
  }
  if (v.public && v.maxres !== true) v.maxres = (await fetch(`https://i.ytimg.com/vi/${v.id}/maxresdefault.jpg`, { method: "HEAD" })).status === 200;
}
writeFileSync(OUT, JSON.stringify(list, null, 1) + "\n");
console.log(`${list.length} videos, ${list.filter((v) => v.public).length} public`);
