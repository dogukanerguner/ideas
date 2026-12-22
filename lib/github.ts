import { classify, extractTags } from "./classify.ts";
import type { Repo } from "./types.ts";

export function parseRepoInput(input: string): { owner: string; name: string } | null {
  const s = input.trim().replace(/\.git$/, "").replace(/\/+$/, "");
  const m =
    s.match(/github\.com[/:]([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)/i) ??
    s.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/);
  if (!m) return null;
  return { owner: m[1], name: m[2] };
}

type GhRepo = {
  name: string;
  full_name: string;
  owner: { login: string; avatar_url: string };
  html_url: string;
  description: string | null;
  homepage: string | null;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  language: string | null;
  license: { spdx_id: string | null; name: string } | null;
  topics?: string[];
  created_at: string;
  pushed_at: string;
  archived: boolean;
  private: boolean;
};

async function gh(path: string, token?: string, accept = "application/vnd.github+json"): Promise<Response> {
  return fetch(`https://api.github.com${path}`, {
    headers: {
      Accept: accept,
      "User-Agent": "airepo-portal",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ensp: " ", emsp: " ", thinsp: " ",
  middot: "·", bull: "•", hellip: "…", mdash: "—", ndash: "–", minus: "−", rarr: "→", larr: "←",
  harr: "↔", uarr: "↑", darr: "↓", rArr: "⇒", lArr: "⇐", raquo: "»", laquo: "«", rsquo: "’",
  lsquo: "‘", rdquo: "”", ldquo: "“", sbquo: "‚", bdquo: "„", copy: "©", reg: "®", trade: "™",
  deg: "°", times: "×", divide: "÷", plusmn: "±", le: "≤", ge: "≥", ne: "≠", asymp: "≈", sect: "§",
  para: "¶", dagger: "†", Dagger: "‡", prime: "′", Prime: "″", star: "☆", check: "✓", cross: "✗",
  euro: "€", pound: "£", yen: "¥", cent: "¢", frac12: "½", frac14: "¼", frac34: "¾", infin: "∞",
  zwj: "\u200d", zwnj: "", shy: "", lrm: "", rlm: "", vert: "|", verbar: "|", colon: ":", comma: ",",
  period: ".", excl: "!", quest: "?", num: "#", dollar: "$", percnt: "%", ast: "*", lpar: "(", rpar: ")",
  lsqb: "[", rsqb: "]", lcub: "{", rcub: "}", sol: "/", bsol: "\\", grave: "`", Hat: "^", lowbar: "_",
};

/** Decode HTML entities (named + decimal/hex numeric); unknown named entities are left as-is. */
export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : m;
    }
    return NAMED_ENTITIES[e] ?? NAMED_ENTITIES[e.toLowerCase()] ?? m;
  });
}

/** Turn a raw README into a short, human paragraph (no badges, html, code). */
export function cleanReadme(md: string): { excerpt: string; text: string } {
  let t = md
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<(picture|table|svg|style|script)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)/g, " ")
    // reference-style badges: [![alt][img]][link], [![alt](src)][link], ![alt][img]
    .replace(/\[\s*!\[[^\]]*\](\[[^\]]*\]|\([^)]*\))?\s*\]\[[^\]]*\]/g, " ")
    .replace(/!\[[^\]]*\](\[[^\]]*\])?/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\[[^\]]*\]/g, "$1")
    .replace(/^\s*\[[^\]]+\]:\s*\S+.*$/gm, " ")
    .replace(/`([^`]+)`/g, "$1")
    // emphasis: match the same delimiter on both sides; never eat snake_case underscores (node_modules)
    .replace(/(\*{2,3})([^*]{1,400}?)\1/g, "$2")
    .replace(/\*(?=\S)([^*\n]+?)\*/g, "$1")
    .replace(/(^|[^\w])(_{1,3})(?=\S)([^_\n]+?)\2(?!\w)/g, "$1$3")
    .replace(/~~([^~\n]+)~~/g, "$1");
  // decode entities last so decoded "<", "*", "[" are never mistaken for markup above
  t = decodeEntities(t);
  const text = t.replace(/\s+/g, " ").trim();
  const paras = t
    .split(/\n\s*\n/)
    .map((p) => p.replace(/^#+\s.*$/gm, "").replace(/^\s*(?:[-*+]\s+|[>|]\s*)/gm, "").replace(/\s+/g, " ").trim())
    .filter((p) => p.length >= 70 && !/^(table of contents|contents|license|installation)\b/i.test(p) && !/\|.*\|/.test(p) && (p.match(/[a-z]/gi)?.length ?? 0) > p.length * 0.6);
  let excerpt = "";
  for (const p of paras) {
    if (excerpt.length > 260) break;
    excerpt += (excerpt ? " " : "") + p;
  }
  if (excerpt.length > 720) excerpt = excerpt.slice(0, 700).replace(/\s+\S*$/, "") + "…";
  return { excerpt, text };
}

export class RepoFetchError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function fetchRepoRecord(
  input: string,
  opts: { token?: string; existing?: Repo | null; note?: string; category?: string } = {},
): Promise<Repo> {
  const parsed = parseRepoInput(input);
  if (!parsed) throw new RepoFetchError(`Not a GitHub repository: ${input}`, 400);
  const res = await gh(`/repos/${parsed.owner}/${parsed.name}`, opts.token);
  if (res.status === 404) throw new RepoFetchError(`Repository not found: ${parsed.owner}/${parsed.name}`, 404);
  if (!res.ok) throw new RepoFetchError(`GitHub API error ${res.status}: ${(await res.text()).slice(0, 200)}`, res.status);
  const r = (await res.json()) as GhRepo;
  if (r.private) throw new RepoFetchError("Private repositories are not supported", 400);

  let readmeRaw = "";
  const rr = await gh(`/repos/${r.full_name}/readme`, opts.token, "application/vnd.github.raw+json");
  if (rr.ok) readmeRaw = await rr.text();
  const { excerpt, text } = cleanReadme(readmeRaw);

  const topics = r.topics ?? [];
  const input2 = { name: r.name, description: r.description ?? "", topics, language: r.language, readme: text };
  const auto = classify(input2);
  const tags = extractTags(input2);

  const existing = opts.existing;
  const forced = opts.category ?? (existing?.manualCategory ? existing.category : undefined);
  const category = forced ?? auto.category;
  const categories = [category, ...auto.categories.filter((c) => c !== category)].slice(0, 3);
  const now = new Date().toISOString();

  const rec: Repo = {
    id: r.full_name.toLowerCase(),
    owner: r.owner.login,
    name: r.name,
    fullName: r.full_name,
    url: r.html_url,
    description: (r.description ?? "").trim(),
    homepage: r.homepage?.trim() || null,
    stars: r.stargazers_count,
    forks: r.forks_count,
    openIssues: r.open_issues_count,
    language: r.language,
    license: r.license?.spdx_id && r.license.spdx_id !== "NOASSERTION" ? r.license.spdx_id : r.license?.name ?? null,
    topics,
    createdAt: r.created_at,
    pushedAt: r.pushed_at,
    archived: r.archived,
    avatar: r.owner.avatar_url,
    readme: excerpt,
    category,
    categories,
    tags,
    addedAt: existing?.addedAt ?? now,
    updatedAt: now,
  };
  const note = opts.note ?? existing?.note;
  if (note) rec.note = note;
  if (forced) rec.manualCategory = true;
  return rec;
}

export function repoFileName(fullName: string): string {
  return `${fullName.toLowerCase().replace("/", "__")}.json`;
}
