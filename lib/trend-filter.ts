/* Which radar items are shown publicly (shared by lib/trend.ts and scripts/trend-days.ts):
   a measured velocity and no warning flags (possible bought stars, awesome-lists, brand-unsafe, offsec). */
export const HIDE = ["low-forks", "list", "brand", "offsec"];

type Shownable = {
  fullName: string; description: string; flags: string[];
  trendingToday: number | null; trendingWeek: number | null; d1: number | null; d7: number | null; avgPerDay: number | null; hn: unknown;
};

export function isShown(x: Shownable): boolean {
  return !x.flags.some((f) => HIDE.includes(f)) && !/uncensored|nsfw|jailbreak/i.test(`${x.fullName} ${x.description}`) && Boolean(x.trendingToday || x.trendingWeek || x.d1 || x.d7 || x.avgPerDay || x.hn);
}
