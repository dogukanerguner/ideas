import { categoryCounts } from "@/lib/data";
import { categoryCard } from "@/lib/og-cards";

/** Per-category social card for the English pages: /og/c/{slug} (Turkish: /og/c/{slug}/tr) */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return categoryCounts().filter((c) => c.count).map((c) => ({ slug: c.slug }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return categoryCard(slug, "en");
}
