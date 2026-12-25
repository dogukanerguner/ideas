// Which Turkish install guides changed since <base>? Prints their live URLs for scripts/indexnow.mjs.
//   node scripts/indexnow.mjs $(node scripts/indexnow-guides.mjs <base-commit>)
// A guide counts as changed when its entry in data/guides.json or data/guides-pre.json differs from <base>,
// or when one of its videos in data/videos.json does (a video going public changes the page).
// URLs come from the live sitemap, so only deployed guides are sent, in their canonical casing. Run after the deploy.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const base = process.argv[2];
const FILES = { "data/guides.json": "repo", "data/guides-pre.json": "repo", "data/videos.json": "id" };
const moved = JSON.parse(readFileSync("data/moved.json", "utf8"));
const canon = (id) => moved[id.toLowerCase()]?.toLowerCase() ?? id.toLowerCase();

function at(ref, file) {
  if (!ref || /^0+$/.test(ref)) return [];
  try {
    return JSON.parse(execFileSync("git", ["show", `${ref}:${file}`], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 64 << 20 }));
  } catch {
    return []; // file did not exist at <base>, or <base> is unknown: everything in it is new
  }
}

const changed = new Set();
for (const [file, key] of Object.entries(FILES)) {
  const before = new Map(at(base, file).map((x) => [x[key], JSON.stringify(x)]));
  for (const x of JSON.parse(readFileSync(file, "utf8"))) if (before.get(x[key]) !== JSON.stringify(x)) changed.add(canon(x.repo));
}
if (!changed.size) process.exit(0);

const xml = await (await fetch("https://airepo.store/sitemap.xml")).text();
const live = [...xml.matchAll(/<loc>https:\/\/airepo\.store(\/tr\/kurulum\/([^/<]+\/[^/<]+))<\/loc>/g)].filter((m) => changed.has(canon(decodeURIComponent(m[2]))));
if (!live.length) process.exit(0);

const paths = ["/tr/kurulum", "/llms.txt", ...live.flatMap(([, p, id]) => [p, `${p}.md`, `/tr/r/${id}`, `/r/${id}`])];
console.log(paths.join(" "));
