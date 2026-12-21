// Turkish install guides (/tr/kurulum/{owner}/{repo}) from AIRepo's own published YouTube install videos.
//   node scripts/guides.ts          # fetch the description of every public install video not yet in data/guides.json
//   node scripts/guides.ts --all    # re-fetch all of them
// Source: the public video description we wrote ourselves (intro, "⏱️ Bölümler" chapters, "💻 Komutlar" commands).
// Nothing is generated or guessed: a video whose description can't be read or has no command block is skipped.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const VIDEOS = join(root, "data", "videos.json");
const OUT = join(root, "data", "guides.json");

type Video = { id: string; repo: string; date: string; title: string | null; public: boolean };
export type Guide = { id: string; repo: string; intro: string[]; chapters: { at: string; title: string }[]; commands: string[]; notes: string[]; fetchedAt: string };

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

const URL_RE = /https?:\/\//;
function parse(d: string): Omit<Guide, "id" | "repo" | "fetchedAt"> | null {
  const lines = d.split("\n");
  const block = (head: RegExp) => {
    const i = lines.findIndex((l) => head.test(l));
    if (i < 0) return [];
    const out: string[] = [];
    for (const l of lines.slice(i + 1)) { if (!l.trim()) break; out.push(l.trim()); }
    return out;
  };
  const stop = lines.findIndex((l) => URL_RE.test(l) || /^(⏱️|💻)/.test(l));
  const intro = lines.slice(0, stop < 0 ? lines.length : stop).join("\n").split(/\n\s*\n/).map((p) => p.trim()).filter((p) => p && !URL_RE.test(p));
  const chapters = block(/^⏱️/).map((l) => l.match(/^(\d+:\d\d)\s+(.+)$/)).filter((m): m is RegExpMatchArray => !!m).map((m) => ({ at: m[1], title: m[2] }));
  const commands = block(/^💻/);
  // the paragraph after the command block that names sources ("… README'sinden alınmıştır") — kept as a note, never rewritten
  const ci = lines.findIndex((l) => /^💻/.test(l));
  const notes: string[] = [];
  if (ci >= 0) {
    let j = ci + 1;
    while (j < lines.length && lines[j].trim()) j++;
    while (j < lines.length && !lines[j].trim()) j++;
    const p: string[] = [];
    while (j < lines.length && lines[j].trim()) p.push(lines[j++].trim());
    const s = p.join(" ");
    if (s && !/^AIRepo:|^#/.test(s) && !URL_RE.test(s)) notes.push(s);
  }
  if (!commands.length || !intro.length) return null;
  return { intro, chapters, commands, notes };
}

const out: Guide[] = [];
const now = Date.now();
for (const v of videos) {
  if (!v.public || !v.title || Date.parse(v.date) > now) continue;
  const prev = have.get(v.id);
  if (prev && !all) { out.push(prev); continue; }
  const d = await description(v.id).catch(() => null);
  const g = d ? parse(d) : null;
  if (g) out.push({ id: v.id, repo: v.repo, ...g, fetchedAt: new Date().toISOString() });
  else if (prev) out.push(prev);
  else console.warn(`skip ${v.id} ${v.repo}: no readable description / command block`);
}
writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
console.log(`${out.length} install guides`);
