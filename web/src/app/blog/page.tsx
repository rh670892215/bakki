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
      <div className="wrap">
        <PageHead index={navIndex("/blog")} en="Writing" title="博客" lead="Go 语言原理、分布式系统、数据库与中间件，以及工程实践中的思考。" />
        <section className="pb-10 pt-12">
          <BlogExplorer posts={posts} />
        </section>
      </div>
    </div>
  );
}
