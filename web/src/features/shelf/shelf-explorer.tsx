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

// 书架：按"在读 / 读过 / 想读"分组的目录式列表，可按方向与类型筛选
export function ShelfExplorer({ items, publishedPosts }: Props) {
  const [track, setTrack] = useState<TrackKey | null>(null);
  const [kind, setKind] = useState<KindKey | null>(null);
  const shown = items.filter((it) => (!track || it.tracks.includes(track)) && (!kind || it.kind === kind));
  const published = new Set(publishedPosts);

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-12 gap-y-1 border-t border-ink pt-3">
        <FilterGroup label="按方向筛选" options={options(TRACKS)} value={track} onChange={setTrack} />
        <FilterGroup label="按类型筛选" options={options(SHELF_KINDS)} value={kind} onChange={setKind} />
      </div>

      {STATUS_ORDER.map((status) => {
        const group = shown.filter((it) => it.status === status);
        if (group.length === 0) return null;
        return (
          <section key={status} className="mt-14 grid gap-x-10 gap-y-4 md:mt-20 lg:grid-cols-12">
            <div className="flex items-baseline gap-4 lg:sticky lg:top-8 lg:col-span-2 lg:block lg:self-start">
              <h2 className="display text-4xl md:text-5xl">{SHELF_STATUS[status]}</h2>
              <p className="eyebrow lg:mt-3">{group.length} 项</p>
            </div>
            <ul className="border-t border-line lg:col-span-10">
              {group.map((it) => (
                <li key={it.id} id={it.id} className="grid scroll-mt-8 gap-x-10 gap-y-3 border-b border-line py-6 md:grid-cols-10 md:py-7">
                  <div className="md:col-span-4">
                    <h3 className="text-lg font-medium leading-snug tracking-tight">{it.title}</h3>
                    <p className="mt-1.5 text-sm text-subtle">{it.author}</p>
                  </div>
                  <div className="md:col-span-4">
                    <p className="text-[0.9375rem] leading-7 text-muted">{it.desc}</p>
                    {it.note && <p className="mt-3 border-l-2 border-seal pl-4 font-serif text-lg leading-relaxed text-ink-2">{it.note}</p>}
                  </div>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 md:col-span-2 md:flex-col md:items-end md:justify-start">
                    <p className="text-[0.8125rem] text-subtle">
                      {SHELF_KINDS[it.kind]} · {it.tracks.map((t) => TRACKS[t]).join(" / ")}
                    </p>
                    <p className="flex gap-5 text-sm">
                      {it.post && published.has(it.post) && (
                        <Link href={`/blog/${it.post}`} className="group inline-flex items-center gap-1.5 text-ink-2 transition-colors hover:text-seal">
                          笔记
                          <ArrowRight className="transition-transform duration-300 ease-swift group-hover:translate-x-0.5" />
                        </Link>
                      )}
                      {it.url && (
                        <a href={it.url} className="inline-flex items-center gap-1.5 text-ink-2 transition-colors hover:text-seal">
                          访问
                          <ArrowUpRight />
                        </a>
                      )}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      {shown.length === 0 && <p className="mt-14 text-muted">没有符合条件的条目。</p>}
    </div>
  );
}
