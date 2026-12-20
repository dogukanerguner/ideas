import type { Metadata } from "next";
import Link from "next/link";
import { Mark, Wordmark } from "@/components/brand/Logo";
import Sepo from "@/components/brand/Sepo";
import { SITE } from "@/lib/site";
import type { IdiAccessory, IdiPose } from "@/components/brand/Idi";
import { alternates, isLang, lhref, t, social } from "@/lib/i18n";
import { notFound } from "next/navigation";

export async function generateMetadata({ params }: PageProps<"/[lang]/brand">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const m = lang === "tr"
    ? { title: "Marka: logo, renkler ve maskot Sepo", description: "AIRepo, yapay zekâ ajanının repo marketi. Logo, yazı logosu, renkler ve maskot Sepo; AIRepo'ya link verirken ya da hakkında yazarken serbestçe kullanabilirsin." }
    : { title: "Brand — logo, colours and Sepo the mascot", description: "AIRepo is your AI agent's repo store. The logo, wordmark, colours and Sepo the mascot, free to use when you link to or write about AIRepo." };
  return { ...m, alternates: alternates(lang, "/brand"), ...social(lang, "/brand", `${m.title} · AIRepo`, m.description) };
}

const TR = {
  lede: "“airepo.store'dan alışveriş yap” dersin, ajanın da sepetini projen için en iyi ve en güncel açık kaynak repolarla doldurur.",
  mark: "Logo, mercan rengi bir klavye tuşunun üstünde bir alışveriş çantası. Çantanın üzerinde yapay zekâ kıvılcımı ✦ var: market ve alışverişi yapan ajan. Mercan tuş, mürekkep çanta, etrafında bolca boşluk. Rengini değiştirme, esnetme, kontur ekleme ya da döndürme.",
  meet: "Sepo ile tanış", sepo: "Sepo (sepet + repo) canlanmış çanta. Ajanın için alışveriş yapar ve doğru repoyu bulunca sapının üstündeki yapay zekâ kıvılcımı yanar.",
  colours: "Renkler", downloads: "İndirmeler", free: "AIRepo'ya link verirken ya da hakkında yazarken serbestçe kullanılabilir. Hepsi şuradan üretiliyor:",
  cast: ["Hoş geldin", "Rafları geziyor", "Güncelliği kontrol ediyor", "Bu terk edilmiş!", "İşte stack'in", "Sepete attı"],
};

const COLORS: [string, string, string][] = [["Coral", "#ff6363", "accent, the keycap"], ["Ember", "#e2444f", "keycap shade"], ["Ink", "#1a0b0b", "the bag, text on coral"], ["Spark", "#ffd166", "Sepo's AI spark"], ["Night", "#12131a", "background"], ["Paper", "#f6f1ea", "light background"]];
const FILES: [string, string][] = [["Mark (SVG)", "/brand/mark.svg"], ["Mark 1024 (PNG)", "/brand/mark-1024.png"], ["Mark, flat", "/brand/mark-flat.svg"], ["Mark, mono ink", "/brand/mark-mono-ink.svg"], ["Mark, mono white", "/brand/mark-mono-white.svg"], ["Wordmark on dark", "/brand/wordmark-on-dark.svg"], ["Wordmark on light", "/brand/wordmark-on-light.svg"], ["Lockup on dark (SVG)", "/brand/lockup-on-dark.svg"], ["Lockup on dark (PNG)", "/brand/lockup-on-dark.png"], ["Lockup on light (SVG)", "/brand/lockup-on-light.svg"], ["Lockup on light (PNG)", "/brand/lockup-on-light.png"], ["Social preview 1280×640", "/brand/social-preview.png"]];
const CAST: [IdiPose, IdiAccessory, string][] = [["wave", "none", "Welcome in"], ["think", "none", "Browsing the shelves"], ["type", "headset", "Checking freshness"], ["shock", "none", "That one's abandoned!"], ["present", "none", "Here's your stack"], ["celebrate", "party", "Checked out"]];

export default async function BrandPage({ params }: PageProps<"/[lang]/brand">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const tr = lang === "tr";
  const T = t(lang);
  return (
    <main className="wrap wrap-wide">
      <nav className="crumbs"><Link href={lhref(lang, "/")}>{T.crumbs.home}</Link> <span>/</span> <span>{T.crumbs.brand}</span></nav>
      <section className="panel panel-pad">
        <div style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
          <Mark size={88} title="AIRepo" />
          <Wordmark height={64} />
        </div>
        <p className="lede" style={{ marginTop: 18 }}>
          {tr ? <><b>{SITE.sloganTr}.</b> <span className="muted">({SITE.slogan}.)</span> {TR.lede}</> : <><b>{SITE.slogan}.</b> <span className="muted">({SITE.sloganTr}.)</span> You tell your agent “shop at airepo.store”, and it fills its bag with the best, most current open-source repos for your project.</>}
        </p>
        <p className="muted" style={{ marginBottom: 0 }}>
          {tr ? TR.mark : <>The mark is a <b>shopping bag</b> on a coral keycap, with the <b>AI spark ✦</b> punched into it: the store, and the agent doing the shopping. Coral keycap, ink bag, plenty of room around it. Don&apos;t recolour, stretch, outline or rotate it.</>}
        </p>
      </section>

      <section className="panel panel-pad stack-gap">
        <div className="section-title" style={{ padding: "0 0 10px" }}>{tr ? TR.meet : "Meet Sepo"}</div>
        <p className="muted" style={{ marginTop: 0 }}>{tr ? TR.sepo : <>Sepo (from <i>sepet</i>, Turkish for basket, plus <i>repo</i>) is the bag, alive. It shops for your agent, and the AI spark above its handle lights up when it finds the right repo.</>}</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 12 }}>
          {CAST.map(([pose, acc, label], i) => (
            <figure key={pose} style={{ margin: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, padding: "12px 0", background: "var(--fill-soft)", borderRadius: 12 }}>
              <Sepo pose={pose} accessory={acc} size={150} />
              <figcaption className="muted" style={{ fontSize: 12.5 }}>{tr ? TR.cast[i] : label}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="panel panel-pad stack-gap">
        <div className="section-title" style={{ padding: "0 0 10px" }}>{tr ? TR.colours : "Colours"}</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 12 }}>
          {COLORS.map(([n, hex, use]) => (
            <div key={hex} style={{ borderRadius: 12, overflow: "hidden", border: "1px solid var(--line-soft)" }}>
              <div style={{ height: 64, background: hex }} />
              <div style={{ padding: "8px 10px" }}><b>{n}</b> <span className="mono muted">{hex}</span><div className="muted" style={{ fontSize: 12 }}>{use}</div></div>
            </div>
          ))}
        </div>
      </section>

      <section className="panel panel-pad stack-gap">
        <div className="section-title" style={{ padding: "0 0 10px" }}>{tr ? TR.downloads : "Downloads"}</div>
        <div className="chips">{FILES.map(([n, f]) => <a key={f} className="chip" href={f} download>{n} ↓</a>)}</div>
        <p className="muted" style={{ fontSize: 12.5, marginBottom: 0 }}>{tr ? TR.free : "Free to use when linking to or writing about AIRepo. Everything is generated from"} <code>scripts/brand.mjs</code>.</p>
      </section>
    </main>
  );
}
