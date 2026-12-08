import Link from "next/link";
import { Meta } from "@/components/section-label";
import type { PostMeta } from "./posts";

// 首页的编辑排版式文章网格：三栏，每项 = 元信息 + 粗标题 + 摘要
export function PostGrid({ posts }: { posts: PostMeta[] }) {
  return (
    <div className="grid gap-x-10 md:grid-cols-2 lg:grid-cols-3">
      {posts.map((post) => (
        <Link key={post.slug} href={`/blog/${post.slug}`} className="group border-b border-line py-7 first:pt-0 md:[&:nth-child(-n+2)]:pt-0 lg:[&:nth-child(-n+3)]:pt-0">
          <Meta tag={post.tags[0]}>
            <time dateTime={post.date}>{post.date}</time>
          </Meta>
          <h3 className="mt-3 text-xl font-semibold leading-snug tracking-tight group-hover:underline group-hover:decoration-clay group-hover:underline-offset-4">
            {post.title}
          </h3>
          {post.summary && <p className="mt-2.5 line-clamp-3 leading-7 text-muted">{post.summary}</p>}
        </Link>
      ))}
    </div>
  );
}
