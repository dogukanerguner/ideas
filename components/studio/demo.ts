import type { Lang, Storyboard } from "./schema";

const E = { sub: "", items: [], prompt: "", done: "", left: "", leftBig: "", right: "", rightBig: "" };

/** Canned storyboard for the no-key demo: shows every scene kind without calling any API. */
export function demoStoryboard(lang: Lang): Storyboard {
  if (lang === "tr")
    return {
      title: "AIRepo Studio demosu",
      scenes: [
        { ...E, kind: "kinetic", headline: "", narration: "", items: ["KAMERA | YOK.", "STOK VİDEO | YOK.", "SADECE | KOD."] },
        { ...E, kind: "title", headline: "AIRepo Studio", sub: "Bir prompt yaz, video çıksın", narration: "" },
        { ...E, kind: "terminal", headline: "", narration: "", prompt: "Bu repoyu 30 saniyelik bir videoya çevir", done: "✓ video.mp4 hazır" },
        { ...E, kind: "bullets", headline: "Nasıl çalışır?", narration: "", items: ["Prompt, site ya da repo ver", "Senaryoyu yapay zekâ yazar", "Ses ve video tarayıcıda oluşur"] },
        { ...E, kind: "compare", headline: "Video başına maliyet", narration: "", left: "Ajans çekimi", leftBig: "Günler", right: "Studio", rightBig: "Dakikalar" },
        { ...E, kind: "cta", headline: "Sen de dene", sub: "airepo.store/studio", narration: "" },
      ],
    };
  return {
    title: "AIRepo Studio demo",
    scenes: [
      { ...E, kind: "kinetic", headline: "", narration: "", items: ["NO | CAMERA.", "NO STOCK | FOOTAGE.", "JUST | CODE."] },
      { ...E, kind: "title", headline: "AIRepo Studio", sub: "Write a prompt, get a video", narration: "" },
      { ...E, kind: "terminal", headline: "", narration: "", prompt: "Turn this repo into a 30 second video", done: "✓ video.mp4 ready" },
      { ...E, kind: "bullets", headline: "How it works", narration: "", items: ["Give a prompt, site or repo", "AI writes the storyboard", "Voice and video render in your browser"] },
      { ...E, kind: "compare", headline: "Time per video", narration: "", left: "Agency shoot", leftBig: "Days", right: "Studio", rightBig: "Minutes" },
      { ...E, kind: "cta", headline: "Try it yourself", sub: "airepo.store/studio", narration: "" },
    ],
  };
}
