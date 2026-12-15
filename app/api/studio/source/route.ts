import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { getRepo } from "@/lib/data";
import { fetchRepoRecord, parseRepoInput, RepoFetchError } from "@/lib/github";
import { json } from "@/lib/http";

// Studio source reader: a GitHub repo (facts + README) or a public web page (title + readable text).
// Keys never come here; this route only reads public material the creator points at.

const MAX_BYTES = 1_500_000;
const MAX_TEXT = 24_000;

function privateV4(ip: string): boolean {
  const [a, b] = ip.split(".").map(Number);
  return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 198 && (b === 18 || b === 19)) || a >= 224;
}
function privateIp(ip: string): boolean {
  if (isIP(ip) === 4) return privateV4(ip);
  const v = ip.toLowerCase();
  if (v.startsWith("::ffff:")) return privateV4(v.slice(7));
  return v === "::" || v === "::1" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe8") || v.startsWith("fe9") || v.startsWith("fea") || v.startsWith("feb") || v.startsWith("ff");
}
async function assertPublic(u: URL): Promise<void> {
  if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error("Only http(s) links are supported.");
  if (u.username || u.password) throw new Error("Links with credentials are not supported.");
  if (u.port && u.port !== "80" && u.port !== "443") throw new Error("Only standard ports are supported.");
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (/^(localhost|.*\.local|.*\.internal|.*\.localhost)$/i.test(host)) throw new Error("That address is not public.");
  const addrs = isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
  if (!addrs.length || addrs.some((a) => privateIp(a.address))) throw new Error("That address is not public.");
}

function decode(s: string): string {
  return s.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
}
function readable(html: string): { title: string; description: string; text: string } {
  const title = decode((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "").trim()).slice(0, 200);
  const description = decode(html.match(/<meta[^>]+(?:name|property)=["'](?:description|og:description)["'][^>]*content=["']([^"']*)["']/i)?.[1] ?? "").slice(0, 400);
  const body = html
    .replace(/<(script|style|noscript|svg|template|iframe)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<(nav|footer)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\/(p|div|li|h[1-6]|section|article|br|tr)>/gi, "\n")
    .replace(/<[^>]+>/g, " ");
  const text = decode(body).replace(/[ \t\f\v]+/g, " ").replace(/\s*\n\s*/g, "\n").replace(/\n{2,}/g, "\n").trim().slice(0, MAX_TEXT);
  return { title, description, text };
}

async function readPage(raw: string) {
  let u = new URL(raw);
  for (let hop = 0; hop < 4; hop++) {
    await assertPublic(u);
    const res = await fetch(u, { redirect: "manual", signal: AbortSignal.timeout(9000), headers: { "user-agent": "AIRepoStudio/1.0 (+https://airepo.store/studio)", accept: "text/html,application/xhtml+xml,text/plain;q=0.8" } });
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (!loc) throw new Error(`The page redirected without a target (${res.status}).`);
      u = new URL(loc, u);
      continue;
    }
    if (!res.ok) throw new Error(`The page answered ${res.status}.`);
    const type = res.headers.get("content-type") ?? "";
    if (!/text\/html|text\/plain|application\/xhtml/i.test(type)) throw new Error("That link is not a web page.");
    const reader = res.body?.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (reader) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      chunks.push(value);
      if (size > MAX_BYTES) { await reader.cancel(); break; }
    }
    const html = new TextDecoder().decode(Buffer.concat(chunks));
    const page = readable(/text\/plain/i.test(type) ? `<pre>${html.replace(/</g, "&lt;")}</pre>` : html);
    if (page.text.length < 80) throw new Error("Could not read enough text from that page (it may need JavaScript). Paste the text into the prompt instead.");
    return { kind: "web" as const, url: u.toString(), ...page };
  }
  throw new Error("Too many redirects.");
}

export async function GET(req: Request) {
  const raw = (new URL(req.url).searchParams.get("url") ?? "").trim();
  if (!raw) return json({ error: "Give a GitHub repo or a web page link." }, 400, false);
  const gh = parseRepoInput(raw);
  try {
    if (gh && /github\.com|^[\w.-]+\/[\w.-]+$/i.test(raw)) {
      const existing = getRepo(gh.owner, gh.name) ?? null;
      const r = await fetchRepoRecord(raw, { token: process.env.GITHUB_TOKEN, existing });
      const install = r.readme.match(/(?:^|\n)\s*(?:\$ )?((?:npm i(?:nstall)?|npx|pnpm (?:add|dlx)|yarn add|bun add|pip install|uv (?:tool install|add)|pipx install|brew install|cargo install|go install|docker run|curl -[a-zA-Z]+ \S+ \| (?:ba)?sh)[^\n`]{0,80})/)?.[1]?.trim();
      return json({
        kind: "repo",
        url: r.url,
        title: r.fullName,
        description: r.description,
        text: r.readme.slice(0, MAX_TEXT),
        repo: { fullName: r.fullName, description: r.description, stars: r.stars, license: r.license ?? "", language: r.language ?? "", install, avatar: r.avatar },
      }, 200, false);
    }
    return json(await readPage(raw.startsWith("http") ? raw : `https://${raw}`), 200, false);
  } catch (e) {
    const status = e instanceof RepoFetchError ? (e.status === 403 ? 429 : e.status) : 400;
    return json({ error: e instanceof RepoFetchError && e.status === 403 ? "GitHub rate limit hit — try again in a minute." : (e as Error).message }, status, false);
  }
}
