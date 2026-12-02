import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = { title: "404 · AIRepo", robots: { index: false } };

/** URLs that match no route at all. Pages under /[lang] use app/[lang]/not-found.tsx instead. */
export default function GlobalNotFound() {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        <main className="wrap" style={{ textAlign: "center", padding: "80px 16px" }}>
          <h1>This shelf is empty.</h1>
          <p className="muted">Bu raf boş.</p>
          <div style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: 16 }}>
            <a className="btn btn-accent" href="/">Search AIRepo</a>
            <a className="btn" href="/tr">AIRepo&apos;da ara</a>
          </div>
        </main>
      </body>
    </html>
  );
}
