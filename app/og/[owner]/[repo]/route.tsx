import { alternatives, allRepos, fmtStars, getRepo } from "@/lib/data";
import { paletteOg } from "@/lib/og";
import { getCategory } from "@/lib/taxonomy";

/** Per-repo social card, shared by the English and Turkish pages: /og/{owner}/{repo} */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return allRepos().map((r) => ({ owner: r.owner, repo: r.name }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ owner: string; repo: string }> }) {
  const { owner, repo } = await params;
  const r = getRepo(owner, repo);
  if (!r) return new Response("Not found", { status: 404 });
  const c = getCategory(r.category);
  const alts = alternatives(r, 3);
  return paletteOg({
    query: r.fullName,
    rows: [
      { title: r.name, sub: r.description, right: `${fmtStars(r.stars)} stars`, color: c.color, selected: true },
      ...alts.map((a) => ({ title: a.name, sub: a.description, right: `${fmtStars(a.stars)} stars`, color: getCategory(a.category).color })),
    ],
    footer: `${c.name} · vibe ${r.vibe}/100 · airepo.store`,
  });
}
