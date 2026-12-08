import Link from "next/link";
import type { PostMeta } from "./posts";

export function PostList({ posts }: { posts: PostMeta[] }) {
  if (posts.length === 0) {
    return <p className="text-sm text-zinc-500">还没有文章。</p>;
  }
  return (
    <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
      {posts.map((post) => (
        <li key={post.slug} className="py-5 first:pt-0">
          <Link href={`/blog/${post.slug}`} className="group block space-y-1.5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <h3 className="font-medium group-hover:underline group-hover:underline-offset-4">
                {post.title}
              </h3>
              <time dateTime={post.date} className="font-mono text-xs text-zinc-500">
                {post.date}
              </time>
            </div>
            {post.summary && (
              <p className="text-sm leading-6 text-zinc-600 dark:text-zinc-400">{post.summary}</p>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
