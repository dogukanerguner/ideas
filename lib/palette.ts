import { allDocs, categoryCounts, popularTags } from "./data.ts";
import { catL, type Lang } from "./i18n.ts";
import { getCategory } from "./taxonomy.ts";
import type { PaletteData } from "../components/Palette.tsx";

export function paletteData(lang: Lang = "en"): PaletteData {
  return {
    docs: allDocs().map(({ readme: _r, ...d }) => d),
    cats: categoryCounts().filter((c) => c.count).map(({ slug, count }) => {
      const c = catL(getCategory(slug), lang);
      return { slug, name: c.name, color: c.color, glyph: c.glyph, count };
    }),
    tags: popularTags(2).slice(0, 150),
  };
}
