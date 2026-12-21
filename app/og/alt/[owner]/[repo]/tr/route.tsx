import { reposWithAlternatives } from "@/lib/data";
import { alternativesCard } from "@/lib/og-cards";

/** Social card for the alternatives pages: /og/alt/{owner}/{repo} (en), /og/alt/{owner}/{repo}/tr */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return reposWithAlternatives().map((r) => ({ owner: r.owner, repo: r.name }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ owner: string; repo: string }> }) {
  const { owner, repo } = await params;
  return alternativesCard(owner, repo, "tr");
}
