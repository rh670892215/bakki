import { navIndex } from "@/components/nav";
import { PageHead } from "@/components/section-label";
import { pageMeta } from "@/config/meta";
import { BlogExplorer } from "@/features/blog/blog-explorer";
import { getAllPosts } from "@/features/blog/posts";

export const metadata = pageMeta({ title: "博客", description: "Go 语言原理、分布式系统、数据库与中间件，以及工程实践中的思考。", path: "/blog" });

export default function BlogIndex() {
  const posts = getAllPosts();
  return (
    <div className="shell">
      <PageHead
        index={navIndex("/blog")}
        en="Writing"
        title="博客"
        lead="Go 语言原理、分布式系统、数据库与中间件，以及工程实践中的思考。"
      />
      <div className="mt-14 md:mt-20">
        <BlogExplorer posts={posts} />
      </div>
    </div>
  );
}
