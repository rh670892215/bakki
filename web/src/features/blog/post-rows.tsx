import Link from "next/link";
import type { PostMeta } from "./posts";

// 文章行：日期、标题与一行摘要、标签。首页与文章页的相关列表共用。每一行滚动到时各自浮现。
export function PostRows({ posts, className = "" }: { posts: PostMeta[]; className?: string }) {
  return (
    <ul className={`border-t border-line ${className}`}>
      {posts.map((post) => (
        <li key={post.slug} data-reveal>
          <Link
            href={`/blog/${post.slug}`}
            className="row group -mx-4 grid grid-cols-1 items-baseline gap-x-8 gap-y-1 border-b border-line px-4 py-5 md:grid-cols-[6.5rem_minmax(0,1fr)_auto]"
          >
            <time dateTime={post.date} className="meta">
              {post.date}
            </time>
            <span className="min-w-0">
              <span className="block text-lg font-medium leading-snug transition-colors duration-250 group-hover:text-accent-text">{post.title}</span>
              {post.summary && <span className="mt-1.5 block truncate text-[0.9375rem] text-muted">{post.summary}</span>}
            </span>
            <span className="meta hidden max-w-56 truncate text-right md:block">{post.tags.slice(0, 2).join(" · ")}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
