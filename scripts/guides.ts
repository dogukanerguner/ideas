// Turkish install guides (/tr/kurulum/{owner}/{repo}) from AIRepo's own published YouTube install videos.
//   node scripts/guides.ts          # fetch the description of every public install video not yet in data/guides.json
//   node scripts/guides.ts --all    # re-fetch all of them
// Source: the public video description we wrote ourselves (intro, "⏱️ Bölümler" chapters, "💻 Komutlar" commands).
// Nothing is generated or guessed: a video whose description can't be read or has no command block is skipped.
// README-verified command lists in data/guides-pre-override.json replace the description's (scripts/guide-override.ts).
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { override } from "./guide-override.ts";
import { parse } from "./guide-parse.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const VIDEOS = join(root, "data", "videos.json");
const OUT = join(root, "data", "guides.json");

type Video = { id: string; repo: string; date: string; title: string | null; public: boolean };
export type Guide = { id: string; repo: string; intro: string[]; chapters: { at: string; title: string }[]; commands: string[]; notes: string[]; fetchedAt: string };
// Guides for videos that aren't public yet live in data/guides-pre.json (scripts/guides-pre.ts, local only);
// lib/guides.ts prefers the entry here once the video is public.

const videos = JSON.parse(readFileSync(VIDEOS, "utf8")) as Video[];
const old: Guide[] = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : [];
const have = new Map(old.map((g) => [g.id, g]));
const all = process.argv.includes("--all");

async function description(id: string): Promise<string | null> {
  const r = await fetch(`https://www.youtube.com/watch?v=${id}&hl=tr`, { headers: { "user-agent": "Mozilla/5.0 (compatible; AIRepo guides)", "accept-language": "tr" } });
  if (!r.ok) return null;
  const m = (await r.text()).match(/"shortDescription":"((?:[^"\\]|\\.)*)"/);
  return m ? (JSON.parse(`"${m[1]}"`) as string) : null;
}

const out: Guide[] = [];
const now = Date.now();
for (const v of videos) {
  if (!v.public || !v.title || Date.parse(v.date) > now) continue;
  const prev = have.get(v.id);
  if (prev && !all) { out.push(override(prev)); continue; }
  const d = await description(v.id).catch(() => null);
  const g = d ? parse(d) : null;
  if (g) out.push(override({ id: v.id, repo: v.repo, ...g, fetchedAt: new Date().toISOString() }));
  else if (prev) out.push(override(prev));
  else console.warn(`skip ${v.id} ${v.repo}: no readable description / command block`);
}
writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
console.log(`${out.length} install guides`);
