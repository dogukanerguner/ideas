"use client";

import dynamic from "next/dynamic";
import type { Lang } from "./schema";

// Remotion, the web renderer and the LLM SDK only run in the browser, and only on this page.
const Studio = dynamic(() => import("./Studio"), { ssr: false, loading: () => <div className="panel panel-pad muted">…</div> });

export default function StudioLoader({ lang }: { lang: Lang }) {
  return <Studio lang={lang} />;
}
