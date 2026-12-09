// 学习路线内容层：读取 content/learn/<track>.yaml，解析对文章与书架条目的引用。只在构建期调用。
import fs from "node:fs";
import path from "node:path";
import YAML from "yaml";
import { getAllPosts, postExists } from "@/features/blog/posts";
import { getShelfItem, type ShelfItem } from "@/features/shelf/shelf";

export const TRACK_IDS = ["backend", "frontend", "ai"] as const;
export type TrackId = (typeof TRACK_IDS)[number];

export const STATUS = { done: "已学", learning: "学习中", planned: "计划" } as const;
export type Status = keyof typeof STATUS;

export type Topic = {
  name: string;
  status: Status;
  posts: { slug: string; title: string }[]; // 仅包含已发布的文章（草稿不生成页面，不链接）
  resources: ShelfItem[];
};
export type Stage = { title: string; goal: string; topics: Topic[]; practice?: string };
export type Track = {
  id: TrackId;
  title: string;
  summary: string;
  basis: { label: string; url: string }[];
  stages: Stage[];
  counts: Record<Status, number>;
};

export function getTrack(id: TrackId): Track {
  const file = path.join(process.cwd(), "content/learn", `${id}.yaml`);
  const raw = YAML.parse(fs.readFileSync(file, "utf8")) ?? {};
  const published = new Map(getAllPosts().map((p) => [p.slug, p.title]));
  const counts: Record<Status, number> = { done: 0, learning: 0, planned: 0 };

  const stages: Stage[] = (raw.stages ?? []).map((s: Record<string, unknown>, si: number) => {
    const topics = ((s.topics as Record<string, unknown>[]) ?? []).map((t, ti) => {
      const where = `learn/${id}.yaml stages[${si}].topics[${ti}]`;
      if (typeof t.name !== "string") throw new Error(`${where}: name is required`);
      if (typeof t.status !== "string" || !(t.status in STATUS)) {
        throw new Error(`${where}: status must be ${Object.keys(STATUS).join(" | ")}`);
      }
      const slugs = (t.posts as string[] | undefined) ?? [];
      for (const slug of slugs) if (!postExists(slug)) throw new Error(`${where}: unknown post "${slug}"`);
      counts[t.status as Status]++;
      return {
        name: t.name,
        status: t.status as Status,
        posts: slugs.filter((slug) => published.has(slug)).map((slug) => ({ slug, title: published.get(slug)! })),
        resources: ((t.resources as string[] | undefined) ?? []).map(getShelfItem),
      };
    });
    return {
      title: String(s.title),
      goal: String(s.goal ?? ""),
      topics,
      practice: typeof s.practice === "string" ? s.practice : undefined,
    };
  });

  return {
    id,
    title: String(raw.title),
    summary: String(raw.summary ?? ""),
    basis: raw.basis ?? [],
    stages,
    counts,
  };
}
