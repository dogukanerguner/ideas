import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getRepo } from "@/lib/data";
import { BAR, proposalStatus } from "@/lib/proposals";
import ProposalWatch from "@/components/ProposalWatch";
import { isLang, lhref, locale, t } from "@/lib/i18n";

export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang } = await params;
  return { title: t(isLang(lang) ? lang : "en").status.title, robots: { index: false } };
}

type P = PageProps<"/[lang]/add/status/[n]">;


export default async function StatusPage({ params }: P) {
  const { lang, n: raw } = await params;
  if (!isLang(lang)) notFound();
  const n = Number(raw);
  const T = t(lang);
  const D = T.status;
  const L = (p: string) => lhref(lang, p);
  const token = process.env.GITHUB_TOKEN;
  if (!token || !Number.isInteger(n) || n < 1) notFound();
  const s = await proposalStatus(token, n, (full) => { const [o, r] = full.split("/"); return Boolean(getRepo(o, r)); });
  if (!s) notFound();
  const cc = D.copy[s.state];
  const c = { t: cc.t, d: typeof cc.d === "function" ? cc.d(BAR.minStars) : cc.d };
  const [owner, name] = (s.repo ?? "/").split("/");
  return (
    <main className="wrap">
      <nav className="crumbs"><Link href={L("/")}>{T.crumbs.home}</Link> <span>/</span> <Link href={L("/add")}>{T.crumbs.add}</Link> <span>/</span> <span>#{s.number}</span></nav>
      <section className="panel panel-pad">
        <div className="section-title" style={{ padding: "0 0 6px" }}>{D.proposal(s.number, new Date(s.createdAt).toLocaleDateString(lang === "tr" ? locale(lang) : "en-GB", { day: "numeric", month: "short", year: "numeric" }))}</div>
        <h1 style={{ margin: "4px 0 10px" }}>{s.repo ?? s.title}</h1>
        <div className="note"><b>{c.t}.</b> {c.d}</div>
        {s.state === "rejected" && s.reason && <blockquote className="muted" style={{ whiteSpace: "pre-wrap", margin: "14px 0 0" }}>{s.reason}</blockquote>}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 16 }}>
          {s.state === "live" && <Link className="btn btn-accent" href={L(`/r/${owner}/${name}`)}>{D.open}</Link>}
          <a className="btn" href={s.url} target="_blank" rel="noopener">{D.gh}</a>
          <Link className="btn" href={L("/add")}>{D.another}</Link>
        </div>
        <ProposalWatch n={s.number} state={s.state} repo={s.repo} />
      </section>
    </main>
  );
}
