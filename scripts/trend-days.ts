// Dated Trend Radar archive: one file per UTC day, data/trend/days/YYYY-MM-DD.json, with the top 30 publicly shown repos.
//   node scripts/trend-days.ts             # write today's day from data/trend/radar.json (run after scripts/radar.ts)
//   node scripts/trend-days.ts --from-git  # backfill every past day from the git history of radar.json (last run of each day wins)
// Nothing is recomputed: each day is the radar exactly as it was published that day.
import { execSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { isShown } from "../lib/trend-filter.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const daysDir = join(root, "data", "trend", "days");
mkdirSync(daysDir, { recursive: true });
const N = 30;
const KEYS = ["id", "fullName", "description", "stars", "language", "license", "createdAt", "ageDays", "avgPerDay", "d1", "d7", "d7Since", "trendingToday", "trendingWeek", "hn", "inCatalog", "category", "score"] as const;

type Radar = { generatedAt: string; items: (Record<string, unknown> & Parameters<typeof isShown>[0])[] };

function writeDay(r: Radar): string {
  const date = r.generatedAt.slice(0, 10);
  const items = r.items.filter(isShown).slice(0, N).map((x) => Object.fromEntries(KEYS.map((k) => [k, x[k] ?? null])));
  writeFileSync(join(daysDir, `${date}.json`), JSON.stringify({ date, generatedAt: r.generatedAt, items }, null, 1) + "\n");
  return `${date} (${items.length})`;
}

if (process.argv.includes("--from-git")) {
  const sh = (c: string) => execSync(c, { cwd: root, encoding: "utf8", maxBuffer: 64 << 20 });
  const commits = sh("git log --reverse --format=%H -- data/trend/radar.json").trim().split("\n").filter(Boolean);
  const byDay = new Map<string, Radar>();
  for (const c of commits) {
    try {
      const r = JSON.parse(sh(`git show ${c}:data/trend/radar.json`)) as Radar;
      if (r.generatedAt && r.items?.length) byDay.set(r.generatedAt.slice(0, 10), r); // later runs overwrite earlier ones the same day
    } catch { /* file absent in this commit */ }
  }
  console.log("trend-days:", [...byDay.values()].map(writeDay).join(", "));
} else {
  console.log("trend-days:", writeDay(JSON.parse(readFileSync(join(root, "data", "trend", "radar.json"), "utf8")) as Radar));
}
