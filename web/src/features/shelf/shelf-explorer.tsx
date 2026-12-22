"use client";

import Link from "next/link";
import { useState } from "react";
import { FilterGroup } from "@/components/filter-group";
import { BookIcon, ExternalIcon, NoteIcon } from "@/components/icons";
import { SHELF_KINDS, SHELF_STATUS, TRACKS, type ShelfItem } from "./meta";

type Props = { items: ShelfItem[]; publishedPosts: string[] };

const STATUS_ORDER: ShelfItem["status"][] = ["reading", "read", "want"];
type TrackKey = keyof typeof TRACKS;
type KindKey = keyof typeof SHELF_KINDS;

const options = <K extends string>(map: Record<K, string>) => (Object.entries(map) as [K, string][]).map(([key, text]) => ({ key, text }));

// 书架：按"在读 / 读过 / 想读"分组的卡片网格，可按方向与类型筛选
export function ShelfExplorer({ items, publishedPosts }: Props) {
  const [track, setTrack] = useState<TrackKey | null>(null);
  const [kind, setKind] = useState<KindKey | null>(null);
  const shown = items.filter((it) => (!track || it.tracks.includes(track)) && (!kind || it.kind === kind));
  const published = new Set(publishedPosts);

  return (
    <div>
      <div className="space-y-3">
        <FilterGroup label="按方向筛选" options={options(TRACKS)} value={track} onChange={setTrack} />
        <FilterGroup label="按类型筛选" options={options(SHELF_KINDS)} value={kind} onChange={setKind} />
      </div>

      {STATUS_ORDER.map((status, si) => {
        const group = shown.filter((it) => it.status === status);
        if (group.length === 0) return null;
        return (
          <section key={status} className="pt-20">
            <h2 className="num-heading" data-n={String(si + 1).padStart(2, "0")}>
              {SHELF_STATUS[status]}
              <span className="ml-3 font-mono text-sm font-normal tracking-normal text-subtle">{group.length}</span>
            </h2>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {group.map((it) => {
                const note = it.post && published.has(it.post) ? `/blog/${it.post}` : null;
                return (
                  <li key={it.id} id={it.id} className="scroll-mt-28">
                    <article className="tile">
                      <header className="mb-6 flex items-center justify-between">
                        <BookIcon className="!h-9 !w-9 text-accent-text [stroke-width:1.1]" />
                        <div className="-mr-2.5 flex text-fg-2">
                          {note && (
                            <Link href={note} aria-label={`《${it.title}》的读书笔记`} title="读书笔记" className="icon-btn text-xl">
                              <NoteIcon />
                            </Link>
                          )}
                          {it.url && (
                            <a href={it.url} aria-label={`访问 ${it.title}`} title="访问" className="icon-btn text-xl">
                              <ExternalIcon />
                            </a>
                          )}
                        </div>
                      </header>
                      <h3 className="tile-title text-lg font-semibold leading-snug tracking-tight">
                        {note ? <Link href={note}>{it.title}</Link> : it.url ? <a href={it.url}>{it.title}</a> : it.title}
                      </h3>
                      <p className="mt-1.5 text-sm text-subtle">{it.author}</p>
                      <p className="mt-3 text-[0.9375rem] leading-7 text-muted">{it.desc}</p>
                      {it.note && <p className="mt-4 border-l-2 border-accent-text pl-3.5 text-[0.9375rem] leading-7 text-fg-2">{it.note}</p>}
                      <p className="mt-auto pt-6 font-mono text-xs text-subtle">
                        {SHELF_KINDS[it.kind]} · {it.tracks.map((t) => TRACKS[t]).join(" / ")}
                      </p>
                    </article>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      {shown.length === 0 && <p className="pt-16 text-muted">没有符合条件的条目。</p>}
    </div>
  );
}
