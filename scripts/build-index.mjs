// Combines data/repos/*.json into data/index.json (imported by the app at build time).
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = join(root, "data", "repos");
const repos = readdirSync(dir)
  .filter((f) => f.endsWith(".json"))
  .map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")))
  .sort((a, b) => b.stars - a.stars);
writeFileSync(join(root, "data", "index.json"), JSON.stringify({ generatedAt: new Date().toISOString(), repos }));
// repos whose own name ends in ".md" (e.g. google-labs-code/design.md): the proxy must not treat their page URL as a markdown twin
writeFileSync(join(root, "data", "md-names.json"), JSON.stringify(repos.map((r) => `${r.owner}/${r.name}`).filter((n) => n.toLowerCase().endsWith(".md"))));
// lowercase id → canonical "Owner/Name" for repos with capitals: the proxy 308s /r/owner/name to the real casing (static pages are case-sensitive)
writeFileSync(join(root, "data", "repo-case.json"), JSON.stringify(Object.fromEntries(repos.map((r) => `${r.owner}/${r.name}`).filter((n) => n !== n.toLowerCase()).map((n) => [n.toLowerCase(), n]))));
console.log(`AIRepo: indexed ${repos.length} repos`);
