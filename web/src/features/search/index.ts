// 站内搜索索引：构建期把各模块的标题汇总成一份 JSON（/search-index.json），搜索面板首次打开时加载。
// 只在构建期调用。
import { navItems } from "@/components/nav";
import { getAllPosts } from "@/features/blog/posts";
import { getInterview, interviewPublished } from "@/features/interview/interview";
import { getTrack, TRACK_IDS } from "@/features/learn/tracks";
import { projects } from "@/features/projects/projects";
import { getShelf } from "@/features/shelf/shelf";
import type { SearchEntry } from "./types";

export function buildSearchIndex(): SearchEntry[] {
  const out: SearchEntry[] = [{ title: "首页", href: "/", kind: "页面" }];

  for (const item of navItems()) out.push({ title: item.label, href: item.href, kind: "页面", sub: item.desc });

  for (const post of getAllPosts()) {
    out.push({ title: post.title, href: `/blog/${post.slug}`, kind: "文章", sub: post.tags.join(" ") });
  }

  for (const id of TRACK_IDS) {
    const track = getTrack(id);
    out.push({ title: `${track.title}路线`, href: `/learn/${id}`, kind: "页面" });
    for (const stage of track.stages) {
      const href = `/learn/${id}#${stage.id}`;
      out.push({ title: stage.title, href, kind: "学习阶段", sub: track.title });
      for (const topic of stage.topics) {
        out.push({ title: topic.name, href, kind: "学习主题", sub: `${track.title} · ${stage.title}` });
      }
    }
  }

  for (const project of projects) {
    out.push({ title: project.name, href: `/projects#${project.slug}`, kind: "项目", sub: project.kind });
  }

  for (const item of getShelf()) {
    out.push({ title: item.title, href: `/shelf#${item.id}`, kind: "书架", sub: item.author });
  }

  if (interviewPublished()) {
    for (const section of getInterview().sections) {
      out.push({ title: section.title, href: `/interview#${section.id}`, kind: "面试", sub: `${section.questions.length} 道题` });
    }
  }

  return out;
}
