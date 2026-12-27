// Parser for AIRepo install-video descriptions, shared by scripts/guides.ts (public YouTube description)
// and scripts/guides-pre.ts (the same description in the local channel folder, before the video is public).
// Format: intro paragraphs, "⏱️ Bölümler" chapter lines, a "💻 Komutlar" block, then a sources paragraph.
import { isSource } from "../lib/guide-steps.ts";

export type Parsed = { intro: string[]; chapters: { at: string; title: string }[]; commands: string[]; notes: string[] };

const URL_RE = /https?:\/\//;
export function parse(d: string): Parsed | null {
  const lines = d.split("\n");
  const block = (head: RegExp) => {
    const i = lines.findIndex((l) => head.test(l));
    if (i < 0) return [];
    const out: string[] = [];
    // trimEnd only: an indented line is a Python/JS body line and keeps its indentation
    for (const l of lines.slice(i + 1)) { if (!l.trim()) break; out.push(l.trimEnd()); }
    return out;
  };
  const stop = lines.findIndex((l) => URL_RE.test(l) || /^(⏱️|💻)/.test(l));
  const intro = lines.slice(0, stop < 0 ? lines.length : stop).join("\n").split(/\n\s*\n/).map((p) => p.trim()).filter((p) => p && !URL_RE.test(p));
  const chapters = block(/^⏱️/).map((l) => l.match(/^(\d+:\d\d)\s+(.+)$/)).filter((m): m is RegExpMatchArray => !!m).map((m) => ({ at: m[1], title: m[2] }));
  const commands = block(/^💻/);
  // the paragraph after the command block that names sources ("… README'sinden alınmıştır") — kept as a note, never rewritten
  const ci = lines.findIndex((l) => /^💻/.test(l));
  const notes: string[] = [];
  if (ci >= 0) {
    let j = ci + 1;
    while (j < lines.length && lines[j].trim()) j++;
    let p: string[] = [];
    // a code snippet right after the command block is not a sources note: skip it (joined into one line it is unreadable)
    do {
      while (j < lines.length && !lines[j].trim()) j++;
      p = [];
      while (j < lines.length && lines[j].trim()) p.push(lines[j++].trim());
    } while (p.some((l) => isSource(l)));
    const s = p.join(" ");
    if (s && !/^AIRepo:|^#/.test(s) && !URL_RE.test(s)) notes.push(s);
  }
  if (!commands.length || !intro.length) return null;
  return { intro, chapters, commands, notes };
}
