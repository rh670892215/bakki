"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { FilterGroup } from "@/components/filter-group";
import type { PostMeta } from "./posts";

// 博客列表：按年份分组，可按标签筛选、按关键词过滤（纯客户端，文章元信息在构建期已全部生成）
export function BlogExplorer({ posts }: { posts: PostMeta[] }) {
  const tags = useMemo(() => {
    const count = new Map<string, number>();
    for (const post of posts) for (const tag of post.tags) count.set(tag, (count.get(tag) ?? 0) + 1);
    return [...count.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([tag, n]) => ({ key: tag, text: tag, count: n }));
  }, [posts]);
  const [tag, setTag] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const shown = posts.filter(
    (p) => (!tag || p.tags.includes(tag)) && (!q || `${p.title} ${p.summary} ${p.tags.join(" ")}`.toLowerCase().includes(q)),
  );
  const years = new Map<string, PostMeta[]>();
  for (const post of shown) {
    const year = post.date.slice(0, 4);
    years.set(year, [...(years.get(year) ?? []), post]);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-3 border-t border-ink pt-3">
        <FilterGroup label="按标签筛选" options={tags} value={tag} onChange={setTag} />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="过滤标题与摘要…"
          aria-label="过滤文章"
          className="h-9 w-full border-b border-line-strong bg-transparent text-sm outline-none transition-colors placeholder:text-subtle focus:border-ink sm:w-56"
        />
      </div>

      {[...years.entries()].map(([year, list]) => (
        <section key={year} className="mt-14 grid gap-x-10 gap-y-4 md:mt-20 lg:grid-cols-12">
          <div className="flex items-baseline gap-4 lg:sticky lg:top-8 lg:col-span-2 lg:block lg:self-start">
            <h2 className="display text-5xl md:text-6xl">{year}</h2>
            <p className="eyebrow lg:mt-3">{list.length} 篇</p>
          </div>
          <ul className="border-t border-line lg:col-span-10">
            {list.map((post) => (
              <li key={post.slug} className="border-b border-line">
                <Link href={`/blog/${post.slug}`} className="group grid gap-x-8 gap-y-2 py-6 md:grid-cols-[3.5rem_1fr_auto] md:items-baseline md:py-7">
                  <time dateTime={post.date} className="eyebrow md:pt-1">
                    {post.date.slice(5)}
                  </time>
                  <div className="min-w-0">
                    <h3 className="text-[1.3rem] font-medium leading-snug tracking-tight decoration-seal decoration-1 underline-offset-[0.25em] group-hover:underline">
                      {post.title}
                    </h3>
                    {post.summary && <p className="mt-2 max-w-3xl leading-7 text-muted">{post.summary}</p>}
                  </div>
                  <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-[0.8125rem] text-subtle md:w-44 md:flex-col md:items-end md:gap-y-1.5">
                    <p className="md:text-right">{post.tags.join(" · ")}</p>
                    <p className="font-mono text-xs">约 {post.minutes} 分钟</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {shown.length === 0 && <p className="mt-14 text-muted">没有符合条件的文章。</p>}
    </div>
  );
}
