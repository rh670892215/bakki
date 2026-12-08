"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { PostMeta } from "./posts";

// 博客列表：按标签筛选（纯客户端，文章元信息在构建期已全部生成）
export function BlogExplorer({ posts }: { posts: PostMeta[] }) {
  const tags = useMemo(() => {
    const count = new Map<string, number>();
    for (const post of posts) for (const tag of post.tags) count.set(tag, (count.get(tag) ?? 0) + 1);
    return [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [posts]);
  const [active, setActive] = useState<string | null>(null);
  const shown = active ? posts.filter((p) => p.tags.includes(active)) : posts;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <p className="font-mono text-sm uppercase tracking-wider text-subtle">
          {shown.length} 篇文章{active && ` · ${active}`}
        </p>
        <div className="flex flex-wrap overflow-hidden rounded-lg border border-line-strong text-sm">
          {[["全部", null] as const, ...tags.map(([t]) => [t, t] as const)].map(([label, value]) => (
            <button
              key={label}
              type="button"
              onClick={() => setActive(value)}
              aria-pressed={active === value}
              className={`border-r border-line-strong px-3.5 py-1.5 transition-colors last:border-r-0 ${
                active === value ? "bg-ink text-paper" : "bg-card-2 text-ink-2 hover:bg-card"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <ul className="mt-6 border-t border-line-strong">
        {shown.map((post) => (
          <li key={post.slug} className="border-b border-line">
            <Link
              href={`/blog/${post.slug}`}
              className="group grid gap-x-8 gap-y-1.5 py-6 md:grid-cols-[7.5rem_1fr_auto] md:items-baseline"
            >
              <time dateTime={post.date} className="font-mono text-sm text-subtle">
                {post.date}
              </time>
              <div>
                <h2 className="text-lg font-semibold tracking-tight group-hover:underline group-hover:decoration-clay group-hover:underline-offset-4">
                  {post.title}
                </h2>
                {post.summary && <p className="mt-1.5 max-w-3xl leading-7 text-muted">{post.summary}</p>}
              </div>
              <div className="flex flex-wrap gap-1.5 md:justify-end">
                {post.tags.map((tag) => (
                  <span key={tag} className="rounded-full bg-card px-2.5 py-0.5 text-xs text-ink-2">
                    {tag}
                  </span>
                ))}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
