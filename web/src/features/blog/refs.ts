// 文章的反向引用：哪些学习主题、项目、书架条目指向这篇文章。
// 内容模型是"一份内容，多种视图"——文章页借此告诉读者它在整张知识地图里的位置。只在构建期调用。
import { getTrack, TRACK_IDS } from "@/features/learn/tracks";
import { projects, type Project } from "@/features/projects/projects";
import { getShelf, type ShelfItem } from "@/features/shelf/shelf";

export type PostRefs = {
  topics: { track: string; stage: string; topic: string; href: string }[];
  projects: Project[];
  books: ShelfItem[];
};

export function getPostRefs(slug: string): PostRefs {
  const topics: PostRefs["topics"] = [];
  for (const id of TRACK_IDS) {
    const track = getTrack(id);
    for (const stage of track.stages) {
      for (const topic of stage.topics) {
        if (topic.posts.some((p) => p.slug === slug)) {
          topics.push({ track: track.title, stage: stage.title, topic: topic.name, href: `/learn/${id}#${stage.id}` });
        }
      }
    }
  }
  return {
    topics,
    projects: projects.filter((p) => p.post === slug),
    books: getShelf().filter((item) => item.post === slug),
  };
}
