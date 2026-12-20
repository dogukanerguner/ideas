import { categoryCounts, fmtStars, reposInCategory } from "@/lib/data";
import { paletteOg } from "@/lib/og";
import { CATEGORY_MAP, getCategory } from "@/lib/taxonomy";

/** Per-category social card, shared by the English and Turkish pages: /og/c/{slug} */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return categoryCounts().filter((c) => c.count).map((c) => ({ slug: c.slug }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = CATEGORY_MAP[slug];
  if (!c) return new Response("Not found", { status: 404 });
  const items = reposInCategory(slug);
  const count = categoryCounts().find((x) => x.slug === slug)?.count ?? items.length;
  return paletteOg({
    query: `${c.name} · ${count} repos`,
    rows: items.slice(0, 4).map((r, i) => ({ title: r.name, sub: r.description, right: `${fmtStars(r.stars)} stars`, color: getCategory(r.category).color, selected: i === 0 })),
    footer: `${c.name} · airepo.store`,
  });
}
