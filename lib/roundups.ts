/* Turkish "en iyi …" roundups: /tr/en-iyi/{slug}.
   Hand-picked lists of catalog repos for high-intent Turkish searches. Every fact on the page (stars, license,
   description, last push) comes from the catalog (data/index.json); the copy here only frames the list and
   never claims anything about a single tool. Repos missing from the catalog are skipped, so a list can only shrink. */
import { getRepo, type RepoV } from "./data.ts";
import { guideFor, guidePath, type Guide } from "./guides.ts";

export type Roundup = {
  slug: string;
  /** page h1 + <title> */
  title: string;
  /** short label for link lists */
  short: string;
  description: string;
  /** 1–2 neutral paragraphs: what the list is and how it was built */
  intro: string[];
  keywords: string[];
  /** catalog category pages this roundup is linked from */
  categories: string[];
  /** "owner/name", in no particular order (the page ranks by stars) */
  ids: string[];
  /** extra question/answer pairs that hold for the whole list (no per-tool claims) */
  faq?: { q: string; a: string }[];
};

const OPEN = new Set(["MIT", "Apache-2.0", "GPL-3.0", "AGPL-3.0", "BSD-3-Clause", "BSD-2-Clause", "MPL-2.0", "LGPL-3.0", "GPL-2.0", "ISC", "Unlicense"]);
/** license as reported by GitHub; "Other"/missing means: read the LICENSE file */
export const isOsiLicense = (l: string | null) => !!l && OPEN.has(l);

export const ROUNDUPS: Roundup[] = [
  {
    slug: "ucretsiz-yapay-zeka-kodlama-ajanlari",
    title: "En iyi ücretsiz yapay zekâ kodlama ajanları (açık kaynak)",
    short: "Ücretsiz kodlama ajanları",
    description: "Terminalde ve editörde kod yazan açık kaynak yapay zekâ kodlama ajanları: GitHub yıldızına göre sıralı, lisansı ve kurulum rehberiyle.",
    intro: [
      "Bu liste, kodu senin yerine okuyup yazan ve düzenleyen açık kaynak kodlama ajanlarını bir araya getiriyor. Hepsi GitHub'da kaynak kodu açık projeler; sıralama GitHub yıldız sayısına göre.",
      "Yazılımın kendisi ücretsiz olsa da ajanlar bir dil modeline bağlanır: model ücretini (API ya da abonelik) ayrıca ödeyebilirsin, ya da yerel bir modelle çalıştırabilirsin. Lisans sütunu GitHub'ın bildirdiği lisanstır.",
    ],
    keywords: ["en iyi yapay zeka kodlama ajanı", "ücretsiz yapay zeka kodlama", "ücretsiz kodlama ajanı", "açık kaynak kodlama ajanı", "ai coding agent türkçe", "yapay zeka ile kod yazma"],
    categories: ["ai-coding", "cli"],
    ids: ["anomalyco/opencode", "openai/codex", "OpenHands/OpenHands", "Aider-AI/aider", "aaif-goose/goose", "continuedev/continue", "qwenlm/qwen-code", "kilo-org/kilocode", "roocodeinc/roo-code", "plandex-ai/plandex"],
  },
  {
    slug: "claude-code-alternatifleri",
    title: "Claude Code alternatifleri: açık kaynak kodlama ajanları",
    short: "Claude Code alternatifleri",
    description: "Claude Code yerine kullanılabilecek açık kaynak kodlama ajanları ve Claude Code'u başka modellerle çalıştırmaya yarayan araçlar: yıldız, lisans ve kurulum rehberiyle.",
    intro: [
      "Claude Code, Anthropic'in terminalde çalışan kodlama ajanı. Bu sayfa aynı işi yapan açık kaynak ajanları ve Claude Code'u farklı modellerle ya da limit bitince başka sağlayıcılarla kullanmaya yarayan araçları listeliyor.",
      "Sıralama GitHub yıldız sayısına göre. Hangi modelleri desteklediği ve nasıl kurulduğu her aracın kendi sayfasında; Türkçe kurulum videosu olanların rehberine doğrudan bağlantı var.",
    ],
    keywords: ["claude code alternatifi", "claude code alternatifleri", "ücretsiz claude code alternatifi", "claude code yerine", "claude code açık kaynak alternatif"],
    categories: ["ai-coding"],
    ids: ["anomalyco/opencode", "openai/codex", "OpenHands/OpenHands", "Aider-AI/aider", "aaif-goose/goose", "qwenlm/qwen-code", "kilo-org/kilocode", "roocodeinc/roo-code", "cheaper-inference/omniroute"],
    faq: [{ q: "Claude Code açık kaynak mı?", a: "GitHub'daki anthropics/claude-code deposunda açık kaynak bir lisans belirtilmiyor; bu listedeki alternatiflerin lisansı ise her satırda yazıyor." }],
  },
  {
    slug: "yerel-llm-araclari",
    title: "Yerel LLM nasıl çalıştırılır? En iyi yerel model araçları",
    short: "Yerel LLM araçları",
    description: "Dil modellerini kendi bilgisayarında ya da sunucunda çalıştırmak için açık kaynak araçlar: Ollama, llama.cpp ve diğerleri, yıldız, lisans ve Türkçe kurulum rehberiyle.",
    intro: [
      "Yerel LLM, dil modelini buluta göndermeden kendi bilgisayarında ya da sunucunda çalıştırmak demek. Bu liste, model indirip çalıştırmaya, sohbet arayüzü açmaya ya da modeli bir API olarak sunmaya yarayan açık kaynak araçları topluyor.",
      "Hangi modelin ne kadar bellek istediği araca ve modele göre değişir; ayrıntı her aracın kendi sayfasında. Sıralama GitHub yıldız sayısına göre.",
    ],
    keywords: ["yerel llm", "yerel llm nasıl çalıştırılır", "local llm türkçe", "bilgisayarda yapay zeka çalıştırma", "ollama alternatifi", "en iyi yerel model aracı", "offline yapay zeka"],
    categories: ["llm"],
    ids: ["ollama/ollama", "ggml-org/llama.cpp", "open-webui/open-webui", "vllm-project/vllm", "unslothai/unsloth", "nomic-ai/gpt4all", "mudler/LocalAI", "exo-explore/exo", "oobabooga/textgen", "janhq/jan", "mlc-ai/mlc-llm", "sgl-project/sglang"],
  },
  {
    slug: "ucretsiz-n8n-alternatifleri",
    title: "Ücretsiz n8n alternatifleri: kendi sunucunda iş akışı ve yapay zekâ otomasyonu",
    short: "n8n alternatifleri",
    description: "n8n yerine kurulabilecek, kaynak kodu açık iş akışı ve yapay zekâ ajanı otomasyon araçları: yıldız, lisans ve kurulum rehberiyle.",
    intro: [
      "n8n, iş akışlarını kutuları bağlayarak kurduğun bir otomasyon aracı. Bu liste aynı ihtiyaca cevap veren, kaynak kodu GitHub'da olan ve kendi sunucunda çalıştırabileceğin araçları topluyor: görsel iş akışı kurucular, yapay zekâ ajanı kurucular ve kodla yazılan iş akışı motorları.",
      "Lisansı \"Other\" görünen projeler ek koşullar taşıyabilir (örneğin barındırılan servis olarak satmayı kısıtlayan maddeler); ticari kullanımdan önce deponun LICENSE dosyasını oku. Sıralama GitHub yıldız sayısına göre.",
    ],
    keywords: ["n8n alternatifi", "ücretsiz n8n alternatifi", "n8n alternatifleri", "açık kaynak otomasyon aracı", "zapier alternatifi açık kaynak", "iş akışı otomasyonu ücretsiz"],
    categories: ["automation", "selfhost", "ai-agents"],
    ids: ["langgenius/dify", "langflow-ai/langflow", "FlowiseAI/Flowise", "node-red/node-red", "huginn/huginn", "apache/airflow", "kestra-io/kestra", "activepieces/activepieces", "windmill-labs/windmill", "automatisch/automatisch", "temporalio/temporal", "triggerdotdev/trigger.dev"],
    faq: [{ q: "n8n ücretsiz mi?", a: "n8n'in kendi deposu lisansını \"fair-code\" olarak tanımlıyor (GitHub'da \"Other\" görünüyor): kendi sunucunda kullanabilirsin ama lisansın ek koşulları var. Ayrıntı için n8n-io/n8n deposundaki LICENSE dosyasına bak." }],
  },
  {
    slug: "claude-code-skilleri",
    title: "En iyi Claude Code skill'leri ve eklentileri",
    short: "Claude Code skill'leri",
    description: "Claude Code ve diğer kodlama ajanlarına yeni yetenek kazandıran açık kaynak skill'ler ve eklentiler: tasarım, diyagram, güvenlik denetimi, yazı ve bağlam yönetimi.",
    intro: [
      "Skill, kodlama ajanına belirli bir işi nasıl yapacağını anlatan talimat ve dosya paketi. Bu liste Claude Code'a (çoğu Codex, Cursor ve benzerlerine de) eklenebilen, kaynak kodu açık skill ve eklentileri topluyor.",
      "Bir skill kurmadan önce içindeki betikleri ve hook'ları oku: ajan bunları senin bilgisayarında çalıştırır. Sıralama GitHub yıldız sayısına göre.",
    ],
    keywords: ["claude code skill", "claude code skilleri", "claude code eklenti", "claude code plugin", "agent skills türkçe", "en iyi claude code skill"],
    categories: ["ai-coding"],
    ids: ["nextlevelbuilder/ui-ux-pro-max-skill", "Graphify-Labs/graphify", "pbakaus/impeccable", "tt-a1i/archify", "Egonex-AI/Understand-Anything", "cloudflare/security-audit-skill", "cathrynlavery/diagram-design", "blader/humanizer", "shanraisshan/claude-code-best-practice", "mksglu/context-mode"],
  },
];

export type Item = { r: RepoV; guide?: Guide };

const cache = new Map<string, Item[]>();
/** catalog repos of a roundup, ranked by stars; archived and missing repos dropped */
export function roundupItems(u: Roundup): Item[] {
  let l = cache.get(u.slug);
  if (l) return l;
  l = u.ids
    .map((id) => { const [o, n] = id.split("/"); return getRepo(o, n); })
    .filter((r): r is RepoV => !!r && !r.archived)
    .sort((a, b) => b.stars - a.stars)
    .map((r) => ({ r, guide: guideFor(r) }));
  cache.set(u.slug, l);
  return l;
}

export const roundup = (slug: string) => ROUNDUPS.find((u) => u.slug === slug);
/** a roundup is published only with at least 5 catalog repos (no thin pages) */
export const liveRoundups = () => ROUNDUPS.filter((u) => roundupItems(u).length >= 5);
export const roundupsFor = (category: string) => liveRoundups().filter((u) => u.categories.includes(category));
export const roundupPath = (u: Roundup) => `/en-iyi/${u.slug}`;
export { guidePath };
