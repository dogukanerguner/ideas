import { z } from "zod/v4";

/** One storyboard scene. Flat on purpose: every provider's strict JSON mode accepts it. Unused fields are "" or []. */
export const SceneSchema = z.object({
  kind: z.enum(["title", "kinetic", "terminal", "compare", "bullets", "repo", "cta"]),
  narration: z.string(),
  headline: z.string(),
  sub: z.string(),
  items: z.array(z.string()),
  prompt: z.string(),
  done: z.string(),
  left: z.string(),
  leftBig: z.string(),
  right: z.string(),
  rightBig: z.string(),
});
export const StoryboardSchema = z.object({ title: z.string(), scenes: z.array(SceneSchema) });

export type Scene = z.infer<typeof SceneSchema>;
export type Storyboard = z.infer<typeof StoryboardSchema>;

export type Aspect = "9:16" | "16:9" | "1:1";
export type VideoType = "explainer" | "repo" | "launch" | "list";
export type Lang = "tr" | "en";

export type Word = { w: string; s: number; e: number };
/** A voiced scene: the audio blob URL, its length and word timings from ElevenLabs. */
export type Voiced = { url: string; dur: number; words: Word[] };

export type RepoFacts = { fullName: string; description: string; stars: number; license: string; language: string; install?: string };

export type VideoProps = {
  sb: Storyboard;
  aspect: Aspect;
  voice: (Voiced | null)[];
  repo: RepoFacts | null;
  lang: Lang;
};

export const FPS = 30;
export const SIZE: Record<Aspect, { width: number; height: number }> = {
  "9:16": { width: 1080, height: 1920 },
  "16:9": { width: 1920, height: 1080 },
  "1:1": { width: 1080, height: 1080 },
};

/** Seconds a scene lasts with no voice (demo mode) — also the floor when voiced. */
export const MIN_DUR: Record<Scene["kind"], number> = { title: 2.4, kinetic: 1.4, terminal: 5.5, compare: 5.5, bullets: 4, repo: 3.5, cta: 3 };

export function sceneDur(s: Scene, v: Voiced | null): number {
  const floor = s.kind === "kinetic" ? Math.max(2.4, 1.3 * Math.max(1, Math.min(4, s.items.length))) : MIN_DUR[s.kind];
  return v ? Math.max(v.dur + 0.35, Math.min(floor, v.dur + 1.2)) : floor;
}

export function totalFrames(p: Pick<VideoProps, "sb" | "voice">): number {
  return Math.max(1, p.sb.scenes.reduce((a, s, i) => a + Math.round(sceneDur(s, p.voice[i] ?? null) * FPS), 0));
}
