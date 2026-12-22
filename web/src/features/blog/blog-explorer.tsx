"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { FilterGroup } from "@/components/filter-group";
import type { PostMeta } from "./posts";

// 博客列表：按年份分组（年份以大号镂空数字垫在后面），可按标签筛选、按关键词过滤。
// 纯客户端：文章元信息在构建期已全部生成。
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
      <div className="band border-t border-line py-6">
        <FilterGroup label="按标签筛选" options={tags} value={tag} onChange={setTag} />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="过滤标题与摘要…"
          aria-label="过滤文章"
          className="mt-4 h-9 w-full rounded-lg border border-line bg-surface px-3 text-sm outline-none transition-colors placeholder:text-subtle focus:border-accent sm:w-64"
        />
      </div>

      <div className="band border-t border-line pb-12">
        {[...years.entries()].map(([year, list]) => (
          <section key={year} className="relative pt-[5.75rem] sm:pt-[7.5rem]">
            <span aria-hidden className="outline-year pointer-events-none absolute -left-1 top-5 text-[5rem] sm:top-6 sm:text-[6.5rem]">
              {year}
            </span>
            <h2 className="sr-only">
              {year} 年，{list.length} 篇
            </h2>
            <ul className="relative">
              {list.map((post) => (
                <li key={post.slug}>
                  <Link
                    href={`/blog/${post.slug}`}
                    className="group -mx-3 flex flex-wrap items-baseline gap-x-3 gap-y-0.5 rounded-lg px-3 py-2.5 transition-colors hover:bg-surface-2"
                  >
                    <span className="text-[1.0625rem] transition-colors group-hover:text-accent-text">{post.title}</span>
                    <span className="text-xs tabular-nums text-subtle">
                      <time dateTime={post.date}>{post.date.slice(5)}</time> · {post.minutes} 分钟
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {shown.length === 0 && <p className="pt-10 text-muted">没有符合条件的文章。</p>}
      </div>
    </div>
  );
}
