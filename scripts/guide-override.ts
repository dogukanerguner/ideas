// README-verified command lists (data/guides-pre-override.json, keyed by repo, lower case) that replace a description's
// thin or broken one. Shared by scripts/guides-pre.ts (before the video is public) and scripts/guides.ts (after), so an
// override survives the guide being rebuilt from the public YouTube description.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const OVERRIDE = JSON.parse(readFileSync(join(root, "data", "guides-pre-override.json"), "utf8")) as Record<string, { commands: string[]; notes?: string[] }>;

export function override<G extends { repo: string; commands: string[]; notes: string[] }>(g: G): G {
  const o = OVERRIDE[g.repo.toLowerCase()];
  if (o) { g.commands = o.commands; g.notes = o.notes ?? []; }
  return g;
}
