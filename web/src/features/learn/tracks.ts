// 学习路线内容层：读取 content/learn/<track>.yaml 与 plan.yaml，解析对文章、书架条目与阶段的引用。
// 只在构建期（服务端组件）调用；任何引用错误都会抛异常，使构建失败，而不是生成失效链接。
import fs from "node:fs";
import path from "node:path";
import YAML from "yaml";
import { getAllPosts, postExists } from "@/features/blog/posts";
import { getShelfItem, type ShelfItem } from "@/features/shelf/shelf";

export const TRACK_IDS = ["backend", "frontend", "ai"] as const;
export type TrackId = (typeof TRACK_IDS)[number];

export const STATUS = { done: "已学", learning: "学习中", planned: "计划" } as const;
export type Status = keyof typeof STATUS;
export type Counts = Record<Status, number>;

export type Topic = {
  name: string;
  status: Status;
  posts: { slug: string; title: string }[]; // 仅包含已发布的文章（草稿不生成页面，不链接）
  resources: ShelfItem[];
};
export type Stage = {
  id: string; // 全局唯一，供 plan.yaml / interview.yaml 引用，也是页面锚点
  title: string;
  goal: string;
  topics: Topic[];
  practice?: string;
  counts: Counts;
};
export type Track = {
  id: TrackId;
  title: string;
  summary: string;
  basis: { label: string; url: string }[];
  stages: Stage[];
  counts: Counts;
};
export type StageRef = { trackId: TrackId; stage: Stage; href: string };

const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const LEARN_DIR = () => path.join(process.cwd(), "content/learn");

export const emptyCounts = (): Counts => ({ done: 0, learning: 0, planned: 0 });
export function addCounts(into: Counts, from: Counts): Counts {
  for (const k of Object.keys(into) as Status[]) into[k] += from[k];
  return into;
}

const trackCache = new Map<TrackId, Track>();

export function getTrack(id: TrackId): Track {
  const cached = trackCache.get(id);
  if (cached) return cached;

  const raw = YAML.parse(fs.readFileSync(path.join(LEARN_DIR(), `${id}.yaml`), "utf8")) ?? {};
  const published = new Map(getAllPosts().map((p) => [p.slug, p.title]));
  const seen = new Set<string>();

  const stages: Stage[] = (raw.stages ?? []).map((s: Record<string, unknown>, si: number) => {
    const at = `learn/${id}.yaml stages[${si}]`;
    if (typeof s.id !== "string" || !ID_RE.test(s.id)) throw new Error(`${at}: id must be lowercase-kebab-case`);
    if (seen.has(s.id)) throw new Error(`${at}: duplicate stage id "${s.id}"`);
    seen.add(s.id);
    const counts = emptyCounts();

    const topics = ((s.topics as Record<string, unknown>[]) ?? []).map((t, ti) => {
      const where = `${at}.topics[${ti}]`;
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
      id: s.id,
      title: String(s.title),
      goal: String(s.goal ?? ""),
      topics,
      practice: typeof s.practice === "string" ? s.practice : undefined,
      counts,
    };
  });

  const track: Track = {
    id,
    title: String(raw.title),
    summary: String(raw.summary ?? ""),
    basis: raw.basis ?? [],
    stages,
    counts: stages.reduce((acc, s) => addCounts(acc, s.counts), emptyCounts()),
  };
  trackCache.set(id, track);
  return track;
}

// 所有路线的阶段索引：stage id → 所属路线、阶段与页面链接。阶段 id 必须全局唯一。
export function getStageIndex(): Map<string, StageRef> {
  const index = new Map<string, StageRef>();
  for (const trackId of TRACK_IDS) {
    for (const stage of getTrack(trackId).stages) {
      if (index.has(stage.id)) throw new Error(`stage id "${stage.id}" is used in more than one track`);
      index.set(stage.id, { trackId, stage, href: `/learn/${trackId}#${stage.id}` });
    }
  }
  return index;
}

export type Phase = {
  title: string;
  weeks: string;
  why: string;
  milestone: string;
  stages: StageRef[];
  counts: Counts;
};
export type Plan = { goal: string; assumption: string; phases: Phase[]; counts: Counts };

// 全栈学习计划：每个阶段必须且只能被一个 phase 引用，保证计划完整、无重复。
export function getPlan(): Plan {
  const raw = YAML.parse(fs.readFileSync(path.join(LEARN_DIR(), "plan.yaml"), "utf8")) ?? {};
  const index = getStageIndex();
  const used = new Set<string>();

  const phases: Phase[] = (raw.phases ?? []).map((p: Record<string, unknown>, pi: number) => {
    const at = `learn/plan.yaml phases[${pi}]`;
    const refs = ((p.stages as string[]) ?? []).map((sid) => {
      const ref = index.get(sid);
      if (!ref) throw new Error(`${at}: unknown stage "${sid}"`);
      if (used.has(sid)) throw new Error(`${at}: stage "${sid}" appears in more than one phase`);
      used.add(sid);
      return ref;
    });
    return {
      title: String(p.title),
      weeks: String(p.weeks ?? ""),
      why: String(p.why ?? ""),
      milestone: String(p.milestone ?? ""),
      stages: refs,
      counts: refs.reduce((acc, r) => addCounts(acc, r.stage.counts), emptyCounts()),
    };
  });

  const missing = [...index.keys()].filter((sid) => !used.has(sid));
  if (missing.length > 0) throw new Error(`learn/plan.yaml: stages not assigned to any phase: ${missing.join(", ")}`);

  return {
    goal: String(raw.goal ?? ""),
    assumption: String(raw.assumption ?? ""),
    phases,
    counts: phases.reduce((acc, p) => addCounts(acc, p.counts), emptyCounts()),
  };
}
