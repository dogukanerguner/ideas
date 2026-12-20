import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AddForm from "@/components/AddForm";
import MyProposals from "@/components/MyProposals";
import { alternates, isLang, lhref, t, social } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/add">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const d = t(lang).add;
  return { title: d.metaTitle, description: d.metaDesc, alternates: alternates(lang, "/add"), ...social(lang, "/add", `${d.metaTitle} · AIRepo`, d.metaDesc) };
}

export default async function AddPage({ params, searchParams }: PageProps<"/[lang]/add">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const sp = await searchParams;
  const url = typeof sp.url === "string" ? sp.url : "";
  const canPublish = Boolean(process.env.ADMIN_TOKEN && process.env.GITHUB_TOKEN);
  const d = t(lang);
  return (
    <main className="wrap wrap-wide">
      <nav className="crumbs"><Link href={lhref(lang, "/")}>{d.crumbs.home}</Link> <span>/</span> <span>{d.crumbs.add}</span></nav>
      <AddForm initialUrl={url} canPublish={canPublish} lang={lang} />
      <MyProposals lang={lang} />
    </main>
  );
}
