"use client";

import Link from "next/link";
import { categoryLabel } from "@/lib/categories";
import type { DrinkLog } from "@/lib/types";
import { Janome } from "./Janome";
import { useLogs } from "./LogsProvider";
import { Stars } from "./Stars";

export function LogCard({ log }: { log: DrinkLog }) {
  const { photoUrl } = useLogs();
  const url = photoUrl(log.photo_path);
  const color = `var(--c-${log.category})`;
  return (
    <Link href={`/log/${log.id}`} className="block min-w-0">
      <div className="grid aspect-[4/5] place-items-center overflow-hidden rounded-xl bg-surface" style={{ color }}>
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element -- 期限つき署名URLなので最適化しない
          <img src={url} alt="" loading="lazy" className="size-full object-cover" />
        ) : (
          <Janome className="w-1/2 opacity-70" />
        )}
      </div>
      <p className="mt-2 line-clamp-2 font-label text-base leading-snug">{log.name}</p>
      <p className="mt-1 flex flex-wrap items-baseline gap-x-2 text-sm">
        <Stars value={log.rating} />
        <span className="text-xs" style={{ color }}>
          {categoryLabel(log.category)}
        </span>
      </p>
      <p className="mt-0.5 text-xs text-muted tabular-nums">{log.drank_on.replaceAll("-", "/")}</p>
    </Link>
  );
}
