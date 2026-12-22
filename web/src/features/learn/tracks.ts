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

export type Link = { label: string; url: string };
export type Topic = {
  name: string;
  status: Status;
  optional: boolean; // 选修：不计入阶段估时
  posts: { slug: string; title: string }[]; // 仅包含已发布的文章（草稿不生成页面，不链接）
  resources: ShelfItem[]; // 书架条目：成体系的书、课程与文档
  links: Link[]; // 单篇文章、规范、官方文档页等不进书架的参考资料
};
export type Stage = {
  id: string; // 全局唯一，供 plan.yaml / interview.yaml 引用，也是页面锚点
  title: string;
  goal: string;
  weeks?: string; // 估时（按每周 8–10 小时、只算必修主题）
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

// 外部链接：必须有名称，地址必须是 http(s)。加入前要实际访问确认（AGENTS.md R15）。
function parseLinks(raw: unknown, where: string): Link[] {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) throw new Error(`${where}: links must be a list`);
  return raw.map((item, i) => {
    const { label, url } = (item ?? {}) as Record<string, unknown>;
    if (typeof label !== "string" || !label.trim()) throw new Error(`${where}.links[${i}]: label is required`);
    if (typeof url !== "string" || !/^https?:\/\/\S+$/.test(url)) throw new Error(`${where}.links[${i}]: url must be http(s)`);
    return { label: label.trim(), url };
  });
}
const LEARN_DIR = () => path.join(process.cwd(), "content/learn");

export const emptyCounts = (): Counts => ({ done: 0, learning: 0, planned: 0 });
export function addCounts(into: Counts, from: Counts): Counts {
  for (const k of Object.keys(into) as Status[]) into[k] += from[k];
  return into;
}

// 构建期缓存解析结果。开发环境不缓存：改了 YAML 刷新页面就能看到。
const CACHE = process.env.NODE_ENV !== "development";
const trackCache = new Map<TrackId, Track>();

export function getTrack(id: TrackId): Track {
  const cached = CACHE ? trackCache.get(id) : undefined;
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
        optional: t.optional === true,
        posts: slugs.filter((slug) => published.has(slug)).map((slug) => ({ slug, title: published.get(slug)! })),
        resources: ((t.resources as string[] | undefined) ?? []).map(getShelfItem),
        links: parseLinks(t.links, where),
      };
    });

    return {
      id: s.id,
      title: String(s.title),
      goal: String(s.goal ?? ""),
      weeks: typeof s.weeks === "string" ? s.weeks : undefined,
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

// 当前"学习中"的主题，按路线顺序。首页用它展示"正在学"。
export function getLearningNow(): { name: string; ref: StageRef }[] {
  const out: { name: string; ref: StageRef }[] = [];
  for (const ref of getStageIndex().values()) {
    for (const topic of ref.stage.topics) if (topic.status === "learning") out.push({ name: topic.name, ref });
  }
  return out;
}

export type Phase = {
  title: string;
  short: string; // 标签上用的短名：plan.yaml 里的 short，没写就取标题里"："之前的部分
  weeks: string;
  why: string;
  milestone: string;
  stages: StageRef[];
  counts: Counts;
};
export type Checkpoint = { when: string; what: string };
export type Plan = {
  goal: string;
  assumption: string;
  basis: string[]; // 这样排的依据
  habits: string[]; // 贯穿全程的做法
  checkpoints: Checkpoint[]; // 关键节点
  phases: Phase[];
  counts: Counts;
};

const strings = (raw: unknown, where: string): string[] => {
  if (raw === undefined) return [];
  if (!Array.isArray(raw) || raw.some((x) => typeof x !== "string")) throw new Error(`${where}: must be a list of strings`);
  return raw as string[];
};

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
      short: String(p.short ?? String(p.title).split("：")[0]),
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
    basis: strings(raw.basis, "learn/plan.yaml basis"),
    habits: strings(raw.habits, "learn/plan.yaml habits"),
    checkpoints: ((raw.checkpoints as Record<string, unknown>[] | undefined) ?? []).map((c, i) => {
      if (typeof c.when !== "string" || typeof c.what !== "string") throw new Error(`learn/plan.yaml checkpoints[${i}]: when and what are required`);
      return { when: c.when, what: c.what };
    }),
    phases,
    counts: phases.reduce((acc, p) => addCounts(acc, p.counts), emptyCounts()),
  };
}
