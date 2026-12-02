import { allRepos, fmtStars } from "@/lib/data";
import { isLang, LANGS } from "@/lib/i18n";
import { OG_SIZE, paletteOg } from "@/lib/og";
import { getCategory } from "@/lib/taxonomy";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "AIRepo — your AI agent's repo store";

export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

export default async function OG({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const tr = isLang(lang) && lang === "tr";
  const top = [...allRepos()].sort((a, b) => b.vibe - a.vibe).slice(0, 4);
  return paletteOg({
    query: tr ? "Yapay zeka ajaninin repo marketi." : "Your AI agent's repo store.",
    rows: top.map((r, i) => ({ title: r.name, sub: r.description, right: `${fmtStars(r.stars)} ${tr ? "yildiz" : "stars"}`, color: getCategory(r.category).color, selected: i === 0 })),
    footer: `airepo.store · ${allRepos().length} repo${tr ? "" : "s"}`,
  });
}
