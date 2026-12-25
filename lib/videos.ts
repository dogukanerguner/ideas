/* AIRepo's own YouTube install videos (data/videos.json, built by scripts/videos.ts).
   A video counts only when YouTube serves it publicly (oEmbed check) and its scheduled time has passed. */
import list from "../data/videos.json" with { type: "json" };
import { canonId } from "./moved.ts";

export type Video = { id: string; repo: string; label: string; date: string; title: string | null; public: boolean; maxres?: boolean };

const ALL = list as Video[];

export const videoUrl = (v: Video) => `https://www.youtube.com/watch?v=${v.id}`;
export const videoThumb = (v: Video) => `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`;
/** the largest thumbnail YouTube serves for this video: maxresdefault (1280×720) when scripts/videos.ts saw it, else hqdefault (480×360) */
export const videoImage = (v: Video) =>
  v.maxres ? { url: `https://i.ytimg.com/vi/${v.id}/maxresdefault.jpg`, width: 1280, height: 720 } : { url: videoThumb(v), width: 480, height: 360 };

/** the newest public install video for a repo, if any */
export function videoFor(r: { fullName: string }): Video | undefined {
  const key = canonId(r.fullName);
  const now = Date.now();
  return ALL.filter((v) => v.public && v.title && canonId(v.repo) === key && Date.parse(v.date) <= now).sort((a, b) => b.date.localeCompare(a.date))[0];
}

/** schema.org VideoObject from fields we actually have */
export function videoLd(v: Video) {
  return {
    "@type": "VideoObject",
    name: v.title,
    url: videoUrl(v),
    embedUrl: `https://www.youtube.com/embed/${v.id}`,
    thumbnailUrl: videoThumb(v),
    uploadDate: v.date,
    inLanguage: "tr",
    publisher: { "@type": "Organization", name: "AIRepo", url: "https://www.youtube.com/@airepostore" },
  };
}
