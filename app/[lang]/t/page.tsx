import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { popularTags } from "@/lib/data";
import { alternates, isLang, lhref, t, social } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/t">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const d = t(lang).tags;
  return { title: d.metaTitle, description: d.metaDesc, alternates: alternates(lang, "/t"), ...social(lang, "/t", `${d.metaTitle} · AIRepo`, d.metaDesc) };
}

export default async function Tags({ params }: PageProps<"/[lang]/t">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const d = t(lang);
  const L = (p: string) => lhref(lang, p);
  const tags = popularTags(3);
  return (
    <main className="wrap wrap-wide">
      <nav className="crumbs"><Link href={L("/")}>{d.crumbs.home}</Link> <span>/</span> <span>{d.crumbs.tags}</span></nav>
      <section className="panel">
        <div className="panel-head"><span className="ico ico-cmd">#</span><div><h1>{d.tags.h1}</h1><div className="sub">{d.tags.sub(tags.length)}</div></div></div>
        <div className="panel-pad chips">
          {tags.map((tg) => <Link key={tg.tag} href={L(`/t/${tg.tag}`)} className="chip">#{tg.tag} <span style={{ color: "var(--text-3)" }}>{tg.count}</span></Link>)}
        </div>
      </section>
    </main>
  );
}
