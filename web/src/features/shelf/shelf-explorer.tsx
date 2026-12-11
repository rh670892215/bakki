"use client";

import Link from "next/link";
import { useState } from "react";
import { Meta, SectionLabel } from "@/components/section-label";
import { SHELF_KINDS, SHELF_STATUS, TRACKS, type ShelfItem } from "./meta";

type Props = { items: ShelfItem[]; publishedPosts: string[] };

const STATUS_ORDER: ShelfItem["status"][] = ["reading", "read", "want"];
type TrackKey = keyof typeof TRACKS;
type KindKey = keyof typeof SHELF_KINDS;

// 一组互斥的筛选按钮（"全部" + 各个取值）
function Segmented<K extends string>({
  options,
  value,
  onChange,
}: {
  options: Record<K, string>;
  value: K | null;
  onChange: (v: K | null) => void;
}) {
  const entries: [string, K | null][] = [["全部", null], ...(Object.entries(options) as [K, string][]).map(([k, l]): [string, K] => [l, k])];
  return (
    <div className="flex flex-wrap overflow-hidden rounded-lg border border-line-strong text-sm">
      {entries.map(([label, v]) => (
        <button
          key={label}
          type="button"
          onClick={() => onChange(v)}
          aria-pressed={value === v}
          className={`border-r border-line-strong px-3.5 py-1.5 last:border-r-0 ${
            value === v ? "bg-ink text-paper" : "bg-card-2 text-ink-2 hover:bg-card"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function ShelfExplorer({ items, publishedPosts }: Props) {
  const [track, setTrack] = useState<TrackKey | null>(null);
  const [kind, setKind] = useState<KindKey | null>(null);
  const shown = items.filter((it) => (!track || it.tracks.includes(track)) && (!kind || it.kind === kind));
  const published = new Set(publishedPosts);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <p className="font-mono text-sm uppercase tracking-wider text-subtle">
          {shown.length} 项{track && ` · ${TRACKS[track]}`}
          {kind && ` · ${SHELF_KINDS[kind]}`}
        </p>
        <div className="flex flex-wrap gap-3">
          <Segmented options={TRACKS} value={track} onChange={setTrack} />
          <Segmented options={SHELF_KINDS} value={kind} onChange={setKind} />
        </div>
      </div>

      {STATUS_ORDER.map((status) => {
        const group = shown.filter((it) => it.status === status);
        if (group.length === 0) return null;
        return (
          <section key={status} className="mt-14">
            <SectionLabel title={`${SHELF_STATUS[status]} · ${group.length}`} />
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {group.map((it) => (
                <article key={it.id} id={it.id} className="flex scroll-mt-8 flex-col rounded-2xl bg-card p-6">
                  <Meta tag={SHELF_KINDS[it.kind]}>{it.tracks.map((t) => TRACKS[t]).join(" · ")}</Meta>
                  <h3 className="mt-4 text-lg font-semibold leading-snug tracking-tight">{it.title}</h3>
                  <p className="mt-1 text-sm text-subtle">{it.author}</p>
                  <p className="mt-3 text-sm leading-6 text-muted">{it.desc}</p>
                  {it.note && <p className="mt-4 border-l-2 border-clay pl-3 font-serif leading-7 text-ink-2">{it.note}</p>}
                  <div className="mt-auto flex flex-wrap gap-2 pt-6 text-sm">
                    {it.post && published.has(it.post) && (
                      <Link href={`/blog/${it.post}`} className="rounded-lg bg-line px-3 py-1.5 transition-colors hover:bg-line-strong">
                        读书笔记 →
                      </Link>
                    )}
                    {it.url && (
                      <a href={it.url} className="rounded-lg border border-line-strong px-3 py-1.5 text-ink-2 transition-colors hover:bg-card-2">
                        访问 ↗
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
