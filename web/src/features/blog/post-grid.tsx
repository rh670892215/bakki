import Link from "next/link";
import type { PostMeta } from "./posts";

// 首页的近期文章：两栏发丝线网格，每项 = 日期与标签 + 标题 + 两行摘要
export function PostGrid({ posts }: { posts: PostMeta[] }) {
  return (
    <ul className="grid md:grid-cols-2 md:gap-x-16">
      {posts.map((post) => (
        <li key={post.slug} className="border-b border-line">
          <Link href={`/blog/${post.slug}`} className="group block py-7 md:py-8">
            <p className="eyebrow flex gap-4">
              <time dateTime={post.date}>{post.date}</time>
              {post.tags[0] && <span>{post.tags[0]}</span>}
            </p>
            <h3 className="mt-3 text-[1.3rem] font-medium leading-snug tracking-tight decoration-seal decoration-1 underline-offset-[0.25em] group-hover:underline">
              {post.title}
            </h3>
            {post.summary && <p className="mt-2 line-clamp-2 leading-7 text-muted">{post.summary}</p>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
