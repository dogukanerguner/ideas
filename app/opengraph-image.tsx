import { allRepos } from "@/lib/data";
import { fmtStars } from "@/lib/data";
import { OG_SIZE, paletteOg } from "@/lib/og";
import { getCategory } from "@/lib/taxonomy";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "AIRepo — your AI agent's repo store";

export default function OG() {
  const top = [...allRepos()].sort((a, b) => b.vibe - a.vibe).slice(0, 4);
  return paletteOg({
    query: "Your AI agent's repo store.",
    rows: top.map((r, i) => ({ title: r.name, sub: r.description, right: `${fmtStars(r.stars)} stars`, color: getCategory(r.category).color, selected: i === 0 })),
    footer: `airepo.store · ${allRepos().length} repos`,
  });
}
