/* Two languages: English at the root (/c, /r/…), Turkish under /tr (/tr/c, /tr/r/…).
   proxy.ts picks the default: the `lang` cookie, else Turkish for visitors from Turkey, else English. */
import type { Category } from "./types.ts";

export const LANGS = ["en", "tr"] as const;
export type Lang = (typeof LANGS)[number];
export const isLang = (s: string | undefined): s is Lang => s === "en" || s === "tr";
export const LANG_COOKIE = "lang";

/** Localized internal path: "/c" → "/tr/c" for Turkish. */
export function lhref(lang: Lang, path: string): string {
  if (lang === "en") return path;
  return path === "/" ? "/tr" : `/tr${path}`;
}

/** Strip a /tr or /en prefix from a pathname. */
export function stripLang(pathname: string): string {
  const m = pathname.match(/^\/(tr|en)(\/.*)?$/);
  return m ? m[2] || "/" : pathname;
}

export function langFromPath(pathname: string | null): Lang {
  return pathname && /^\/tr(\/|$)/.test(pathname) ? "tr" : "en";
}

/** canonical + hreflang alternates for a page that exists in both languages */
export function alternates(lang: Lang, path: string, extra?: Record<string, string>) {
  return {
    canonical: lhref(lang, path),
    languages: { en: path, tr: lhref("tr", path), "x-default": path },
    ...(extra ? { types: extra } : {}),
  };
}

/** Full Open Graph + Twitter block for a page. Next merges metadata shallowly, so a page that sets
    only openGraph.title loses url/images/siteName from the layout; every indexable page uses this instead. */
export function social(lang: Lang, path: string, title: string, description: string, image?: { url: string; alt: string; width?: number; height?: number }) {
  const images = [{ width: 1200, height: 630, ...(image ?? { url: `/${lang}/opengraph-image`, alt: "AIRepo — your AI agent's repo store" }) }];
  return {
    openGraph: {
      type: "website" as const,
      siteName: "AIRepo",
      title,
      description,
      url: lhref(lang, path),
      locale: lang === "tr" ? "tr_TR" : "en_US",
      alternateLocale: lang === "tr" ? "en_US" : "tr_TR",
      images,
    },
    twitter: { card: "summary_large_image" as const, title, description, images: [images[0].url] },
  };
}

/** Plain-text meta description: no URLs, no runs of whitespace, cut at a word boundary. */
export function metaText(s: string, max = 155): string {
  const clean = s.replace(/[\p{L}\w-]+:\s*https?:\/\/\S+/gu, "").replace(/https?:\/\/\S+/g, "").replace(/\s+/g, " ").replace(/\s+([·:,.;])/g, "$1").replace(/[\s:·,;-]+$/, "").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const sp = cut.lastIndexOf(" ");
  return (sp > max * 0.6 ? cut.slice(0, sp) : cut).replace(/[\s:·,;-]+$/, "") + "…";
}

export const locale = (lang: Lang) => (lang === "tr" ? "tr-TR" : "en-US");
export const num = (lang: Lang, n: number) => n.toLocaleString(locale(lang));

/* ------------------------------ categories ------------------------------ */

type CatText = Pick<Category, "name" | "short" | "blurb" | "useWhen">;

/** Turkish category copy. `useWhen` is a full "if" clause: "…istiyorsan". */
const CAT_TR: Record<string, CatText> = {
  "ai-agents": { name: "Yapay Zekâ Ajanları", short: "ajan çatısı", blurb: "Araç kullanan, çok adımlı, kendi başına çalışan yapay zekâ ajanları kurmak için çatılar ve çalışma ortamları.", useWhen: "Bir LLM'in tek bir soruya cevap vermek yerine plan yapmasını, araç çağırmasını, web'de gezinmesini ya da başka ajanlarla birlikte çalışmasını istiyorsan" },
  llm: { name: "LLM ve Çıkarım", short: "LLM aracı", blurb: "Büyük dil modelleri için SDK'lar, yerel çalıştırıcılar, ağ geçitleri, sohbet arayüzleri ve ince ayar kitleri.", useWhen: "Bir dil modelini çağırman, sunman, yerelde çalıştırman, ince ayar yapman ya da onunla sohbet etmen gerekiyorsa" },
  mcp: { name: "MCP ve Araç Kullanımı", short: "MCP sunucusu", blurb: "Yapay zekâ asistanlarına araç ve veri bağlayan Model Context Protocol sunucuları, SDK'ları ve dizinleri.", useWhen: "Claude, Cursor ya da herhangi bir MCP istemcisinin yeni bir araca, API'ye veya veri kaynağına ulaşmasını istiyorsan" },
  "ai-coding": { name: "Yapay Zekâ Kodlama Araçları", short: "yapay zekâ kodlama aracı", blurb: "Senin yerine kod yazan, düzenleyen ve yayına alan kodlama ajanları, IDE yardımcıları ve uygulama üreticileri.", useWhen: "Editöründe ya da terminalinde kodu bir yapay zekânın yazmasını, yeniden düzenlemesini veya iskeletini kurmasını istiyorsan" },
  rag: { name: "RAG, Arama ve Veri", short: "erişim aracı", blurb: "Yapay zekâyı bilgiyle besleyen vektör veritabanları, arama motorları, tarayıcılar ve doküman ayrıştırıcılar.", useWhen: "Anlamsal arama, embedding, web'den veri çekme ya da dokümanları LLM'e hazır veriye çevirme ihtiyacın varsa" },
  genmedia: { name: "Üretken Medya", short: "medya aracı", blurb: "Görsel, video, ses ve konuşma üretimi ile bunların etrafındaki medya araçları.", useWhen: "Projen görsel, video, konuşma ya da ses üretiyor veya işliyorsa" },
  ui: { name: "Arayüz ve Tasarım", short: "arayüz kütüphanesi", blurb: "Bileşen kütüphaneleri, stil, ikonlar, animasyon, grafikler, tuvaller ve editörler.", useWhen: "Uygulamanın bileşenler, ikonlar, hareket, grafikler ya da zengin editörlerle hızlıca güzel görünmesini istiyorsan" },
  frontend: { name: "Ön Yüz Çatıları", short: "ön yüz çatısı", blurb: "Tarayıcı için web çatıları, meta-çatılar, derleme araçları ve durum/veri kütüphaneleri.", useWhen: "Bir web uygulamasının temelini (çatı, yönlendirici, paketleyici ya da veri katmanı) seçiyorsan" },
  backend: { name: "Arka Uç ve API'ler", short: "arka uç aracı", blurb: "HTTP çatıları, çalışma ortamları, RPC, arka plan işleri ve gerçek zamanlı altyapı.", useWhen: "Bir sunucuya, API katmanına, çalışma ortamına, iş kuyruğuna ya da gerçek zamanlı kanala ihtiyacın varsa" },
  database: { name: "Veritabanları ve ORM'ler", short: "veritabanı aracı", blurb: "Veritabanları, ORM'ler, sorgu oluşturucular, önbellekler ve hizmet olarak arka uç platformları.", useWhen: "Uygulamanın veri saklaması, sorgulaması, önbelleğe alması ya da senkronlaması gerekiyorsa" },
  "auth-payments": { name: "Kimlik Doğrulama ve Ödeme", short: "kimlik / ödeme aracı", blurb: "Kimlik doğrulama, kullanıcı kimliği, API anahtarları, faturalama ve ödeme altyapısı.", useWhen: "Giriş, kullanıcılar, yetkiler, abonelikler ya da ödeme almak gerekiyorsa" },
  starters: { name: "SaaS Başlangıç Kitleri", short: "başlangıç kiti", blurb: "İlk günden çalışan bir uygulama veren hazır şablonlar ve başlangıç kitleri.", useWhen: "Kurulumla uğraşmadan çalışan bir SaaS, sohbet botu ya da full-stack şablondan başlamak istiyorsan" },
  selfhost: { name: "Kendi Sunucunda Barındır", short: "kendi sunucunda çalışan uygulama", blurb: "Kendi sunucunda çalıştırabileceğin açık kaynak ürünler: analitik, CMS, CRM, randevu, e-posta, izleme.", useWhen: "SaaS'a para ödemek yerine hazır bir ürünü (analitik, CMS, CRM…) kendin barındırmak istiyorsan" },
  devops: { name: "DevOps ve Yayına Alma", short: "DevOps aracı", blurb: "Yayına alma platformları, konteynerler, ters vekil sunucular, CI/CD ve altyapı araçları.", useWhen: "Yaptığın şeyi yayına alman, barındırman, ölçeklemen ya da izlemen gerekiyorsa" },
  automation: { name: "Otomasyon ve Az Kodlu", short: "otomasyon platformu", blurb: "İş akışı otomasyonu, iç araç üreticileri ve kodsuz/az kodlu platformlar; çoğu yapay zekâ odaklı.", useWhen: "Servisleri birbirine bağlamak ya da her şeyi elle yazmadan iç araçlar kurmak istiyorsan" },
  cli: { name: "Komut Satırı ve Terminal", short: "terminal aracı", blurb: "Komut satırı araçları, TUI'ler, kabuklar, prompt'lar ve terminal odaklı editörler.", useWhen: "Terminalde yaşıyorsan ve daha hızlı arama, git, gezinme ya da güzel bir TUI istiyorsan" },
  "mobile-desktop": { name: "Mobil ve Masaüstü", short: "çapraz platform çatısı", blurb: "Web ya da çapraz platform koddan yerel mobil ve masaüstü uygulamalar çıkaran çatılar.", useWhen: "Projeni iOS, Android, macOS, Windows ya da Linux'a taşımak istiyorsan" },
  testing: { name: "Test ve Kalite", short: "test aracı", blurb: "Vibe-coding ile yazılmış uygulamaları dürüst tutan test çalıştırıcıları, tarayıcı otomasyonu, linter'lar ve biçimlendiriciler.", useWhen: "Testlere, uçtan uca tarayıcı otomasyonuna, lint'e ya da kod biçimlendirmeye ihtiyacın varsa" },
  learning: { name: "Öğrenme ve Listeler", short: "öğrenme kaynağı", blurb: "Awesome listeleri, yol haritaları, tarif kitapları, kurslar ve prompt koleksiyonları.", useWhen: "Bir konuyu öğrenmek, daha fazla araç bulmak ya da denenmiş prompt ve örnekleri ödünç almak istiyorsan" },
  devtools: { name: "Geliştirici Araçları", short: "geliştirici aracı", blurb: "Günlük geliştirme için editörler, derleyiciler, paket yöneticileri, monorepo ve derleme araçları.", useWhen: "Editör, paket yöneticisi, derleyici ya da monorepo araçlarından oluşan daha keskin bir günlük araç seti istiyorsan" },
};

/** Category with name/short/blurb/useWhen in the given language. */
export function catL<C extends Category>(c: C, lang: Lang): C {
  if (lang === "en") return c;
  const t = CAT_TR[c.slug];
  return t ? { ...c, ...t } : c;
}

/** Stack-builder need labels */
export const NEED_TR: Record<string, string> = {
  starter: "Başlangıç / şablon", frontend: "Ön yüz çatısı", ui: "Arayüz bileşenleri", editor: "Editör / tuval", backend: "Arka uç ve API",
  realtime: "Gerçek zamanlı", database: "Veritabanı / ORM", auth: "Kimlik doğrulama", payments: "Ödeme ve faturalama", llm: "LLM / yapay zekâ modeli",
  "local-llm": "Yerel / gizli yapay zekâ", agents: "Yapay zekâ ajanları", rag: "RAG / vektör arama", scraping: "Veri çekme ve tarama", mcp: "MCP / yapay zekâ araçları",
  media: "Görsel / ses / video", mobile: "Mobil uygulama", desktop: "Masaüstü uygulaması", deploy: "Yayına alma ve barındırma", analytics: "Analitik ve izleme",
  cms: "CMS / içerik", email: "E-posta ve bildirimler", scheduling: "Randevu ve takvim", automation: "Otomasyon ve iş akışları", testing: "Test",
  cli: "Komut satırı / terminal", coding: "Yapay zekâ kodlama asistanı", learning: "Öğrenme kaynakları",
};
export const needLabel = (lang: Lang, id: string, en: string) => (lang === "tr" ? NEED_TR[id] ?? en : en);

/* ------------------------------ relative time ------------------------------ */

export function agoL(lang: Lang, days: number): string {
  if (lang === "en") {
    if (days === 0) return "today";
    if (days === 1) return "yesterday";
    if (days < 30) return `${days} days ago`;
    if (days < 365) return `${Math.round(days / 30)} months ago`;
    return `${(days / 365).toFixed(1).replace(/\.0$/, "")} years ago`;
  }
  if (days === 0) return "bugün";
  if (days === 1) return "dün";
  if (days < 30) return `${days} gün önce`;
  if (days < 365) return `${Math.round(days / 30)} ay önce`;
  return `${(days / 365).toFixed(1).replace(/\.0$/, "").replace(".", ",")} yıl önce`;
}

/* ------------------------------ UI strings ------------------------------ */

const en = {
  htmlLang: "en",
  ogLocale: "en_US",
  title: "AIRepo — your AI agent's repo store",
  description:
    "The repo store for AI agents. Tell Claude, Cursor, ChatGPT or any coding agent to shop at airepo.store and it picks open-source GitHub repos from a hand-curated, daily-restocked catalog: categorized, tagged and scored for freshness. Agents shop through MCP, llms.txt and a JSON API; people search with ⌘K.",
  metaDescription: "Hand-curated open-source GitHub repos for AI agents, restocked daily. Claude, Cursor or any coding agent picks the right repos via MCP, llms.txt or the API.",
  tagline: "Tell your agent to shop at airepo.store. It picks the best, freshest open-source repos for your project from here.",
  nav: { home: "AIRepo home", sub: "/ your agent's repo store", browse: "Browse", trending: "Trending", stack: "Stack", add: "Add", ai: "For AI", search: "Search", openPalette: "Open command palette", main: "Main", machine: "Machine-readable", brand: "Brand" },
  footer: "AIRepo · your AI agent's repo store · curated by humans, restocked daily · design:",
  langSwitch: { label: "Türkçe", short: "TR", title: "Bu sayfayı Türkçe aç" },
  home: {
    kicker: (n: number, d: string) => `${n} repos on the shelves · restocked ${d}`,
    h1a: "Your AI agent's", h1b: "repo ", h1em: "store",
    lede1: "Tell your agent ", say: "“shop at airepo.store”", lede2: ". It skips stale tutorials and abandoned libraries and comes back with the best, most current repo for every part of your project.",
    stepsLabel: "How your agent shops",
    steps: ["You say “shop at airepo.store”", "Your agent browses the shelves", "It checks out the freshest fit"],
    statsLabel: "Catalog stats", repos: "repos", categories: "categories", stars: "combined stars", anywhere: "anywhere", or: "or",
    aiH: "Tell your AI to shop here", aiSub: "Paste into CLAUDE.md, AGENTS.md or .cursorrules — or connect the MCP server.",
    promptCopied: "Prompt copied — paste it into your agent rules", mcpCopied: "MCP command copied",
    orSay: "Or just say: ", saySample: "“find repos for my project on airepo.store”", twin1: " — every page has a clean ", twin2: " twin. ", allInt: "All integrations →",
    catH: "Categories", all: "All →", topH: "Highest vibe score", vibeFormula: "popularity + freshness + hygiene", tagH: "Popular tags", allTags: "All tags →",
  },
  crumbs: { home: "AIRepo", categories: "Categories", tags: "Tags", stack: "Stack builder", ai: "For AI", add: "Add a repo", brand: "Brand" },
  cats: {
    metaTitle: "All categories — open-source repos for every part of your stack",
    metaDesc: "Browse curated GitHub repositories by category: AI agents, LLM tools, MCP servers, UI kits, SaaS starters, auth, databases, DevOps and more.",
    h1: "Categories", sub: (n: number) => `${n} categories · every repo is auto-classified on add`, listName: "AIRepo categories",
  },
  cat: {
    metaTitle: (name: string, year: number, n: number) => `Best ${name} repos on GitHub (${year}) — ${n} picks`,
    metaDesc: (blurb: string, top: string) => `${blurb} Top picks: ${top}. Ranked by vibe score.`,
    faqBest: (name: string) => `What are the best ${name.toLowerCase()} repositories?`,
    faqBestA: (name: string, list: string) => `By vibe score (popularity, freshness and hygiene), the top ${name} picks are ${list}.`,
    faqWhen: (name: string) => `When do I need ${name.toLowerCase()}?`,
    useThese: (u: string) => `Use these when ${u}.`,
    collection: (name: string) => `${name} repositories`,
    ranked: "Ranked by vibe score", alsoUseful: "Also useful here", askAi: "Ask your AI: ",
  },
  tags: {
    metaTitle: "All tags — find GitHub repos by technology",
    metaDesc: "Every technology tag in the AIRepo catalog: react, nextjs, python, rust, llm, mcp, self-hosted, rag and hundreds more.",
    h1: "Tags", sub: (n: number) => `${n} tags with 3+ repos`,
  },
  tag: {
    metaTitle: (n: number, tag: string) => `${n} best #${tag} repos on GitHub`,
    metaDesc: (tag: string, top: string) => `Curated open-source ${tag} repositories: ${top} and more — ranked by vibe score.`,
    collection: (tag: string) => `#${tag} repositories`, sub: (tag: string) => `Repositories tagged ${tag}, ranked by vibe score`,
  },
  repo: {
    metaTitle: (name: string, short: string, stars: string) => `${name} — ${short} for vibecoders (${stars}★)`,
    metaDescTail: (cat: string, lang: string) => ` · ${cat}, ${lang}, alternatives & AI-ready summary.`,
    multiLang: "multi-language", alternativesKw: (n: string) => `${n} alternatives`,
    aiPrompt: (md: string, full: string) => `Read ${md} and help me add ${full} to my project. Explain the setup steps for my stack and show the minimal code to get it working.`,
    faqWhat: (n: string) => `What is ${n}?`,
    faqWhatA: (full: string, short: string, desc: string) => `${full} is ${/^[aeiou]/i.test(short) ? "an" : "a"} ${short} on GitHub: ${desc}`,
    noDesc: "No description provided.",
    faqWhen: (n: string) => `When should I use ${n}?`,
    faqAlt: (n: string) => `What are the best alternatives to ${n}?`,
    faqAltA: (cat: string, list: string) => `Popular alternatives in ${cat}: ${list}.`,
    faqAltNone: (cat: string) => `It is currently the only ${cat} repo in the catalog.`,
    faqMaint: (n: string) => `Is ${n} actively maintained?`,
    faqLic: (n: string) => `What license does ${n} use?`,
    faqLicA: (full: string, lic: string) => `${full} is published under the ${lic} license. Check the repository's LICENSE file before commercial use.`,
    faqLicNone: `No license was detected on GitHub — treat it as "all rights reserved" until the author adds one.`,
    useWhen: (name: string, u: string, lang: string | null, tags: string) => `Reach for ${name} when ${u}${lang ? ` — it's written in ${lang}` : ""}${tags ? ` and fits stacks tagged ${tags}` : ""}.`,
    archived: (full: string) => `${full} is archived on GitHub, so it no longer receives updates.`,
    status: ["very actively maintained", "actively maintained", "maintained, but updates are slowing", "quiet — no recent pushes"],
    maint: (full: string, status: string, ago: string, date: string, stars: string, issues: string) => `${full} looks ${status}: the last push was ${ago} (${date}), with ${stars} stars and ${issues} open issues.`,
    archivedBadge: "archived", curatorNote: "Curator’s note:", whatItIs: "What it is", whenToUse: "When to use it",
    category: "Category", alsoIn: "Also in", starsL: "Stars", forks: "Forks", lastPush: "Last push", created: "Created", issues: "Open issues", website: "Website",
    quick: "Quick start", cloneCopied: "Clone command copied", handAi: "Hand it to your AI", promptCopied: "Prompt copied", openGh: "Open on GitHub",
    alts: (n: string) => `Alternatives to ${n}`, allCat: (c: string) => `All ${c} →`, pairs: "Pairs well with", faq: "FAQ", avatar: (o: string) => `${o} avatar`,
    readmeNote: "",
  },
  stack: {
    metaTitleQ: (q: string) => `Open-source stack for “${q}”`, metaDescQ: (q: string) => `Repos picked by the AIRepo stack builder for: ${q}`,
    metaTitle: "Stack builder — describe your project, get the repos",
    metaDesc: "Type one sentence about what you're building. AIRepo detects every need (auth, payments, AI, database, deploy…) and picks the best open-source repo for each.",
    placeholder: "Describe what you're building…", aria: "Project description", build: "Build", tryOne: "Try one",
    examples: [
      "AI SaaS with auth, Stripe payments and chat over my PDFs",
      "Self-hosted analytics and uptime monitoring for my side project",
      "Mobile app with a local LLM and voice input",
      "Internal tool that automates workflows with AI agents",
      "Beautiful landing page with animations and a blog",
      "Terminal UI tool in Go",
      "Realtime multiplayer whiteboard with comments and sign-in",
      "Online store with subscriptions, email receipts and an admin panel",
      "Podcast app that transcribes episodes and generates voiceovers",
      "Coding agent setup for Claude Code with MCP tools and browser automation",
      "Booking app for a clinic with calendar, reminders and payments",
      "RAG chatbot over my company docs, running on a local model",
      "Desktop video editor with AI captions",
      "Kubernetes deploy with monitoring, logs and error tracking",
    ],
    nothing1: "Nothing matched ", nothing2: ". Try naming concrete parts: auth, payments, chat, database, deploy…",
    bestFit: "best fit", also: "Also worth a look", needs: (n: number) => `${n} needs detected`, one: "One sentence → a whole stack",
    copyMd: "Copy as Markdown", copied: "Stack copied — paste it to your AI",
    letAi: "Let your AI do this", letAiSub: "Any agent that can fetch a URL can call the stack builder directly:",
  },
  ai: {
    metaTitle: "For AI agents — MCP server, llms.txt & JSON API",
    metaDesc: "Connect Claude, Cursor, ChatGPT or any agent to the AIRepo catalog: a remote MCP server, llms.txt, markdown twins of every page, a stack-builder API and an OpenAPI spec.",
    h1: "Plug AIRepo into your AI", sub: "Built to be read by machines first. Every page has a markdown twin; every list is an API.",
    claudeSub: "One command. Then ask: “use AIRepo to pick a stack for this repo”.",
    cursorSub: "Add to your mcp.json / settings (remote streamable HTTP server).",
    rulesT: "Agent rules (CLAUDE.md · AGENTS.md · .cursorrules)", rulesSub: "Works with any agent that can fetch URLs — no MCP needed.",
    chatSub: "Paste this into the chat.",
    chatCode: (u: string) => `Fetch ${u}/api/stack?q=<describe my project>&format=md and recommend open-source repos from it for my project. Link each GitHub repo and say why it fits.`,
    tools: "MCP tools", endpoints: "Endpoints", cors: "CORS open · no key",
    ep: ["Index for LLMs: categories, tags, how to query", "The entire catalog as one markdown file", "Stack builder — detects needs, picks repos", "Ranked search (JSON or format=md)", "Full JSON catalog", "Markdown twin of any repo page", "Markdown twin of category & tag pages", "OpenAPI 3.1 spec (GPT Actions, tool builders)", "Remote MCP server (JSON-RPC over streamable HTTP)"],
    tl: ["project: string → best repos for every detected need", "query, category?, limit? → ranked repos", "repo: owner/name → full markdown profile + alternatives", "→ all categories with counts"],
  },
  add: {
    metaTitle: "Add a GitHub repo — auto-categorized in a second",
    metaDesc: "Paste a GitHub URL. AIRepo fetches the repo, reads its README and topics, then categorizes, tags and scores it automatically.",
    aria: "GitHub repository URL", analyzing: "Analyzing…", analyze: "Analyze ↵", analyzeShort: "Analyze", failed: "Analysis failed",
    intro1: "Paste any public GitHub repo. AIRepo reads its metadata, topics and README,", intro2: "then picks a category, tags and a vibe score — in about a second.",
    listed: "already listed", confidence: "Classifier confidence", category: "Category", tags: "Tags", note: "Why is it useful? (optional note)",
    notePh: "e.g. Best way to add passkeys to a Next.js app in 10 minutes",
    publishFailed: "Publish failed", committed: "Committed — Vercel is deploying", proposeFailed: "Could not save your proposal",
    savedNow: "Saved — adding it now", already: "Already on AIRepo", savedReview: "Saved — waiting for review",
    published: "Published.", liveIn: (s: number) => `Live in ~${s}s while Vercel rebuilds.`, liveNow: "Should be live now.", openPage: "Open page", commit: "commit",
    key: "Curator key", publishing: "Publishing…", update: "Update", publish: "Publish", openIts: "Open its page",
    dupPublishing: "Someone already proposed it —", saved: "Saved.", publishingBody: " It meets the quality bar, so it's being added now (usually live in a couple of minutes). ",
    dupQueue: "Already in the review queue.", queueBody: (r: string) => ` It's in the review queue${r}. Nothing gets lost: you can follow it any time. `,
    track: (n: number | undefined) => `Track proposal #${n} →`,
    isListed: "This repo is already listed.", howAdd: "Add it to AIRepo — no account needed. Repos with 50+ stars and activity in the last year go live automatically; others are reviewed.",
    saving: "Saving…", addBtn: "Add to AIRepo", viaIssue: "Propose via GitHub issue ↗", copyCli: "Copy CLI command", cliCopied: "CLI command copied",
    bar: "Auto-categorize · auto-tag · vibe score",
    mine: "Your proposals (saved in this browser)",
    stateLabel: { publishing: "being added", pending: "in review", live: "live", rejected: "not added", failed: "stuck" } as Record<string, string>,
  },
  status: {
    title: "Proposal status",
    copy: {
      publishing: { t: "Being added", d: "It met the quality bar and is being published. It usually goes live within a couple of minutes." },
      pending: { t: "Waiting for review", d: (min: number) => `It's saved and in the review queue. Repos with ${min}+ stars and activity in the last year go in automatically; others are reviewed by hand.` },
      live: { t: "Live on AIRepo", d: "It's in the catalog. Thanks for adding it!" },
      rejected: { t: "Not added", d: "The curator decided not to add this one." },
      failed: { t: "Stuck", d: "Something went wrong while publishing. It's saved and the curator can see the error, so it won't be lost." },
    },
    proposal: (n: number, d: string) => `Proposal #${n} · ${d}`, open: "Open its page →", gh: "See it on GitHub ↗", another: "Add another",
  },
  notFound: { h: "This shelf is empty.", p: "Sepo checked every aisle. Search the store, or stock the repo you were looking for.", search: "Search AIRepo", add: "Add a repo" },
  palette: {
    placeholders: (n: number) => [`Search ${Math.floor(n / 100) * 100}+ repos, categories, tags…`, "Try “auth for next.js”", "Describe a project: “AI SaaS with payments”", "Paste a GitHub URL to add it", "Try “local llm”, “vector db”, “tui”…"],
    loadFail: "Could not load the catalog", openDetails: "Open details", openGh: "Open on GitHub", copyClone: "Copy clone command", cloneCopied: "Clone command copied",
    copyMd: "Copy AI-readable link (.md)", mdCopied: "Markdown link copied", findAlts: "Find alternatives",
    commands: "Commands", stackT: "Build a stack from a sentence", stackS: "Describe your project, get the repos", addT: "Add a GitHub repo", addS: "Paste a URL — auto-categorized & tagged",
    aiT: "Connect your AI", aiS: "MCP server, llms.txt, JSON API", promptT: "Copy prompt for CLAUDE.md / .cursorrules", promptS: "Make your agent use this catalog", promptCopied: "AI prompt copied — paste it into your agent rules",
    randT: "Surprise me", randS: "Open a random repo", browseT: "Browse all categories", recent: "Recently added", categories: "Categories",
    inCatalog: "Already in the catalog", addSec: "Add", analyzeAdd: (f: string) => `Analyze & add ${f}`, analyzeSub: "Fetch, categorize and tag it",
    stackSec: "Stack builder", stackFor: (q: string) => `Build a stack for “${q}”`, stackForSub: "Picks the best repo for every need it detects", repos: "Repositories", tags: "Tags",
    aria: "Search repositories, categories and commands", loading: "Loading catalog…", noResults: "No results for ", escClear: "Press ", escClear2: " to clear, or ", tryStack: "try the stack builder",
    count: (r: number, c: number) => `${r} repos · ${c} categories`, move: "↑↓ to move", open: "Open", actions: "Actions",
  },
  copy: { copy: "Copy", copied: "Copied ✓", toast: "Copied to clipboard", fail: "Copy failed — select and copy manually" },
};

type Dict = typeof en;

const tr: Dict = {
  htmlLang: "tr",
  ogLocale: "tr_TR",
  title: "AIRepo — yapay zekâ ajanının repo marketi",
  description:
    "Yapay zekâ ajanları için repo marketi. Claude, Cursor, ChatGPT ya da herhangi bir kodlama ajanına “airepo.store'dan alışveriş yap” de; elle seçilmiş, her gün yenilenen katalogdan açık kaynak GitHub repolarını seçsin: kategorili, etiketli ve güncelliğe göre puanlı. Ajanlar MCP, llms.txt ve JSON API ile, insanlar ⌘K ile arar.",
  metaDescription: "Yapay zekâ ajanları için elle seçilmiş, her gün yenilenen açık kaynak GitHub repoları. Claude, Cursor ya da kodlama ajanın MCP ve llms.txt ile doğru repoyu seçsin.",
  tagline: "Ajanına airepo.store'dan alışveriş yapmasını söyle. Projen için en iyi ve en güncel açık kaynak repoları buradan seçsin.",
  nav: { home: "AIRepo ana sayfa", sub: "/ ajanının repo marketi", browse: "Keşfet", trending: "Yükselenler", stack: "Stack", add: "Ekle", ai: "Ajanlar için", search: "Ara", openPalette: "Komut paletini aç", main: "Ana menü", machine: "Makine okunur", brand: "Marka" },
  footer: "AIRepo · yapay zekâ ajanının repo marketi · insanlar seçer, her gün yenilenir · tasarım:",
  langSwitch: { label: "English", short: "EN", title: "Open this page in English" },
  home: {
    kicker: (n: number, d: string) => `Raflarda ${n} repo · son yenileme ${d}`,
    h1a: "Yapay zekâ ajanının", h1b: "repo ", h1em: "marketi",
    lede1: "Ajanına ", say: "“airepo.store'dan alışveriş yap”", lede2: " de. Eskimiş eğitimleri ve terk edilmiş kütüphaneleri atlar, projenin her parçası için en iyi ve en güncel repoyla döner.",
    stepsLabel: "Ajanın nasıl alışveriş yapar",
    steps: ["“airepo.store'dan alışveriş yap” dersin", "Ajanın rafları gezer", "En taze ve en uygun olanı sepete atar"],
    statsLabel: "Katalog istatistikleri", repos: "repo", categories: "kategori", stars: "toplam yıldız", anywhere: "her yerde", or: "ya da",
    aiH: "Yapay zekâna burada alışveriş yaptır", aiSub: "CLAUDE.md, AGENTS.md ya da .cursorrules dosyasına yapıştır veya MCP sunucusunu bağla.",
    promptCopied: "Prompt kopyalandı, ajan kurallarına yapıştır", mcpCopied: "MCP komutu kopyalandı",
    orSay: "Ya da şunu de: ", saySample: "“airepo.store'da projem için repo bul”", twin1: " (her sayfanın temiz bir ", twin2: " ikizi var). ", allInt: "Tüm entegrasyonlar →",
    catH: "Kategoriler", all: "Tümü →", topH: "En yüksek vibe puanı", vibeFormula: "popülerlik + güncellik + bakım", tagH: "Popüler etiketler", allTags: "Tüm etiketler →",
  },
  crumbs: { home: "AIRepo", categories: "Kategoriler", tags: "Etiketler", stack: "Stack oluşturucu", ai: "Ajanlar için", add: "Repo ekle", brand: "Marka" },
  cats: {
    metaTitle: "Tüm kategoriler: stack'inin her parçası için açık kaynak repolar",
    metaDesc: "Seçilmiş GitHub repolarını kategoriye göre keşfet: yapay zekâ ajanları, LLM araçları, MCP sunucuları, arayüz kitleri, SaaS başlangıç kitleri, kimlik doğrulama, veritabanları, DevOps ve daha fazlası.",
    h1: "Kategoriler", sub: (n: number) => `${n} kategori · her repo eklenirken otomatik sınıflandırılır`, listName: "AIRepo kategorileri",
  },
  cat: {
    metaTitle: (name: string, year: number, n: number) => `En iyi ${name} repoları (${year}): ${n} seçki`,
    metaDesc: (blurb: string, top: string) => `${blurb} Öne çıkanlar: ${top}. Vibe puanına göre sıralı.`,
    faqBest: (name: string) => `En iyi ${name.toLocaleLowerCase("tr-TR")} repoları hangileri?`,
    faqBestA: (name: string, list: string) => `Vibe puanına (popülerlik, güncellik ve bakım) göre ${name} kategorisinin başı çekenleri: ${list}.`,
    faqWhen: (name: string) => `${name} ne zaman gerekir?`,
    useThese: (u: string) => `${u}, bunlara bak.`,
    collection: (name: string) => `${name} repoları`,
    ranked: "Vibe puanına göre sıralı", alsoUseful: "Burada da işe yarar", askAi: "Yapay zekâna sor: ",
  },
  tags: {
    metaTitle: "Tüm etiketler: GitHub repolarını teknolojiye göre bul",
    metaDesc: "AIRepo kataloğundaki tüm teknoloji etiketleri: react, nextjs, python, rust, llm, mcp, self-hosted, rag ve yüzlercesi.",
    h1: "Etiketler", sub: (n: number) => `En az 3 repoya sahip ${n} etiket`,
  },
  tag: {
    metaTitle: (n: number, tag: string) => `En iyi ${n} #${tag} reposu`,
    metaDesc: (tag: string, top: string) => `Seçilmiş açık kaynak ${tag} repoları: ${top} ve dahası, vibe puanına göre sıralı.`,
    collection: (tag: string) => `#${tag} repoları`, sub: (tag: string) => `${tag} etiketli repolar, vibe puanına göre sıralı`,
  },
  repo: {
    metaTitle: (name: string, short: string, stars: string) => `${name}: vibe coder'lar için ${short} (${stars}★)`,
    metaDescTail: (cat: string, lang: string) => ` · ${cat}, ${lang}, alternatifler ve yapay zekâya hazır özet.`,
    multiLang: "çok dilli", alternativesKw: (n: string) => `${n} alternatifleri`,
    aiPrompt: (md: string, full: string) => `${md} adresini oku ve ${full} reposunu projeme eklememe yardım et. Benim stack'ime göre kurulum adımlarını anlat ve çalışması için gereken en kısa kodu göster.`,
    faqWhat: (n: string) => `${n} nedir?`,
    faqWhatA: (full: string, short: string, desc: string) => `${full}, GitHub'da bir ${short}: ${desc}`,
    noDesc: "Açıklama yok.",
    faqWhen: (n: string) => `${n} ne zaman kullanılır?`,
    faqAlt: (n: string) => `${n} için en iyi alternatifler hangileri?`,
    faqAltA: (cat: string, list: string) => `${cat} kategorisindeki popüler alternatifler: ${list}.`,
    faqAltNone: (cat: string) => `Şu an katalogdaki tek ${cat} reposu bu.`,
    faqMaint: (n: string) => `${n} aktif olarak geliştiriliyor mu?`,
    faqLic: (n: string) => `${n} hangi lisansı kullanıyor?`,
    faqLicA: (full: string, lic: string) => `${full}, ${lic} lisansıyla yayımlanıyor. Ticari kullanımdan önce repodaki LICENSE dosyasına bak.`,
    faqLicNone: "GitHub'da lisans bulunamadı. Yazar bir lisans ekleyene kadar “tüm hakları saklı” kabul et.",
    useWhen: (name: string, u: string, lang: string | null, tags: string) => `${u}, ${name} işini görür.${lang ? ` ${lang} ile yazılmış` : ""}${tags ? `${lang ? " ve" : ""} ${tags} etiketli stack'lere uyuyor.` : lang ? "." : ""}`,
    archived: (full: string) => `${full} GitHub'da arşivlenmiş, yani artık güncelleme almıyor.`,
    status: ["çok aktif geliştiriliyor", "aktif geliştiriliyor", "geliştiriliyor ama güncellemeler yavaşlıyor", "sessiz, son zamanlarda güncelleme yok"],
    maint: (full: string, status: string, ago: string, date: string, stars: string, issues: string) => `${full} ${status}: son push ${ago} (${date}). ${stars} yıldızı ve ${issues} açık issue'su var.`,
    archivedBadge: "arşivlenmiş", curatorNote: "Seçenin notu:", whatItIs: "Ne işe yarar", whenToUse: "Ne zaman kullanılır",
    category: "Kategori", alsoIn: "Ayrıca", starsL: "Yıldız", forks: "Fork", lastPush: "Son push", created: "Oluşturulma", issues: "Açık issue", website: "Web sitesi",
    quick: "Hızlı başlangıç", cloneCopied: "Clone komutu kopyalandı", handAi: "Yapay zekâna ver", promptCopied: "Prompt kopyalandı", openGh: "GitHub'da aç",
    alts: (n: string) => `${n} alternatifleri`, allCat: (c: string) => `Tüm ${c} →`, pairs: "Yanında iyi gider", faq: "SSS", avatar: (o: string) => `${o} avatarı`,
    readmeNote: "Açıklama ve README özeti GitHub'dan alındığı için İngilizce.",
  },
  stack: {
    metaTitleQ: (q: string) => `“${q}” için açık kaynak stack`, metaDescQ: (q: string) => `AIRepo stack oluşturucusunun şu proje için seçtiği repolar: ${q}`,
    metaTitle: "Stack oluşturucu: projeni anlat, repoları al",
    metaDesc: "Ne yaptığını tek cümleyle yaz. AIRepo her ihtiyacı (giriş, ödeme, yapay zekâ, veritabanı, yayına alma…) bulur ve her biri için en iyi açık kaynak repoyu seçer.",
    placeholder: "Ne yaptığını anlat…", aria: "Proje açıklaması", build: "Oluştur", tryOne: "Birini dene",
    examples: [
      "Giriş, Stripe ödemesi ve PDF'lerimle sohbet eden bir yapay zekâ SaaS'ı",
      "Yan projem için kendi sunucumda analitik ve uptime izleme",
      "Yerel LLM ve sesli girişi olan mobil uygulama",
      "Yapay zekâ ajanlarıyla iş akışlarını otomatikleştiren iç araç",
      "Animasyonlu, güzel bir açılış sayfası ve blog",
      "Küçük restoranlar için ödemeli stok takip uygulaması",
      "Yorum ve girişi olan gerçek zamanlı ortak beyaz tahta",
      "Abonelikli, e-posta bildirimli ve yönetim panelli online mağaza",
      "Bölümleri yazıya döken ve seslendirme üreten podcast uygulaması",
      "Klinik için takvimli, hatırlatmalı ve ödemeli randevu uygulaması",
      "Şirket dokümanlarım üzerinde yerel modelle çalışan RAG sohbet botu",
      "Yapay zekâ altyazılı masaüstü video editörü",
      "Claude Code için MCP araçları ve tarayıcı otomasyonlu kodlama ajanı kurulumu",
      "İzleme, log ve hata takibi olan Kubernetes kurulumu",
    ],
    nothing1: "Şununla eşleşen bir şey yok: ", nothing2: ". Somut parçalar yazmayı dene: giriş, ödeme, sohbet, veritabanı, yayına alma…",
    bestFit: "en uygun", also: "Bunlara da bak", needs: (n: number) => `${n} ihtiyaç bulundu`, one: "Tek cümle → koca bir stack",
    copyMd: "Markdown olarak kopyala", copied: "Stack kopyalandı, yapay zekâna yapıştır",
    letAi: "Bunu yapay zekân yapsın", letAiSub: "URL açabilen her ajan stack oluşturucuyu doğrudan çağırabilir:",
  },
  ai: {
    metaTitle: "Yapay zekâ ajanları için: MCP sunucusu, llms.txt ve JSON API",
    metaDesc: "Claude, Cursor, ChatGPT ya da herhangi bir ajanı AIRepo kataloğuna bağla: uzak MCP sunucusu, llms.txt, her sayfanın markdown ikizi, stack oluşturucu API'si ve OpenAPI şeması.",
    h1: "AIRepo'yu yapay zekâna bağla", sub: "Önce makineler okusun diye yapıldı. Her sayfanın bir markdown ikizi, her listenin bir API'si var.",
    claudeSub: "Tek komut. Sonra şunu sor: “AIRepo ile bu repo için bir stack seç”.",
    cursorSub: "mcp.json dosyana ya da ayarlarına ekle (uzak, streamable HTTP sunucusu).",
    rulesT: "Ajan kuralları (CLAUDE.md · AGENTS.md · .cursorrules)", rulesSub: "URL açabilen her ajanla çalışır, MCP gerekmez.",
    chatSub: "Bunu sohbete yapıştır.",
    chatCode: (u: string) => `${u}/api/stack?q=<projemi anlat>&format=md adresini aç ve oradan projem için açık kaynak repolar öner. Her GitHub reposunun linkini ver ve neden uyduğunu söyle.`,
    tools: "MCP araçları", endpoints: "Uç noktalar", cors: "CORS açık · anahtar gerekmez",
    ep: ["LLM'ler için dizin: kategoriler, etiketler, nasıl sorgulanır", "Tüm katalog tek bir markdown dosyasında", "Stack oluşturucu: ihtiyaçları bulur, repo seçer", "Sıralı arama (JSON ya da format=md)", "Tüm JSON katalog", "Her repo sayfasının markdown ikizi", "Kategori ve etiket sayfalarının markdown ikizi", "OpenAPI 3.1 şeması (GPT Actions, araç üreticileri)", "Uzak MCP sunucusu (streamable HTTP üzerinden JSON-RPC)"],
    tl: ["project: string → bulunan her ihtiyaç için en iyi repolar", "query, category?, limit? → sıralı repolar", "repo: owner/name → tam markdown profil + alternatifler", "→ sayılarıyla tüm kategoriler"],
  },
  add: {
    metaTitle: "GitHub reposu ekle: bir saniyede otomatik kategorize",
    metaDesc: "Bir GitHub URL'si yapıştır. AIRepo repoyu çeker, README ve konu etiketlerini okur, sonra otomatik olarak kategoriye koyar, etiketler ve puanlar.",
    aria: "GitHub repo URL'si", analyzing: "İnceleniyor…", analyze: "İncele ↵", analyzeShort: "İncele", failed: "İnceleme başarısız",
    intro1: "Herhangi bir açık GitHub reposunu yapıştır. AIRepo metadata'sını, konularını ve README'sini okur,", intro2: "sonra yaklaşık bir saniyede kategori, etiketler ve vibe puanı seçer.",
    listed: "zaten listede", confidence: "Sınıflandırıcı güveni", category: "Kategori", tags: "Etiketler", note: "Neden işe yarıyor? (isteğe bağlı not)",
    notePh: "ör. Next.js uygulamasına 10 dakikada passkey eklemenin en iyi yolu",
    publishFailed: "Yayınlama başarısız", committed: "Commit edildi, Vercel yayına alıyor", proposeFailed: "Önerin kaydedilemedi",
    savedNow: "Kaydedildi, şimdi ekleniyor", already: "Zaten AIRepo'da", savedReview: "Kaydedildi, inceleme bekliyor",
    published: "Yayınlandı.", liveIn: (s: number) => `Vercel yeniden derlerken ~${s} sn içinde yayında.`, liveNow: "Şu an yayında olmalı.", openPage: "Sayfayı aç", commit: "commit",
    key: "Küratör anahtarı", publishing: "Yayınlanıyor…", update: "Güncelle", publish: "Yayınla", openIts: "Sayfasını aç",
    dupPublishing: "Bunu biri zaten önermiş:", saved: "Kaydedildi.", publishingBody: " Kalite çıtasını geçiyor, o yüzden şimdi ekleniyor (genelde birkaç dakikada yayında). ",
    dupQueue: "Zaten inceleme sırasında.", queueBody: (r: string) => ` İnceleme sırasında${r}. Hiçbir şey kaybolmaz, istediğin zaman takip edebilirsin. `,
    track: (n: number | undefined) => `#${n} numaralı öneriyi takip et →`,
    isListed: "Bu repo zaten listede.", howAdd: "AIRepo'ya ekle, hesap gerekmez. 50+ yıldızı olan ve son bir yılda güncellenen repolar otomatik yayına girer, diğerleri incelenir.",
    saving: "Kaydediliyor…", addBtn: "AIRepo'ya ekle", viaIssue: "GitHub issue ile öner ↗", copyCli: "CLI komutunu kopyala", cliCopied: "CLI komutu kopyalandı",
    bar: "Otomatik kategori · otomatik etiket · vibe puanı",
    mine: "Önerilerin (bu tarayıcıda saklanır)",
    stateLabel: { publishing: "ekleniyor", pending: "incelemede", live: "yayında", rejected: "eklenmedi", failed: "takıldı" },
  },
  status: {
    title: "Öneri durumu",
    copy: {
      publishing: { t: "Ekleniyor", d: "Kalite çıtasını geçti ve yayınlanıyor. Genelde birkaç dakika içinde yayında olur." },
      pending: { t: "İnceleme bekliyor", d: (min: number) => `Kaydedildi ve inceleme sırasında. ${min}+ yıldızı olan ve son bir yılda güncellenen repolar otomatik girer, diğerleri elle incelenir.` },
      live: { t: "AIRepo'da yayında", d: "Katalogda. Eklediğin için teşekkürler!" },
      rejected: { t: "Eklenmedi", d: "Küratör bunu eklememeye karar verdi." },
      failed: { t: "Takıldı", d: "Yayınlarken bir şeyler ters gitti. Kaydedildi ve küratör hatayı görebiliyor, yani kaybolmayacak." },
    },
    proposal: (n: number, d: string) => `Öneri #${n} · ${d}`, open: "Sayfasını aç →", gh: "GitHub'da gör ↗", another: "Bir tane daha ekle",
  },
  notFound: { h: "Bu raf boş.", p: "Sepo bütün reyonlara baktı. Markette ara ya da aradığın repoyu rafa sen koy.", search: "AIRepo'da ara", add: "Repo ekle" },
  palette: {
    placeholders: (n: number) => [`${Math.floor(n / 100) * 100}+ repo, kategori ve etiket içinde ara…`, "“next.js için auth” dene", "Bir proje anlat: “ödemeli yapay zekâ SaaS'ı”", "Eklemek için bir GitHub URL'si yapıştır", "“yerel llm”, “vector db”, “tui” dene…"],
    loadFail: "Katalog yüklenemedi", openDetails: "Ayrıntıları aç", openGh: "GitHub'da aç", copyClone: "Clone komutunu kopyala", cloneCopied: "Clone komutu kopyalandı",
    copyMd: "Yapay zekânın okuyacağı linki kopyala (.md)", mdCopied: "Markdown linki kopyalandı", findAlts: "Alternatifleri bul",
    commands: "Komutlar", stackT: "Tek cümleden stack oluştur", stackS: "Projeni anlat, repoları al", addT: "GitHub reposu ekle", addS: "URL yapıştır, otomatik kategori ve etiket",
    aiT: "Yapay zekânı bağla", aiS: "MCP sunucusu, llms.txt, JSON API", promptT: "CLAUDE.md / .cursorrules için prompt'u kopyala", promptS: "Ajanın bu kataloğu kullansın", promptCopied: "Prompt kopyalandı, ajan kurallarına yapıştır",
    randT: "Şaşırt beni", randS: "Rastgele bir repo aç", browseT: "Tüm kategorilere göz at", recent: "Yeni eklenenler", categories: "Kategoriler",
    inCatalog: "Zaten katalogda", addSec: "Ekle", analyzeAdd: (f: string) => `${f} reposunu incele ve ekle`, analyzeSub: "Çek, kategorize et ve etiketle",
    stackSec: "Stack oluşturucu", stackFor: (q: string) => `“${q}” için stack oluştur`, stackForSub: "Bulduğu her ihtiyaç için en iyi repoyu seçer", repos: "Repolar", tags: "Etiketler",
    aria: "Repo, kategori ve komut ara", loading: "Katalog yükleniyor…", noResults: "Sonuç yok: ", escClear: "Temizlemek için ", escClear2: " tuşuna bas ya da ", tryStack: "stack oluşturucuyu dene",
    count: (r: number, c: number) => `${r} repo · ${c} kategori`, move: "↑↓ ile gez", open: "Aç", actions: "İşlemler",
  },
  copy: { copy: "Kopyala", copied: "Kopyalandı ✓", toast: "Panoya kopyalandı", fail: "Kopyalanamadı, seçip elle kopyala" },
};

export const DICT: Record<Lang, Dict> = { en, tr };
export const t = (lang: Lang): Dict => DICT[lang];

/** AI_PROMPT stays English on purpose: agents read it, and the API answers in English. */
