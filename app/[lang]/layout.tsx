import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Mark, Wordmark } from "@/components/brand/Logo";
import GlobalPalette from "@/components/GlobalPalette";
import { LangSwitch, OpenPaletteButton } from "@/components/client";
import { JsonLd } from "@/components/ui";
import { alternates, isLang, lhref, LANGS, t } from "@/lib/i18n";
import { SITE } from "@/lib/site";
import "../globals.css";

const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-inter", display: "swap" });

export const dynamicParams = false;
export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const d = t(lang);
  return {
    metadataBase: new URL(SITE.url),
    title: { default: d.title, template: "%s · AIRepo" },
    description: d.metaDescription,
    applicationName: SITE.name,
    keywords: ["vibe coding", "github repositories", "open source", "awesome list", "AI tools", "MCP", "llms.txt", "developer tools", "SaaS starter", "tech stack", ...(lang === "tr" ? ["açık kaynak", "yapay zekâ araçları", "github repoları", "yapay zekâ ajanı"] : [])],
    alternates: { ...alternates(lang, "/"), types: { "text/markdown": "/llms.txt" } },
    openGraph: { type: "website", siteName: SITE.name, title: d.title, description: d.tagline, url: lhref(lang, "/"), locale: d.ogLocale, alternateLocale: lang === "tr" ? "en_US" : "tr_TR" },
    twitter: { card: "summary_large_image", title: d.title, description: d.tagline },
    robots: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
    other: { "ai-catalog": `${SITE.url}/llms.txt` },
  };
}

export const viewport: Viewport = { themeColor: "#12131a", colorScheme: "dark" };

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const d = t(lang);
  const L = (p: string) => lhref(lang, p);
  return (
    <html lang={d.htmlLang} className={inter.variable}>
      <head>
        <link rel="alternate" type="text/plain" title="llms.txt" href="/llms.txt" />
        <link rel="help" href={L("/ai")} />
      </head>
      <body>
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "WebSite",
                "@id": `${SITE.url}/#website`,
                url: SITE.url,
                name: SITE.name,
                description: d.description,
                inLanguage: ["en", "tr"],
                potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${SITE.url}${L("/stack")}?q={search_term_string}` }, "query-input": "required name=search_term_string" },
              },
              { "@type": "Organization", "@id": `${SITE.url}/#org`, name: "asveas", url: "https://asveas.com", sameAs: [`https://github.com/${SITE.repo}`, ...SITE.social.map((x) => x.url)] },
            ],
          }}
        />
        <header className="topbar">
          <Link href={L("/")} className="brand" aria-label={d.nav.home}>
            <Mark size={24} /> <Wordmark height={20} /> <small className="hide-sm">{d.nav.sub}</small>
          </Link>
          <nav className="nav" aria-label={d.nav.main}>
            <Link href={L("/c")} className="hide-sm">{d.nav.browse}</Link>
            <Link href={L("/trending")}>{d.nav.trending}</Link>
            {lang === "tr" && <Link href="/tr/kurulum" className="hide-sm">Kurulum</Link>}
            <Link href={L("/stack")} className="hide-sm">{d.nav.stack}</Link>
            <Link href={L("/add")} className="hide-sm">{d.nav.add}</Link>
            <Link href={L("/ai")}>{d.nav.ai}</Link>
            <LangSwitch lang={lang} />
            <OpenPaletteButton lang={lang} />
          </nav>
        </header>
        {children}
        <footer className="footer">
          <span>
            {d.footer} <a href={SITE.design.url}>{SITE.design.name}</a>
          </span>
          <nav aria-label={d.nav.machine}>
            {lang === "tr" && (
              <>
                <Link href="/tr/kurulum">Kurulum rehberleri</Link>
                <Link href="/tr/en-iyi">En iyi listeler</Link>
                <Link href="/tr/karsilastir">Karşılaştırmalar</Link>
              </>
            )}
            <a href="/llms.txt">llms.txt</a>
            <a href="/llms-full.txt">llms-full.txt</a>
            <a href="/api/repos">JSON</a>
            <a href="/openapi.json">OpenAPI</a>
            <Link href={L("/ai")}>MCP</Link>
            <a href="/sitemap.xml">Sitemap</a>
            <Link href={L("/brand")}>{d.nav.brand}</Link>
            <a href={`https://github.com/${SITE.repo}`}>GitHub</a>
            {SITE.social.map((x) => (
              <a key={x.name} href={x.url} rel="me noopener" target="_blank">{x.name}</a>
            ))}
            <LangSwitch lang={lang} full />
          </nav>
        </footer>
        <GlobalPalette />
      </body>
    </html>
  );
}
