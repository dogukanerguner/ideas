/* Turkish install guides: /tr/kurulum/{owner}/{repo}.
   Two sources, both the description of AIRepo's own install video (intro, chapters and the "💻 Komutlar" block, word for word):
   - data/guides.json (scripts/guides.ts): the public YouTube description, once the video is out;
   - data/guides-pre.json (scripts/guides-pre.ts): the same description before the video is public, checked against the repo README.
   The public entry wins. A scheduled video is never linked or embedded: `video` is set only when videoFor() says it is public. */
import list from "../data/guides.json" with { type: "json" };
import pre from "../data/guides-pre.json" with { type: "json" };
import { getRepo, type RepoV } from "./data.ts";
import { toSteps, type Step } from "./guide-steps.ts";
import { canonId } from "./moved.ts";
import { videoFor, type Video } from "./videos.ts";

type Raw = { id?: string; repo: string; title?: string; intro: string[]; chapters: { at: string; title: string }[]; commands: string[]; notes: string[]; fetchedAt: string; readmeCheckedAt?: string; licenseParas?: string[] };
/** steps: the command lines as written · how: the same lines as real steps (runnable parts split from explanation, see guide-steps.ts) ·
    tips: explanation lines before the first real step */
export type Guide = Raw & { key: string; r: RepoV; video?: Video; tool: string; steps: string[]; how: Step[]; tips: string[]; needs: string[]; license: string };

/** "OmniRoute Kurulum: Limit Bitince…" → "OmniRoute" */
const toolName = (title: string | null | undefined, fallback: string) => title?.match(/^(.+?)\s+Kurulum/i)?.[1]?.trim() || fallback;

/** sentences that describe the video itself ("Bu videoda … kuruyoruz", "Videodaki …"): dropped while there is no public video */
const ABOUT_VIDEO = /(^|\s)(bu videon?\w*|videoda\w*|izlediğin bu|bu kanal\w*)|\b\w+[ıiuü]yoruz\b/i;
const sentences = (p: string) => p.split(/(?<=[.!?])\s+(?=[A-ZÇĞİÖŞÜ"“0-9])/);
/** the channel's own benchmark notes ("Kendi testim (Apple M3 …)") belong next to the video that shows them */
const OWN_TEST = /kendi (bilgisayarımda|testim)/i;
const withoutVideoTalk = (ps: string[]) => ps.filter((p) => !OWN_TEST.test(p)).map((p) => sentences(p).filter((s) => !ABOUT_VIDEO.test(s)).join(" ").trim()).filter(Boolean);

const OSI = new Set(["MIT", "Apache-2.0", "GPL-3.0", "GPL-2.0", "AGPL-3.0", "LGPL-3.0", "LGPL-2.1", "BSD-3-Clause", "BSD-2-Clause", "MPL-2.0", "ISC", "Unlicense", "0BSD"]);
/** license answer: the description's own license paragraph (it names ELv2, fair-code, PolyForm … exactly), else GitHub's SPDX id */
const LIC = "(?:MIT|Apache[- ]2\\.0|A?GPL-[23]\\.0|LGPL-[23]\\.[01]|ISC|Unlicense|BSD-[23]-Clause|MPL-2\\.0)";
const TERMS = /ücretsiz|satamazsın|ticari|kullanabilirsin|hizmet|şirket|kişisel|OSI|açık/i;
function licenseText(paras: string[], intro: string[], r: RepoV): string {
  // every sentence naming the license, plus the conditions right after it ("… ama hizmet olarak satamazsın")
  const own: string[] = [];
  for (const p of paras) {
    let on = false;
    for (const s of sentences(p)) {
      if (ABOUT_VIDEO.test(s)) { on = false; continue; }
      on = /lisans/i.test(s) || (on && TERMS.test(s));
      if (on) own.push(s);
    }
  }
  if (own.length) return own.join(" ");
  // "açık kaynak (MIT veya Unlicense)" in the description, written from the repo's LICENSE file
  const named = intro.join(" ").match(new RegExp(`\\((${LIC}(?:\\s*(?:veya|ya da|,|/)\\s*${LIC})*)\\)`))?.[1];
  if (named) return `Lisansı ${named}, yani açık kaynak.`;
  if (!r.license) return "GitHub'da tanınan bir lisans görünmüyor; kullanmadan önce depodaki LICENSE dosyasına bak.";
  if (r.license === "Other") return "GitHub lisansı \"Other\" olarak gösteriyor; koşullar için depodaki LICENSE dosyasını oku.";
  return OSI.has(r.license) ? `Lisansı ${r.license}, yani açık kaynak.` : `GitHub'daki lisansı: ${r.license}.`;
}

let cache: Guide[] | undefined;
export function guides(): Guide[] {
  if (cache) return cache;
  const out = new Map<string, Guide>();
  const add = (g: Raw, fromYoutube: boolean) => {
    const [owner, name] = g.repo.split("/");
    const r = getRepo(owner, name);
    if (!r) return;
    const key = canonId(r.fullName);
    if (out.has(key)) return;
    const v = videoFor(r);
    // a YouTube-built guide belongs to that exact video; a pre-video guide shows whichever install video is public now
    const video = v && v.title && (!fromYoutube || v.id === g.id) ? v : undefined;
    if (fromYoutube && !video) return;
    const intro = video ? g.intro : withoutVideoTalk(g.intro);
    const notes = video ? g.notes : g.notes.filter((n) => !/aldım|görüntü|görsel/i.test(n));
    if (!intro.length) return;
    const NEEDS = /^Gereken(?:ler)?\s*:\s*/i; // "Gerekenler:" and "Gereken:"
    const needs = g.commands.filter((c) => NEEDS.test(c)).map((c) => c.replace(NEEDS, ""));
    const steps = g.commands.filter((c) => !NEEDS.test(c));
    const tool = toolName(video?.title ?? g.title, r.name);
    const { steps: how, tips } = toSteps(steps, [r.name, tool]);
    out.set(key, { ...g, intro, notes, key, r, video, tool, steps, how, tips, needs, license: licenseText(g.licenseParas ?? g.intro, g.intro, r) });
  };
  for (const g of list as Raw[]) add(g, true);
  for (const g of pre as Raw[]) add(g, false);
  // guides with a public video first (newest first), then the rest by stars
  cache = [...out.values()].sort((a, b) => (a.video && b.video ? b.video.date.localeCompare(a.video.date) : a.video ? -1 : b.video ? 1 : b.r.stars - a.r.stars));
  return cache;
}

export function guideFor(r: { owner: string; name: string }): Guide | undefined {
  const k = canonId(`${r.owner}/${r.name}`);
  return guides().find((g) => g.key === k);
}

export const guidePath = (g: { r: { owner: string; name: string } }) => `/kurulum/${g.r.owner}/${g.r.name}`;
export const guideTitle = (g: Guide) => `${g.tool} Kurulumu (Türkçe): adım adım`;

/** "1:16" → 76 */
export const secs = (at: string) => at.split(":").reduce((s, p) => s * 60 + Number(p), 0);
