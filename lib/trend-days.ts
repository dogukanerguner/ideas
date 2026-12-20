/* Dated Trend Radar archive (data/trend/days/YYYY-MM-DD.json, written daily by scripts/trend-days.ts).
   Each day is the radar exactly as published that day; nothing is recomputed. */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { getRepo } from "./data.ts";
import type { Lang } from "./i18n.ts";
import type { TrendItem } from "./trend.ts";

export type DayItem = Pick<TrendItem, "id" | "fullName" | "description" | "stars" | "language" | "license" | "createdAt" | "ageDays" | "avgPerDay" | "d1" | "d7" | "d7Since" | "trendingToday" | "trendingWeek" | "hn" | "inCatalog" | "category" | "score">;
export type TrendDay = { date: string; generatedAt: string; items: DayItem[] };

const DIR = join(process.cwd(), "data", "trend", "days");
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** every archived day, newest first */
export function trendDays(): string[] {
  try {
    return readdirSync(DIR).map((f) => f.replace(/\.json$/, "")).filter((d) => DATE.test(d)).sort().reverse();
  } catch {
    return [];
  }
}

export function trendDay(date: string): TrendDay | undefined {
  if (!DATE.test(date) || !trendDays().includes(date)) return undefined;
  return JSON.parse(readFileSync(join(DIR, `${date}.json`), "utf8")) as TrendDay;
}

/** neighbours in the archive: older and newer archived day (gaps are skipped) */
export function dayNeighbours(date: string): { prev?: string; next?: string } {
  const all = trendDays();
  const i = all.indexOf(date);
  return { prev: i >= 0 ? all[i + 1] : undefined, next: i > 0 ? all[i - 1] : undefined };
}

/** catalog link if the repo is in the catalog today, else GitHub */
export function dayHref(x: DayItem): { href: string; internal: boolean } {
  const [o, n] = x.fullName.split("/");
  const r = getRepo(o, n);
  return r ? { href: `/r/${r.owner}/${r.name}`, internal: true } : { href: `https://github.com/${x.fullName}`, internal: false };
}

export const dayLabel = (lang: Lang, date: string, long = false) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString(lang === "tr" ? "tr-TR" : "en-US", { day: "numeric", month: long ? "long" : "short", year: "numeric", timeZone: "UTC", ...(long ? { weekday: "long" } : {}) });
