/* AIRepo's own YouTube install videos (data/videos.json, built by scripts/videos.ts).
   A video counts only when YouTube serves it publicly (oEmbed check) and its scheduled time has passed. */
import list from "../data/videos.json" with { type: "json" };
import { canonId } from "./moved.ts";

export type Video = {
  id: string; repo: string; label: string; date: string; title: string | null; public: boolean; maxres?: boolean;
  /** from the video's public YouTube description (scripts/videos.ts): first two intro paragraphs, chapters, length in seconds */
  desc?: string; chapters?: { at: string; title: string }[]; seconds?: number;
};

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

const toSecs = (at: string) => at.split(":").reduce((s, p) => s * 60 + Number(p), 0);
/** "PT3M38S" */
const isoDuration = (s: number) => `PT${Math.floor(s / 60) ? `${Math.floor(s / 60)}M` : ""}${s % 60}S`;
/** chapter start offsets in seconds, for links like watch?v=…&t=26s */
export const chapterSecs = toSecs;

/** videoLd plus what the public description gives us: description, length, chapters as Clips (repo pages) */
export function videoLdFull(v: Video) {
  const ch = v.chapters ?? [];
  return {
    ...videoLd(v),
    contentUrl: videoUrl(v),
    ...(v.desc ? { description: v.desc } : {}),
    ...(v.seconds ? { duration: isoDuration(v.seconds) } : {}),
    ...(ch.length
      ? {
          hasPart: ch.map((c, i) => {
            const start = toSecs(c.at);
            const end = i + 1 < ch.length ? toSecs(ch[i + 1].at) : v.seconds;
            return { "@type": "Clip", name: c.title, startOffset: start, ...(end && end > start ? { endOffset: end } : {}), url: `${videoUrl(v)}&t=${start}s` };
          }),
        }
      : {}),
  };
}
