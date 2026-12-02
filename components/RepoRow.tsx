import Link from "next/link";
import type { RepoV } from "@/lib/data";
import { fmtStars } from "@/lib/data";
import { lhref, t, type Lang } from "@/lib/i18n";
import { Avatar } from "./ui";

export default function RepoRow({ r, rank, lang = "en" }: { r: RepoV; rank?: number; lang?: Lang }) {
  return (
    <Link href={lhref(lang, `/r/${r.owner}/${r.name}`)} className="row">
      <Avatar src={r.avatar} alt={t(lang).repo.avatar(r.owner)} />
      <span className="row-main">
        <span className="row-name">{r.name}</span>
        <span className="row-sub">{r.description}</span>
      </span>
      <span className="row-right">
        {rank !== undefined && <span className="hide-sm mono">#{rank}</span>}
        <span className="kbd">★ {fmtStars(r.stars)}</span>
      </span>
    </Link>
  );
}
