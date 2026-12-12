import { getRepo, tagIndex } from "@/lib/data";
import { md } from "@/lib/http";
import { categoryMd, repoMd, tagMd } from "@/lib/md";
import { CATEGORY_MAP } from "@/lib/taxonomy";
import { trendingMd } from "@/lib/trend";

export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const raw = path.map((p) => decodeURIComponent(p));
  const [kind, a, b] = raw.map((p) => p.replace(/\.md$/, ""));
  if (kind === "r" && a && b) {
    const r = getRepo(a, b) ?? getRepo(a, raw[2]); // repos named *.md: /r/x/design.md.md and Accept-negotiated /r/x/design.md
    if (r) return md(repoMd(r));
  } else if (kind === "c" && a && CATEGORY_MAP[a]) return md(categoryMd(a));
  else if (kind === "t" && a && tagIndex().has(a)) return md(tagMd(a));
  else if (kind === "trending" && !a) return md(trendingMd(50));
  return md("# Not found\n\nSee https://airepo.store/llms.txt\n", 404);
}
