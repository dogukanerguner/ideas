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

export type Video = { id: string; repo: string; label: string; date: string; title: string | null; public: boolean; maxres?: boolean };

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
const old: Video[] = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : [];

function fromCalendar(): Video[] {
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
    const guess = OVERRIDES[key] ?? byName.get(key);
    const repo = guess && catalog.get(guess.toLowerCase());
    if (!repo) { console.warn(`skip (no catalog repo): ${label}`); continue; }
    const p = prev.get(id);
    out.push({ id, repo, label, date, title: p?.title ?? null, public: p?.public ?? false, ...(p?.maxres !== undefined ? { maxres: p.maxres } : {}) });
  }
  return out;
}

async function oembed(id: string): Promise<string | null> {
  const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`);
  if (!r.ok) return null;
  return ((await r.json()) as { title?: string }).title ?? null;
}

const list = process.argv.includes("--refresh") || !existsSync(CAL) ? old : fromCalendar();
const now = Date.now();
for (const v of list) {
  if (Date.parse(v.date) > now) continue; // not due yet: leave as is
  if (!(v.public && v.title)) {
    const t = await oembed(v.id);
    if (t) { v.title = t; v.public = true; }
  }
  // the 1280×720 thumbnail exists only for some uploads (and can appear a while after publishing): record it, so pages never probe YouTube
  if (v.public && v.maxres !== true) v.maxres = (await fetch(`https://i.ytimg.com/vi/${v.id}/maxresdefault.jpg`, { method: "HEAD" })).status === 200;
}
writeFileSync(OUT, JSON.stringify(list, null, 1) + "\n");
console.log(`${list.length} videos, ${list.filter((v) => v.public).length} public`);
