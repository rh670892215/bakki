// 学习路线数据 → 进度组件的输入。只在服务端组件中使用（依赖 tracks.ts 的构建期数据）。
import type { Part, TickGroup, Tone } from "@/components/progress";
import { STATUS, type Counts, type Stage, type StageRef, type Status, type TrackId } from "./tracks";

export const TRACK_LABEL: Record<TrackId, string> = { backend: "后端", frontend: "前端", ai: "AI" };

const TONE: Record<Status, Tone> = { done: "done", learning: "active", planned: "todo" };
const ORDER = Object.keys(STATUS) as Status[];

export const statusTone = (status: Status): Tone => TONE[status];

export const countTotal = (counts: Counts): number => ORDER.reduce((sum, s) => sum + counts[s], 0);

// 已学 / 学习中 / 计划 三段
export function countParts(counts: Counts): Part[] {
  return ORDER.map((s) => ({ label: STATUS[s], value: counts[s], tone: TONE[s] }));
}

const stageTicks = (label: string, stage: Stage): TickGroup => ({
  label,
  items: stage.topics.map((t) => ({ name: t.name, state: STATUS[t.status], tone: TONE[t.status] })),
});

// 一组阶段（学习计划里的一个大阶段）→ 每个主题一根刻度，按阶段分组
export function refTicks(refs: StageRef[]): TickGroup[] {
  return refs.map((ref) => stageTicks(`${TRACK_LABEL[ref.trackId]} · ${ref.stage.title}`, ref.stage));
}
