/* Repos renamed or transferred on GitHub: old lowercase "owner/name" → current "Owner/Name".
   Written by scripts/add.ts when the API resolves a repo to a new name; the proxy 308s old URLs,
   and lookups (getRepo, videoFor) accept the old id so old links in videos and posts keep working. */
import moved from "../data/moved.json" with { type: "json" };

export const MOVED = moved as Record<string, string>;

/** lowercase id → lowercase current id (follows chains, stops on loops) */
export function canonId(id: string): string {
  let k = id.toLowerCase();
  for (let i = 0; i < 5 && MOVED[k]; i++) k = MOVED[k].toLowerCase();
  return k;
}
