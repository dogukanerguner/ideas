// Turkish install guides for AIRepo long videos that are scheduled but not public yet → data/guides-pre.json.
//   node scripts/guides-pre.ts     # local only: needs vaybkod/ (channel folder, not in git) and the gh CLI
// Source: each video's own description (vaybkod/gunler/uzun-*/youtube.md, "# Açıklama" section), the same text that goes
// public on YouTube, parsed with the same parser as scripts/guides.ts. Only videos listed as "uzun" in the channel
// calendar (vaybkod/uzun/TAKVIM.md) are used. Every command line is then checked against the repo's current README
// (gh api): tokens that look like commands, flags, packages or URLs and aren't in the README are printed for review,
// and known README drifts are corrected in FIX below (never guessed). Thin or broken lists are replaced whole from
// data/guides-pre-override.json (lines copied from the README or the official docs it links to).
// Once a video is public, CI's scripts/guides.ts writes its guide from YouTube into data/guides.json, which wins.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse, type Parsed } from "./guide-parse.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const DAYS = join(root, "vaybkod", "gunler");
const CAL = join(root, "vaybkod", "uzun", "TAKVIM.md");
const OUT = join(root, "data", "guides-pre.json");

export type PreGuide = Parsed & { repo: string; title: string; licenseParas: string[]; readmeCheckedAt: string; fetchedAt: string };

/** commands whose README changed after the video description was written: [repo, old, new] (new text is the README's) */
const FIX: [string, string, string][] = [
  ["infiniflow/ragflow", "git checkout v1.0.0", "git checkout v1.1.0"],
  ["nocodb/nocodb", "bash <(curl -sSL http://install.nocodb.com/noco.sh) <(mktemp)", "bash <(curl -sSL https://install.nocodb.com/noco.sh) --quick"],
];

/** README-verified command lists that replace a description's thin or broken one (data/guides-pre-override.json, keyed by repo, lower case) */
const OVERRIDE = JSON.parse(readFileSync(join(root, "data", "guides-pre-override.json"), "utf8")) as Record<string, { commands: string[]; notes?: string[] }>;
const override = (g: PreGuide) => {
  const o = OVERRIDE[g.repo.toLowerCase()];
  if (o) { g.commands = o.commands; g.notes = o.notes ?? []; }
  return g;
};

if (!existsSync(DAYS) || !existsSync(CAL)) {
  console.log("no vaybkod/ folder here: nothing to do (data/guides-pre.json kept)");
  process.exit(0);
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const lc = (s: string) => s.toLowerCase();
const catalog = new Map<string, string>();
for (const f of readdirSync(join(root, "data", "repos"))) if (f.endsWith(".json")) { const n = f.slice(0, -5).replace("__", "/"); catalog.set(lc(n), n); }
const moved = JSON.parse(readFileSync(join(root, "data", "moved.json"), "utf8")) as Record<string, string>;
const canon = (id: string) => { let k = lc(id); for (let i = 0; i < 5 && moved[k]; i++) k = lc(moved[k]); return catalog.get(k); };
const published = new Set((JSON.parse(readFileSync(join(root, "data", "guides.json"), "utf8")) as { repo: string }[]).map((g) => lc(canon(g.repo) ?? g.repo)));

/** repos scripts/videos.ts already matched to an uploaded calendar video */
const uploaded = new Set((JSON.parse(readFileSync(join(root, "data", "videos.json"), "utf8")) as { repo: string }[]).map((v) => lc(canon(v.repo) ?? v.repo)));
/** tool names of the calendar's "uzun" rows ("n8n · Kod Yazmadan …" → "n8n") */
const rows = new Set(readFileSync(CAL, "utf8").split("\n").map((l) => l.split("|").map((s) => s.trim())).filter((c) => c[3] === "uzun").map((c) => norm(c[4].split(" · ")[0])));

function readme(repo: string): string {
  try { return Buffer.from(execFileSync("gh", ["api", `repos/${repo}/readme`, "--jq", ".content"], { encoding: "utf8" }), "base64").toString("utf8"); } catch { return ""; }
}

const TOKEN = /^(--?[a-z][\w-]*|[\w@~/.:+-]*[./@][\w@~/.:+-]*[\w/])$/i;
const out: PreGuide[] = [];
const now = new Date().toISOString();
for (const dir of readdirSync(DAYS).filter((d) => /^uzun-\d+-/.test(d) && !/^uzun-\d+-s\d/.test(d)).sort()) {
  const file = join(DAYS, dir, "youtube.md");
  if (!existsSync(file)) continue;
  const md = readFileSync(file, "utf8");
  const title = md.match(/^# Başlık\n(.+)$/m)?.[1]?.trim();
  const desc = md.split(/^# Açıklama\n/m)[1]?.split(/^# Etiketler/m)[0];
  const gh = md.match(/⭐ GitHub: https:\/\/github\.com\/([\w.-]+\/[\w.-]+)/)?.[1];
  if (!title || !desc || !gh) { console.warn(`skip ${dir}: no title / description / GitHub line`); continue; }
  const tool = title.match(/^(.+?)\s+Kurulum/i)?.[1] ?? "";
  const repo = canon(gh);
  if (!repo) { console.warn(`skip ${dir}: ${gh} not in catalog`); continue; }
  if (!uploaded.has(lc(repo)) && ![norm(tool), norm(tool.split(/[:·]/).pop() ?? ""), norm(repo.split("/")[1]), norm(dir.replace(/^uzun-\d+-/, ""))].some((k) => rows.has(k))) { console.warn(`skip ${dir}: not an "uzun" row in TAKVIM.md`); continue; }
  if (published.has(lc(repo))) continue; // already built from the public video
  const g = parse(desc);
  if (!g) { console.warn(`skip ${dir}: no intro / command block`); continue; }
  for (const [r, a, b] of FIX) if (lc(r) === lc(repo)) g.commands = g.commands.map((c) => c.replace(a, b));
  const rd = lc(readme(repo));
  if (!rd) { console.warn(`skip ${dir}: README not readable`); continue; }
  const unknown = [...new Set(g.commands.flatMap((c) => c.split(/[\s()"'`,;·→]+/)).map((t) => t.replace(/[.:]+$/, "")).filter((t) => TOKEN.test(t) && !/^\d/.test(t) && !rd.includes(lc(t))))];
  if (unknown.length) console.log(`review ${repo}: not in README → ${unknown.join(" ")}`);
  // the description's license paragraphs, also those the intro parser drops because they carry a link (e.g. a license quiz)
  const licenseParas = desc.split(/^🛒/m)[0].split(/\n\s*\n/).map((p) => p.trim().replace(/\s*\n\s*/g, " ")).filter((p) => /lisans/i.test(p));
  out.push(override({ repo, title, licenseParas, ...g, readmeCheckedAt: now, fetchedAt: now }));
}
// Local package folders are deleted once uploaded (disk space). Keep an earlier guide whose folder is gone until the
// public video's guide (data/guides.json) replaces it; otherwise cleaning up would silently take a live guide down.
if (existsSync(OUT)) {
  const have = new Set(out.map((g) => lc(g.repo)));
  let kept = 0;
  for (const g of JSON.parse(readFileSync(OUT, "utf8")) as PreGuide[]) {
    const k = lc(canon(g.repo) ?? g.repo);
    if (have.has(k) || published.has(k) || !catalog.has(k)) continue;
    out.push(override(g)); have.add(k); kept++;
  }
  if (kept) console.log(`kept ${kept} earlier guides whose package folder is gone`);
}
writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
console.log(`${out.length} pre-video install guides`);
