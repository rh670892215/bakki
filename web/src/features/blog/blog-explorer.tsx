"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { FilterGroup } from "@/components/filter-group";
import type { PostMeta } from "./posts";

// 博客列表：一张归档表（日期、标题与摘要、标签、阅读时长），可按标签筛选、按关键词过滤。
// 形式借鉴自 v4.brittanychiang.com 的 archive 页。纯客户端：文章元信息在构建期已全部生成。
export function BlogExplorer({ posts }: { posts: PostMeta[] }) {
  const tags = useMemo(() => {
    const count = new Map<string, number>();
    for (const post of posts) for (const tag of post.tags) count.set(tag, (count.get(tag) ?? 0) + 1);
    return [...count.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([tag, n]) => ({ key: tag, text: tag, count: n }));
  }, [posts]);
  const [tag, setTag] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const shown = posts.filter(
    (p) => (!tag || p.tags.includes(tag)) && (!q || `${p.title} ${p.summary} ${p.tags.join(" ")}`.toLowerCase().includes(q)),
  );

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5">
        <FilterGroup label="按标签筛选" options={tags} value={tag} onChange={setTag} />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="过滤标题与摘要…"
          aria-label="过滤文章"
          className="h-10 w-full border-b border-line-strong bg-transparent font-mono text-[0.8125rem] outline-none transition-colors placeholder:text-subtle focus:border-accent-text sm:w-64"
        />
      </div>

      <div className="mt-12">
        <div className="hidden grid-cols-[6.5rem_minmax(0,1fr)_13rem_4.5rem] gap-x-8 border-b border-line-strong px-4 pb-3 font-mono text-xs text-subtle md:grid">
          <span>日期</span>
          <span>标题</span>
          <span>标签</span>
          <span className="text-right">阅读</span>
        </div>
        <ul id="post-list">
          {shown.map((post) => (
            <li key={post.slug}>
              <Link
                href={`/blog/${post.slug}`}
                className="row group -mx-4 grid grid-cols-1 items-baseline gap-x-8 gap-y-1 border-b border-line px-4 py-5 md:mx-0 md:grid-cols-[6.5rem_minmax(0,1fr)_13rem_4.5rem]"
              >
                <time dateTime={post.date} className="font-mono text-[0.8125rem] tabular-nums text-accent-text">
                  {post.date}
                </time>
                <span className="min-w-0">
                  <span className="block text-lg font-medium leading-snug transition-colors duration-250 group-hover:text-accent-text">{post.title}</span>
                  {post.summary && <span className="mt-1.5 block truncate text-[0.9375rem] text-muted">{post.summary}</span>}
                </span>
                <span className="meta hidden truncate md:block">{post.tags.slice(0, 3).join(" · ")}</span>
                <span className="meta md:text-right">{post.minutes} 分钟</span>
              </Link>
            </li>
          ))}
        </ul>
        {shown.length === 0 && <p className="py-10 text-muted">没有符合条件的文章。</p>}
      </div>
    </div>
  );
}
