import { navIndex } from "@/components/nav";
import { PageHead } from "@/components/section-label";
import { pageMeta } from "@/config/meta";
import { getAllPosts, postExists } from "@/features/blog/posts";
import { getShelf } from "@/features/shelf/shelf";
import { ShelfExplorer } from "@/features/shelf/shelf-explorer";

export const metadata = pageMeta({ title: "书架", description: "读过、在读和想读的书、课程与学习资料。", path: "/shelf" });

export default function ShelfPage() {
  const items = getShelf();
  for (const it of items) {
    if (it.post && !postExists(it.post)) throw new Error(`shelf.yaml (${it.id}): unknown post "${it.post}"`);
  }
  const publishedPosts = getAllPosts().map((p) => p.slug);

  return (
    <div className="shell">
      <div className="wrap">
        <PageHead index={navIndex("/shelf")} en="Shelf" title="书架" lead="读过、在读和想读的书与学习资料。读过的大多附有读书笔记。" />
        <section className="pb-10 pt-12">
          <ShelfExplorer items={items} publishedPosts={publishedPosts} />
        </section>
      </div>
    </div>
  );
}
