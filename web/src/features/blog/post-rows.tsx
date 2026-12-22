import Link from "next/link";
import type { PostMeta } from "./posts";

// 文章标题行：标题、点线、日期。首页与文章页的相关列表共用。
export function PostRows({ posts, className = "" }: { posts: PostMeta[]; className?: string }) {
  return (
    <ul className={className}>
      {posts.map((post) => (
        <li key={post.slug}>
          <Link
            href={`/blog/${post.slug}`}
            className="group -mx-3 flex items-baseline gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-surface-2"
          >
            <span className="min-w-0 truncate text-[0.9375rem] transition-colors group-hover:text-accent-text">{post.title}</span>
            <span className="leader" aria-hidden />
            <time dateTime={post.date} className="meta shrink-0">
              {post.date}
            </time>
          </Link>
        </li>
      ))}
    </ul>
  );
}
