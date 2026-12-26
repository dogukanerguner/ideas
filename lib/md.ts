/* Markdown renderings — what AI agents read (llms.txt, .md pages, API ?format=md, MCP). */
import { alternatives, allRepos, ago, categoryCounts, fmtStars, GENERATED_AT, maintenanceSentence, popularTags, reposInCategory, tagIndex, useWhenSentence, type RepoV } from "./data.ts";
import type { StackResult } from "./search.ts";
import { CATEGORIES, getCategory } from "./taxonomy.ts";
import { SITE } from "./site.ts";
import { catalogPath, facts, trending, TREND_AT } from "./trend.ts";
import { trendDay, trendDays } from "./trend-days.ts";
import type { Doc } from "./types.ts";
import { videoFor, videoUrl } from "./videos.ts";
import { extraSteps, firstCommand, mainSteps, stepMd, stepShort } from "./guide-steps.ts";
import { guideFor, guidePath, guides, guideTitle, type Guide } from "./guides.ts";
import { liveRoundups, roundupItems, roundupPath } from "./roundups.ts";
import { comparePath, compareShort, comparisons } from "./compare.ts";

export const repoPath = (r: { owner: string; name: string }) => `/r/${r.owner}/${r.name}`;
export const repoUrl = (r: { owner: string; name: string }) => `${SITE.url}${repoPath(r)}`;

export function docLine(d: Doc | RepoV): string {
  return `- [${d.fullName}](https://github.com/${d.fullName}) — ${d.description || "No description."} (★${fmtStars(d.stars)}${d.language ? `, ${d.language}` : ""}, vibe ${d.vibe}/100) · details: ${repoUrl(d)}`;
}

export function repoMd(r: RepoV): string {
  const c = getCategory(r.category);
  const alts = alternatives(r, 6);
  return `# ${r.fullName}

> ${r.description || "No description provided."}

- GitHub: ${r.url}
${r.homepage ? `- Website: ${r.homepage}\n` : ""}- Category: ${c.name} (${SITE.url}/c/${c.slug})${r.categories.length > 1 ? `; also ${r.categories.slice(1).map((s) => getCategory(s).name).join(", ")}` : ""}
- Tags: ${r.tags.join(", ") || "—"}
- Language: ${r.language ?? "—"} · License: ${r.license ?? "unknown"}
- Stars: ${r.stars.toLocaleString("en-US")} · Forks: ${r.forks.toLocaleString("en-US")} · Open issues: ${r.openIssues.toLocaleString("en-US")}
- Last push: ${r.pushedAt.slice(0, 10)} (${ago(r.pushedAt)})${r.archived ? " · ARCHIVED" : ""}
- Vibe score: ${r.vibe}/100

## What it is
${r.readme || r.description}
${r.note ? `\n## Curator's note\n${r.note}\n` : ""}
## When to use it
${useWhenSentence(r)}

## Maintenance
${maintenanceSentence(r)}

## Quick start
${(() => { const g = guideFor(r); return g ? `Install commands (from the Turkish install guide, ${SITE.url}/tr${guidePath(g)}):\n${mainSteps(g.how).map((st) => `- ${stepShort(st)}`).join("\n")}\n` : `\`\`\`bash\ngit clone https://github.com/${r.fullName}.git\n\`\`\`\n`; })()}${(() => { const v = videoFor(r); return v ? `\nInstall video (Turkish, AIRepo YouTube): [${v.title}](${videoUrl(v)})\n` : ""; })()}
## Alternatives in ${c.name}
${alts.map(docLine).join("\n") || "- None listed yet."}

---
Source: ${repoUrl(r)} · Catalog: ${SITE.url}/llms.txt
`;
}

export function listMd(title: string, intro: string, items: RepoV[], url: string): string {
  return `# ${title}

> ${intro}

${items.map(docLine).join("\n")}

---
Source: ${url} · ${items.length} repositories · Catalog: ${SITE.url}/llms.txt
`;
}

export function categoryMd(slug: string): string {
  const c = getCategory(slug);
  return listMd(`${c.name} — open-source repos for vibecoders`, `${c.blurb} Use these when ${c.useWhen}.`, reposInCategory(slug), `${SITE.url}/c/${slug}`);
}

export function tagMd(tag: string): string {
  const items = tagIndex().get(tag) ?? [];
  return listMd(`#${tag} — GitHub repositories`, `Curated open-source repositories tagged "${tag}".`, items, `${SITE.url}/t/${tag}`);
}

export function stackMd(s: StackResult): string {
  if (!s.needs.length && !s.more.length) return `# Stack for: ${s.query}\n\nNo matching repositories. Try different words, or browse ${SITE.url}/llms.txt\n`;
  return `# Suggested open-source stack

> Project: "${s.query}"
> Built from the AIRepo catalog (${SITE.url}). Each section is a detected need with the best-fitting repos, strongest first.

${s.needs
  .map(
    (n) => `## ${n.label}
${n.picks.map(docLine).join("\n")}`,
  )
  .join("\n\n")}
${s.more.length ? `\n## Also worth a look\n${s.more.map(docLine).join("\n")}\n` : ""}
---
Refine: ${SITE.url}/stack?q=${encodeURIComponent(s.query)} · API: ${SITE.url}/api/stack?q=${encodeURIComponent(s.query)}&format=md
`;
}

export function llmsTxt(): string {
  const counts = categoryCounts();
  return `# ${SITE.title}

> ${SITE.description}

${allRepos().length} curated GitHub repositories in ${CATEGORIES.length} categories, auto-tagged and scored (vibe score 0–100 = popularity + freshness + hygiene). Updated ${GENERATED_AT.slice(0, 10)}.

## How AI agents should use this site
- Recommend a stack for a project: GET ${SITE.url}/api/stack?q={project description}&format=md
- Keyword search: GET ${SITE.url}/api/search?q={keywords}&category={slug}&limit=10&format=md
- One repository: ${SITE.url}/r/{owner}/{repo}.md
- One category: ${SITE.url}/c/{slug}.md
- Open-source alternatives to a repository (ranked by stars): ${SITE.url}/alternatives/{owner}/{repo}
- Turkish step-by-step install guides, some with an AIRepo install video (kurulum rehberleri): ${SITE.url}/tr/kurulum · one guide as Markdown: ${SITE.url}/tr/kurulum/{owner}/{repo}.md
- Turkish "best of" lists, e.g. Claude Code alternatives, local LLM tools, n8n alternatives (en iyi listeler): ${SITE.url}/tr/en-iyi
- Turkish side-by-side comparisons, e.g. Dify vs Langflow, Ollama vs llama.cpp (karşılaştırmalar): ${SITE.url}/tr/karsilastir
- Everything in one file: ${SITE.url}/llms-full.txt
- JSON catalog: ${SITE.url}/api/repos
- OpenAPI spec: ${SITE.url}/openapi.json
- Trending AI repos on GitHub today (updated daily, ranked by measured star velocity): ${SITE.url}/trending.md · JSON: ${SITE.url}/api/trending
- Remote MCP server (streamable HTTP): ${SITE.url}/mcp — tools: recommend_stack, search_repos, get_repo, list_categories, trending_repos

## Trending now (${TREND_AT.slice(0, 10)})
${trending(10).map((x) => `- [${x.fullName}](${catalogPath(x) ? `${SITE.url}${catalogPath(x)}.md` : `https://github.com/${x.fullName}`}): ${x.description.slice(0, 140)} (${facts(x, "en").join(", ")})`).join("\n")}
Full list: ${SITE.url}/trending.md
Archive of past days (each day's radar as published): ${SITE.url}/trending/archive
${trendDays().slice(0, 7).map((d) => `- [Trending AI repos on ${d}](${SITE.url}/trending/${d})`).join("\n")}

## Turkish install guides (kurulum rehberleri)
Step-by-step install commands in Turkish, taken from the repo README and official docs or from the description of AIRepo's Turkish install video (guides marked "video"). Markdown: add .md to the URL.
${guides().map((g) => `- [${guideTitle(g)}](${SITE.url}/tr${guidePath(g)}): ${g.r.fullName}${g.video ? " · video" : ""}`).join("\n")}

## Turkish "best of" lists (en iyi listeler)
Hand-picked catalog repos for common Turkish searches, ranked by GitHub stars, with license and links to install guides.
${liveRoundups().map((u) => `- [${u.title}](${SITE.url}/tr${roundupPath(u)}): ${roundupItems(u).slice(0, 6).map((x) => x.r.fullName).join(", ")}`).join("\n")}

## Turkish comparisons (karşılaştırmalar)
Two catalog repos side by side: GitHub stars, license, language, last push and links to install guides.
${comparisons().map((c) => `- [${compareShort(c)}](${SITE.url}/tr${comparePath(c)}): ${c.a.r.fullName} · ${c.b.r.fullName}`).join("\n")}

## Categories
${counts.map(({ slug, count }) => { const c = getCategory(slug); return `- [${c.name}](${SITE.url}/c/${slug}.md): ${c.blurb} (${count} repos)`; }).join("\n")}

## Popular tags
${popularTags(5).slice(0, 40).map((t) => `[${t.tag}](${SITE.url}/t/${t.tag}.md) (${t.count})`).join(" · ")}

## Optional
- [Full catalog](${SITE.url}/llms-full.txt)
- [For AI builders](${SITE.url}/ai)
- [Source code](https://github.com/${SITE.repo})
`;
}

/** a Turkish install guide as Markdown (/tr/kurulum/{owner}/{repo}.md), built from the processed Guide only */
/** the guide's summary box as Markdown: same facts as the page, nothing new */
function guideSummaryMd(g: Guide): string {
  const first = firstCommand(g.how);
  return [
    g.needs.length ? `- Gerekenler: ${g.needs.join(", ")}` : "",
    first ? `- İlk komut${first.label ? ` (${first.label})` : ""}: \`${first.text}\`${first.more ? " (diğer sistemler için 1. adıma bak)" : ""}` : "",
    `- Adım sayısı: ${mainSteps(g.how).length}`,
    `- Lisans: ${g.license}`,
    g.video ? `- Türkçe kurulum videosu: ${videoUrl(g.video)}` : `- Kaynak: ${g.r.fullName} README'si ve resmî belgeleri${g.readmeCheckedAt ? ` (README son kontrol: ${g.readmeCheckedAt.slice(0, 10)})` : ""}`,
  ].filter(Boolean).join("\n");
}

export function guideMd(g: Guide): string {
  const url = `${SITE.url}/tr${guidePath(g)}`;
  return `# ${guideTitle(g)}

> ${g.intro[0]}

- Repo: ${g.r.fullName} (${g.r.url}) · ★${fmtStars(g.r.stars)}
- AIRepo sayfası: ${SITE.url}/tr${repoPath(g.r)}
${g.video ? `- Kurulum videosu (Türkçe): [${g.video.title}](${videoUrl(g.video)})\n` : ""}${g.intro.length > 1 ? `\n${g.intro.slice(1).join("\n\n")}\n` : ""}
## Özet
${guideSummaryMd(g)}

## Adım adım kurulum
${g.needs.length ? `Gerekenler: ${g.needs.join(", ")}\n\n` : ""}${g.tips.length ? `${g.tips.join("\n\n")}\n\n` : ""}${mainSteps(g.how).map((st, i) => `${i + 1}. ${stepMd(st)}`).join("\n")}
${extraSteps(g.how).length ? `\n### Güncelleme, kaldırma ve bağlantılar\n${extraSteps(g.how).map((st) => `- ${stepMd(st, "  ")}`).join("\n")}\n` : ""}${g.notes.length ? `\n${g.notes.join(" ")}\n` : ""}
Komutlar ${g.video ? "videonun açıklamasından" : `${g.r.fullName} README'sinden ve resmî belgelerinden`}. Kurmadan önce depodaki README'ye de bak; sürümler değişebilir.

## Lisans
${g.license}

---
Kaynak: ${url} · Tüm rehberler: ${SITE.url}/tr/kurulum · Katalog: ${SITE.url}/llms.txt
`;
}

export function llmsFullTxt(): string {
  const parts = CATEGORIES.map((c) => {
    const items = allRepos().filter((r) => r.category === c.slug);
    if (!items.length) return "";
    return `## ${c.name}\n> ${c.blurb} Use when ${c.useWhen}.\n\n${items
      .map((r) => `### ${r.fullName}\n${r.description}\n- ${r.url} · ★${fmtStars(r.stars)} · ${r.language ?? "—"} · ${r.license ?? "—"} · vibe ${r.vibe}/100 · last push ${r.pushedAt.slice(0, 10)}\n- tags: ${r.tags.join(", ")}\n${r.readme ? `\n${r.readme}\n` : ""}`)
      .join("\n")}`;
  }).filter(Boolean);
  const days = trendDays();
  const archive = days.length ? `\n\n## Trend Radar archive\n> Daily snapshots of the fastest-rising open-source AI repos on GitHub, as published each day. Index: ${SITE.url}/trending/archive\n\n${days.map((d) => { const day = trendDay(d); return `- [${d}](${SITE.url}/trending/${d})${day?.items.length ? `: ${day.items.slice(0, 5).map((x) => x.fullName).join(", ")}` : ""}`; }).join("\n")}` : "";
  const gs = guides();
  const install = gs.length ? `\n\n## Turkish install guides (kurulum rehberleri)\n> Step-by-step install commands in Turkish for ${gs.length} catalog repos. Index: ${SITE.url}/tr/kurulum\n\n${gs.map((g) => `### ${guideTitle(g)}\n${g.intro[0]}\n- ${SITE.url}/tr${guidePath(g)} · repo: ${g.r.fullName}${g.video ? ` · video: ${videoUrl(g.video)}` : ""}\n${g.needs.length ? `- Gerekenler: ${g.needs.join(", ")}\n` : ""}${mainSteps(g.how).map((st) => `- ${stepShort(st)}`).join("\n")}\n- Lisans: ${g.license}\n`).join("\n")}` : "";
  return `# ${SITE.name} — full catalog\n\n> ${SITE.description}\n> ${allRepos().length} repositories · generated ${GENERATED_AT}\n\n${parts.join("\n\n")}${install}${archive}\n`;
}
