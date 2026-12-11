// 面试准备内容层：读取 content/interview.yaml，解析对文章、书架条目与学习阶段的引用。只在构建期调用。
import fs from "node:fs";
import path from "node:path";
import YAML from "yaml";
import { getAllPosts, postExists } from "@/features/blog/posts";
import { getStageIndex, type StageRef } from "@/features/learn/tracks";
import { getShelfItem, type ShelfItem } from "@/features/shelf/shelf";

export const Q_STATUS = { ready: "已掌握", reviewing: "复习中", todo: "待准备" } as const;
export type QStatus = keyof typeof Q_STATUS;
export type QCounts = Record<QStatus, number>;

export type Question = { q: string; status: QStatus; posts: { slug: string; title: string }[] };
export type Section = {
  id: string;
  title: string;
  relates: StageRef[];
  resources: ShelfItem[];
  questions: Question[];
  counts: QCounts;
};
export type Interview = { sections: Section[]; counts: QCounts };

const FILE = () => path.join(process.cwd(), "content/interview.yaml");
const emptyCounts = (): QCounts => ({ ready: 0, reviewing: 0, todo: 0 });

function readRaw(): Record<string, unknown> {
  return YAML.parse(fs.readFileSync(FILE(), "utf8")) ?? {};
}

// 是否公开面试准备页（content/interview.yaml 的 published 字段）。导航与页面都据此决定是否展示。
export function interviewPublished(): boolean {
  return readRaw().published !== false;
}

export function getInterview(): Interview {
  const raw = readRaw();
  const stages = getStageIndex();
  const published = new Map(getAllPosts().map((p) => [p.slug, p.title]));
  const total = emptyCounts();
  const seen = new Set<string>();

  const sections: Section[] = ((raw.sections as Record<string, unknown>[]) ?? []).map((s, si) => {
    const at = `interview.yaml sections[${si}]`;
    if (typeof s.id !== "string" || !/^[a-z0-9-]+$/.test(s.id)) throw new Error(`${at}: invalid id`);
    if (seen.has(s.id)) throw new Error(`${at}: duplicate id "${s.id}"`);
    seen.add(s.id);
    const counts = emptyCounts();

    const questions = ((s.questions as Record<string, unknown>[]) ?? []).map((q, qi) => {
      const where = `${at}.questions[${qi}]`;
      if (typeof q.q !== "string") throw new Error(`${where}: q is required`);
      if (typeof q.status !== "string" || !(q.status in Q_STATUS)) {
        throw new Error(`${where}: status must be ${Object.keys(Q_STATUS).join(" | ")}`);
      }
      const slugs = (q.posts as string[] | undefined) ?? [];
      for (const slug of slugs) if (!postExists(slug)) throw new Error(`${where}: unknown post "${slug}"`);
      counts[q.status as QStatus]++;
      total[q.status as QStatus]++;
      return {
        q: q.q,
        status: q.status as QStatus,
        posts: slugs.filter((slug) => published.has(slug)).map((slug) => ({ slug, title: published.get(slug)! })),
      };
    });

    const relates = ((s.relates as string[]) ?? []).map((sid) => {
      const ref = stages.get(sid);
      if (!ref) throw new Error(`${at}: unknown learning stage "${sid}"`);
      return ref;
    });

    return {
      id: s.id,
      title: String(s.title),
      relates,
      resources: ((s.resources as string[]) ?? []).map(getShelfItem),
      questions,
      counts,
    };
  });

  return { sections, counts: total };
}
