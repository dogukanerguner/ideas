"use client";
import Link from "next/link";
import Sepo from "@/components/brand/Sepo";
import { useLang } from "@/components/client";
import { lhref, t } from "@/lib/i18n";

export default function NotFound() {
  const lang = useLang();
  const d = t(lang).notFound;
  return (
    <main className="wrap" style={{ textAlign: "center", padding: "60px 16px" }}>
      <Sepo pose="shrug" size={200} />
      <h1 style={{ marginTop: 10 }}>{d.h}</h1>
      <p className="muted">{d.p}</p>
      <div style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: 16 }}>
        <Link className="btn btn-accent" href={lhref(lang, "/")}>{d.search}</Link>
        <Link className="btn" href={lhref(lang, "/add")}>{d.add}</Link>
      </div>
    </main>
  );
}
