"use client";

import Link from "next/link";
import { useState } from "react";
import { FilterGroup } from "@/components/filter-group";
import { ArrowRight, ArrowUpRight } from "@/components/icons";
import { SHELF_KINDS, SHELF_STATUS, TRACKS, type ShelfItem } from "./meta";

type Props = { items: ShelfItem[]; publishedPosts: string[] };

const STATUS_ORDER: ShelfItem["status"][] = ["reading", "read", "want"];
type TrackKey = keyof typeof TRACKS;
type KindKey = keyof typeof SHELF_KINDS;

const options = <K extends string>(map: Record<K, string>) => (Object.entries(map) as [K, string][]).map(([key, text]) => ({ key, text }));

// 书架：按"在读 / 读过 / 想读"分组的列表，可按方向与类型筛选
export function ShelfExplorer({ items, publishedPosts }: Props) {
  const [track, setTrack] = useState<TrackKey | null>(null);
  const [kind, setKind] = useState<KindKey | null>(null);
  const shown = items.filter((it) => (!track || it.tracks.includes(track)) && (!kind || it.kind === kind));
  const published = new Set(publishedPosts);

  return (
    <div>
      <div className="band space-y-3 border-t border-line py-6">
        <FilterGroup label="按方向筛选" options={options(TRACKS)} value={track} onChange={setTrack} />
        <FilterGroup label="按类型筛选" options={options(SHELF_KINDS)} value={kind} onChange={setKind} />
      </div>

      {STATUS_ORDER.map((status) => {
        const group = shown.filter((it) => it.status === status);
        if (group.length === 0) return null;
        return (
          <section key={status} className="band border-t border-line py-10">
            <h2 className="flex items-center gap-2.5 text-sm font-medium text-fg-2">
              {SHELF_STATUS[status]}
              <span className="meta rounded-full border border-line px-2 py-0.5 text-[0.6875rem]">{group.length}</span>
            </h2>
            <ul className="mt-3">
              {group.map((it) => (
                <li key={it.id} id={it.id} className="scroll-mt-24 border-t border-line py-5 first:border-t-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <h3 className="font-medium leading-snug tracking-tight">{it.title}</h3>
                    <p className="shrink-0 text-xs text-subtle">
                      {SHELF_KINDS[it.kind]} · {it.tracks.map((t) => TRACKS[t]).join(" / ")}
                    </p>
                  </div>
                  <p className="mt-1 text-sm text-subtle">{it.author}</p>
                  <p className="mt-2.5 text-[0.9375rem] leading-7 text-muted">{it.desc}</p>
                  {it.note && <p className="mt-3 border-l-2 border-accent pl-3.5 leading-7 text-fg-2">{it.note}</p>}
                  {((it.post && published.has(it.post)) || it.url) && (
                    <p className="mt-3 flex gap-4 text-sm">
                      {it.post && published.has(it.post) && (
                        <Link href={`/blog/${it.post}`} className="group inline-flex items-center gap-1 text-accent-text">
                          读书笔记
                          <ArrowRight className="transition-transform duration-300 ease-swift group-hover:translate-x-0.5" />
                        </Link>
                      )}
                      {it.url && (
                        <a href={it.url} className="inline-flex items-center gap-1 text-muted transition-colors hover:text-fg">
                          访问
                          <ArrowUpRight />
                        </a>
                      )}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      {shown.length === 0 && <p className="band border-t border-line py-10 text-muted">没有符合条件的条目。</p>}
    </div>
  );
}
