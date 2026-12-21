/* Turkish install guides: /tr/kurulum/{owner}/{repo}.
   Built from data/guides.json (scripts/guides.ts), i.e. the description of AIRepo's own published install video:
   intro, chapters and the "💻 Komutlar" block, word for word. A guide exists only while its video is public and due. */
import list from "../data/guides.json" with { type: "json" };
import { getRepo, type RepoV } from "./data.ts";
import { videoFor, type Video } from "./videos.ts";

type Raw = { id: string; repo: string; intro: string[]; chapters: { at: string; title: string }[]; commands: string[]; notes: string[]; fetchedAt: string };
export type Guide = Raw & { r: RepoV; video: Video; tool: string; steps: string[]; needs: string[] };

/** "OmniRoute Kurulum: Limit Bitince…" → "OmniRoute" */
const toolName = (title: string, fallback: string) => title.match(/^(.+?)\s+Kurulum/i)?.[1]?.trim() || fallback;

let cache: Guide[] | undefined;
export function guides(): Guide[] {
  if (cache) return cache;
  const out: Guide[] = [];
  for (const g of list as Raw[]) {
    const [owner, name] = g.repo.split("/");
    const r = getRepo(owner, name);
    if (!r) continue;
    const video = videoFor(r);
    if (!video || video.id !== g.id || !video.title) continue;
    const needs = g.commands.filter((c) => /^Gerekenler\s*:/i.test(c)).map((c) => c.replace(/^Gerekenler\s*:\s*/i, ""));
    const steps = g.commands.filter((c) => !/^Gerekenler\s*:/i.test(c));
    out.push({ ...g, r, video, tool: toolName(video.title, r.name), steps, needs });
  }
  cache = out.sort((a, b) => b.video.date.localeCompare(a.video.date));
  return cache;
}

export function guideFor(r: { owner: string; name: string }): Guide | undefined {
  const k = `${r.owner}/${r.name}`.toLowerCase();
  return guides().find((g) => g.r.fullName.toLowerCase() === k);
}

export const guidePath = (g: { r: { owner: string; name: string } }) => `/kurulum/${g.r.owner}/${g.r.name}`;
export const guideTitle = (g: Guide) => `${g.tool} Kurulumu (Türkçe): adım adım`;

/** "1:16" → 76 */
export const secs = (at: string) => at.split(":").reduce((s, p) => s * 60 + Number(p), 0);
