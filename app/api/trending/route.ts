import { json, md, wantsMd } from "@/lib/http";
import { catalogPath, TRACKING_SINCE, TREND_AT, trending, trendingMd } from "@/lib/trend";
import { SITE } from "@/lib/site";

/** Trending AI repos on GitHub (AIRepo Radar, updated daily). ?limit=1-100 · ?format=md */
export function GET(req: Request) {
  const limit = Math.min(100, Math.max(1, Number(new URL(req.url).searchParams.get("limit")) || 30));
  if (wantsMd(req)) return md(trendingMd(limit));
  return json({
    updatedAt: TREND_AT, trackingSince: TRACKING_SINCE, page: `${SITE.url}/trending`,
    note: "Ranked by measured star velocity. trendingToday/trendingWeek come from GitHub Trending; d1/d7 from AIRepo's daily star snapshots (null until a snapshot that old exists); avgPerDay = stars / age for repos up to 60 days old.",
    items: trending(limit).map(({ ai: _a, ...x }) => ({ ...x, page: catalogPath(x) ? `${SITE.url}${catalogPath(x)}` : null, github: `https://github.com/${x.fullName}` })),
  });
}
