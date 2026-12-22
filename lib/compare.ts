/* Turkish "X vs Y" comparisons: /tr/karsilastir/{a}-vs-{b}.
   Hand-picked pairs of catalog repos that people search for together. Every fact on the page (stars, license,
   language, last push, description, tags) comes from the catalog (data/index.json); the summary sentences are
   generated from those fields only and never claim anything about features or quality. A pair is published only
   while both repos are in the catalog and not archived. */
import { getRepo, hasAlternativesPage, type RepoV } from "./data.ts";
import { guideFor, guidePath, type Guide } from "./guides.ts";
import { num } from "./i18n.ts";
import { isOsiLicense } from "./roundups.ts";
import { videoFor, type Video } from "./videos.ts";

type Pair = { a: string; b: string; keywords?: string[] };

/** "owner/name" pairs; slug is built from the repo names */
const PAIRS: Pair[] = [
  { a: "langgenius/dify", b: "langflow-ai/langflow", keywords: ["dify alternatifi", "langflow alternatifi"] },
  { a: "ollama/ollama", b: "ggml-org/llama.cpp", keywords: ["yerel llm", "ollama alternatifi"] },
  { a: "ollama/ollama", b: "vllm-project/vllm", keywords: ["yerel llm sunucusu", "llm api sunucusu"] },
  { a: "n8n-io/n8n", b: "activepieces/activepieces", keywords: ["n8n alternatifi", "zapier alternatifi"] },
  { a: "n8n-io/n8n", b: "node-red/node-red", keywords: ["n8n alternatifi", "iş akışı otomasyonu"] },
  { a: "anomalyco/opencode", b: "openai/codex", keywords: ["kodlama ajanı", "codex cli alternatifi"] },
  { a: "anthropics/claude-code", b: "anomalyco/opencode", keywords: ["claude code alternatifi", "opencode claude code"] },
  { a: "anthropics/claude-code", b: "openai/codex", keywords: ["claude code codex", "kodlama ajanı karşılaştırma"] },
  { a: "Comfy-Org/ComfyUI", b: "invoke-ai/InvokeAI", keywords: ["comfyui alternatifi", "yapay zeka resim üretme"] },
  { a: "coollabsio/coolify", b: "Dokploy/dokploy", keywords: ["coolify alternatifi", "vercel alternatifi kendi sunucun"] },
  { a: "supabase/supabase", b: "appwrite/appwrite", keywords: ["supabase alternatifi", "firebase alternatifi"] },
  { a: "excalidraw/excalidraw", b: "tldraw/tldraw", keywords: ["excalidraw alternatifi", "beyaz tahta uygulaması"] },
];

export type Side = { r: RepoV; guide?: Guide; video?: Video };
export type Compare = { slug: string; a: Side; b: Side; keywords: string[] };

const slugOf = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const side = (id: string): Side | undefined => {
  const [o, n] = id.split("/");
  const r = getRepo(o, n);
  if (!r || r.archived) return undefined;
  return { r, guide: guideFor(r), video: videoFor(r) };
};

let cache: Compare[] | undefined;
export function comparisons(): Compare[] {
  if (cache) return cache;
  cache = [];
  for (const p of PAIRS) {
    const a = side(p.a), b = side(p.b);
    if (!a || !b) continue;
    const slug = `${slugOf(a.r.name)}-vs-${slugOf(b.r.name)}`;
    const base = [`${a.r.name} vs ${b.r.name}`, `${b.r.name} vs ${a.r.name}`, `${a.r.name} ${b.r.name} karşılaştırma`, `${a.r.name} ${b.r.name} farkı`];
    cache.push({ slug, a, b, keywords: [...base, ...(p.keywords ?? [])] });
  }
  return cache;
}

export const comparison = (slug: string) => comparisons().find((c) => c.slug === slug);
export const comparePath = (c: Compare) => `/karsilastir/${c.slug}`;
export const compareTitle = (c: Compare) => `${c.a.r.name} vs ${c.b.r.name}: karşılaştırma`;
export const compareShort = (c: Compare) => `${c.a.r.name} vs ${c.b.r.name}`;
/** comparisons a repo is part of */
export const comparisonsFor = (r: { fullName: string }) => {
  const k = r.fullName.toLowerCase();
  return comparisons().filter((c) => c.a.r.fullName.toLowerCase() === k || c.b.r.fullName.toLowerCase() === k);
};
/** comparisons whose two repos are both in the given id list (for roundup pages) */
export const comparisonsWithin = (ids: string[]) => {
  const s = new Set(ids.map((x) => x.toLowerCase()));
  return comparisons().filter((c) => s.has(c.a.r.fullName.toLowerCase()) && s.has(c.b.r.fullName.toLowerCase()));
};

export const licTr = (l: string | null) => (l ? (l === "Other" ? "Diğer (LICENSE dosyasına bak)" : l) : "belirtilmemiş");
const day = (iso: string) => iso.slice(0, 10).split("-").reverse().join(".");

/** neutral sentences built only from catalog fields */
export function summary(c: Compare): string[] {
  const { a, b } = c;
  const [hi, lo] = a.r.stars >= b.r.stars ? [a.r, b.r] : [b.r, a.r];
  const out: string[] = [];
  const ratio = lo.stars ? hi.stars / lo.stars : 0;
  out.push(
    ratio >= 1.15
      ? `GitHub yıldızına göre ${hi.name} daha popüler: ★ ${num("tr", hi.stars)}, ${lo.name} ise ★ ${num("tr", lo.stars)}.`
      : `İkisinin GitHub yıldız sayısı birbirine yakın: ${hi.name} ★ ${num("tr", hi.stars)}, ${lo.name} ★ ${num("tr", lo.stars)}.`,
  );
  if (a.r.license && a.r.license === b.r.license && a.r.license !== "Other") out.push(`İkisinin de GitHub'da görünen lisansı ${a.r.license}.`);
  else out.push(`GitHub'da görünen lisanslar: ${a.r.name} için ${licTr(a.r.license)}, ${b.r.name} için ${licTr(b.r.license)}.`);
  if (a.r.language && b.r.language) {
    out.push(a.r.language === b.r.language ? `İkisi de ağırlıklı olarak ${a.r.language} ile yazılmış.` : `${a.r.name} ağırlıklı olarak ${a.r.language}, ${b.r.name} ise ${b.r.language} ile yazılmış.`);
  }
  out.push(`Son kod güncellemesi: ${a.r.name} ${day(a.r.pushedAt)}, ${b.r.name} ${day(b.r.pushedAt)}.`);
  const tags = sharedTags(c);
  if (tags.length) out.push(`AIRepo kataloğundaki ortak etiketleri: ${tags.slice(0, 6).join(", ")}.`);
  return out;
}

export function sharedTags(c: Compare): string[] {
  const s = new Set(c.b.r.tags);
  return c.a.r.tags.filter((t) => s.has(t));
}

/** questions answered only from catalog data */
export function compareFaq(c: Compare) {
  const { a, b } = c;
  const [hi, lo] = a.r.stars >= b.r.stars ? [a.r, b.r] : [b.r, a.r];
  const lic = (r: RepoV) =>
    !r.license ? `${r.name} deposunda GitHub'ın tanıdığı bir lisans belirtilmiyor` : r.license === "Other" ? `${r.name} için GitHub lisansı "Other" gösteriyor (ek koşullar olabilir, LICENSE dosyasını oku)` : `${r.name}: ${r.license}${isOsiLicense(r.license) ? " (açık kaynak lisansı)" : ""}`;
  const vids = [a, b].filter((x) => x.guide?.video);
  return [
    { q: `${a.r.name} ve ${b.r.name}: hangisi daha popüler?`, a: `GitHub yıldız sayısına göre ${hi.name} önde: ★ ${num("tr", hi.stars)}; ${lo.name}: ★ ${num("tr", lo.stars)}. Yıldız sayısı popülerliği gösterir, hangisinin senin işine daha uygun olduğunu değil.` },
    { q: `${a.r.name} ve ${b.r.name} açık kaynak mı, lisansları ne?`, a: `${lic(a.r)}; ${lic(b.r)}. Ticari kullanımdan önce her iki deponun LICENSE dosyasına bak.` },
    { q: "Hangisi daha yakın zamanda güncellendi?", a: `GitHub'daki son kod güncellemesi: ${a.r.name} ${day(a.r.pushedAt)}, ${b.r.name} ${day(b.r.pushedAt)}. Bilgi AIRepo kataloğunun son yenilemesinden.` },
    ...(vids.length ? [{ q: "Türkçe kurulum videosu var mı?", a: `${vids.map((x) => x.guide!.tool).join(" ve ")} için AIRepo'da Türkçe kurulum videosu ve adım adım rehber var.` }] : []),
    ...(hasAlternativesPage(a.r) || hasAlternativesPage(b.r) ? [{ q: "Başka alternatifler var mı?", a: `Evet. ${[a, b].filter((x) => hasAlternativesPage(x.r)).map((x) => x.r.name).join(" ve ")} için alternatif listesi AIRepo'da, yıldıza göre sıralı.` }] : []),
    { q: "Bu karşılaştırma nasıl hazırlandı?", a: "Yıldız, lisans, dil, son güncelleme ve açıklamalar GitHub'dan alınıyor; AIRepo kataloğu her gün yenileniyor. Özellik karşılaştırması yapmıyoruz: ayrıntılar her projenin kendi sayfasında." },
  ];
}

export { guidePath };
