import { NextResponse, type NextRequest } from "next/server";
import MD_NAMES from "./data/md-names.json";
import REPO_CASE from "./data/repo-case.json";
import MOVED from "./data/moved.json";

const REAL_MD = new Set((MD_NAMES as string[]).map((n) => `r/${n}`.toLowerCase()));
const COOKIE = "lang";
const YEAR = 60 * 60 * 24 * 365;
const BOT = /bot|crawl|spider|slurp|facebookexternalhit|embedly|preview|lighthouse|headless|curl|wget|python|node-fetch|axios|go-http|httpx|claude|gpt|perplexity/i;

/**
 * 1. Markdown twins: /r/a/b.md, /c/x.md, /t/y.md, /trending.md, and content negotiation for agents sending Accept: text/markdown.
 * 2. Language: English lives at the root (served from /en internally), Turkish under /tr.
 *    Default = `lang` cookie (set when someone switches), else Turkish for visitors from Turkey, else English.
 *    Crawlers and agents are never geo-redirected; they find /tr through hreflang.
 */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // 0a. repos renamed/transferred on GitHub → 308 to the current owner/name (old links live in videos and posts)
  const mv = pathname.match(/^(\/tr)?\/(r|alternatives|kurulum)\/([^/]+\/[^/]+?)(\.md)?$/);
  if (mv) {
    const to = (MOVED as Record<string, string>)[decodeURIComponent(mv[3]).toLowerCase()];
    if (to) {
      const url = req.nextUrl.clone();
      url.pathname = `${mv[1] ?? ""}/${mv[2]}/${to}${mv[4] ?? ""}`;
      return NextResponse.redirect(url, 308);
    }
  }

  // 0. /r/owner/name in the wrong letter case (people and LLMs often lowercase it) → 308 to the canonical casing
  const rc = pathname.match(/^(\/tr)?\/(r|kurulum)\/([^/]+\/[^/]+?)(\.md)?$/);
  if (rc) {
    const id = decodeURIComponent(rc[3]);
    // repo-case.json lists only names that contain capitals; every other catalog repo is all lowercase
    const canon = (REPO_CASE as Record<string, string>)[id.toLowerCase()] ?? id.toLowerCase();
    if (canon && canon !== id) {
      const url = req.nextUrl.clone();
      url.pathname = `${rc[1] ?? ""}/${rc[2]}/${canon}${rc[4] ?? ""}`;
      return NextResponse.redirect(url, 308);
    }
  }

  const m = pathname.match(/^\/(r\/[^/]+\/[^/]+|c\/[^/]+|t\/[^/]+|trending(?:\.md)?)$/);
  if (m) {
    const accept = req.headers.get("accept") ?? "";
    const real = REAL_MD.has(decodeURIComponent(m[1]).toLowerCase()); // a repo literally named *.md → its page, not a twin
    const isMd = pathname.endsWith(".md") && !real;
    if (isMd || (/text\/markdown/.test(accept) && !/text\/html/.test(accept))) {
      const url = req.nextUrl.clone();
      url.pathname = `/api/md/${m[1]}`;
      return NextResponse.rewrite(url);
    }
  }

  // Turkish install guides: /tr/kurulum/a/b.md (or Accept: text/markdown) → the guide as Markdown
  const k = pathname.match(/^\/tr\/kurulum\/([^/]+\/[^/]+)$/);
  if (k) {
    const accept = req.headers.get("accept") ?? "";
    const real = REAL_MD.has(`r/${decodeURIComponent(k[1])}`.toLowerCase()); // /tr/kurulum/google-labs-code/design.md is a page
    if ((pathname.endsWith(".md") && !real) || (/text\/markdown/.test(accept) && !/text\/html/.test(accept))) {
      const url = req.nextUrl.clone();
      url.pathname = `/api/md/kurulum/${k[1]}`;
      return NextResponse.rewrite(url);
    }
  }

  if (pathname.includes("/opengraph-image")) return NextResponse.next(); // /en/opengraph-image… is a real file route

  const cookie = req.cookies.get(COOKIE)?.value;

  // /tr/… is the Turkish site. Remember the choice.
  if (pathname === "/tr" || pathname.startsWith("/tr/")) {
    const res = NextResponse.next();
    if (cookie !== "tr") res.cookies.set(COOKIE, "tr", { path: "/", maxAge: YEAR, sameSite: "lax" });
    return res;
  }

  // /en/… is only the language switch: store the choice and go to the canonical, unprefixed URL.
  if (pathname === "/en" || pathname.startsWith("/en/")) {
    const url = req.nextUrl.clone();
    url.pathname = pathname.slice(3) || "/";
    const res = NextResponse.redirect(url, 307);
    res.cookies.set(COOKIE, "en", { path: "/", maxAge: YEAR, sameSite: "lax" });
    return res;
  }

  const ua = req.headers.get("user-agent") ?? "";
  const country = req.headers.get("x-vercel-ip-country") ?? "";
  const wantsTr = cookie ? cookie === "tr" : !BOT.test(ua) && (country === "TR" || (!country && /^tr\b/i.test(req.headers.get("accept-language") ?? "")));

  if (wantsTr) {
    const url = req.nextUrl.clone();
    url.pathname = pathname === "/" ? "/tr" : `/tr${pathname}`;
    const res = NextResponse.redirect(url, 307);
    res.headers.set("Vary", "Cookie, X-Vercel-IP-Country");
    return res;
  }

  const url = req.nextUrl.clone();
  url.pathname = pathname === "/" ? "/en" : `/en${pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  // every page route; skip APIs, Next internals, machine files, OG images and anything in /public
  matcher: [
    "/((?!api/|_next/|og/|mcp|sse|llms|openapi\\.json|robots\\.txt|sitemap\\.xml|manifest|favicon|icon|apple-icon|opengraph-image|brand/|studio/ev/|.*\\.(?:png|svg|ico|jpg|jpeg|webp|txt|xml|json|webmanifest)$).*)",
  ],
};
