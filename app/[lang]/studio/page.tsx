import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import StudioLoader from "@/components/studio/StudioLoader";
import { alternates, isLang, lhref, t } from "@/lib/i18n";

const COPY = {
  en: {
    crumb: "Studio",
    title: "AIRepo Studio: turn a prompt, website or GitHub repo into a video",
    h1: "AIRepo Studio",
    lede: "Write a prompt, paste a website or a GitHub repo. Your own Claude or OpenAI key writes the storyboard, your ElevenLabs key voices it, and the video renders right in your browser as an MP4: 9:16, 16:9 or 1:1.",
    desc: "Free AI video studio: turn a prompt, a website or a GitHub repo into a narrated short video. Bring your own Claude/OpenAI and ElevenLabs keys; everything renders in your browser.",
  },
  tr: {
    crumb: "Stüdyo",
    title: "AIRepo Studio: prompt, web sitesi ya da GitHub reposundan video yap",
    h1: "AIRepo Studio",
    lede: "Bir prompt yaz, bir web sitesi ya da GitHub reposu ver. Senaryoyu kendi Claude veya OpenAI anahtarın yazar, ElevenLabs anahtarın seslendirir, video da doğrudan tarayıcında MP4 olarak çıkar: 9:16, 16:9 ya da 1:1.",
    desc: "Ücretsiz yapay zekâ video stüdyosu: bir prompt, web sitesi ya da GitHub reposunu seslendirmeli kısa videoya çevir. Kendi Claude/OpenAI ve ElevenLabs anahtarını getir; her şey tarayıcında render edilir.",
  },
};

export async function generateMetadata({ params }: PageProps<"/[lang]/studio">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const c = COPY[lang];
  // unlisted for now: no nav link, not in the sitemap, not indexed
  return { title: { absolute: c.title }, description: c.desc, robots: { index: false, follow: false }, alternates: alternates(lang, "/studio"), openGraph: { title: c.title, description: c.desc, type: "website", url: lhref(lang, "/studio") } };
}

export default async function StudioPage({ params }: PageProps<"/[lang]/studio">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const c = COPY[lang];
  return (
    <main className="wrap wrap-wide">
      <nav className="crumbs"><Link href={lhref(lang, "/")}>{t(lang).crumbs.home}</Link> <span>/</span> <span>{c.crumb}</span></nav>
      <h1 className="studio-h1">{c.h1}</h1>
      <p className="lede studio-lede">{c.lede}</p>
      <StudioLoader lang={lang} />
    </main>
  );
}
