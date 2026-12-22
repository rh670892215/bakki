// 进度的几种画法，学习路线与面试准备共用。不依赖 Node API。
//
// 编码约定（全站一致）：完成 = 强调色，进行中 = 暖色，未开始 = 浅灰轨道。顺序固定为 完成 → 进行中 → 未开始。
// 两个颜色在亮暗两套底色上都用配色校验脚本验证过（明度、色差、色觉障碍下的区分度、对比度）。
// 颜色从不单独承担含义：分段条旁边总有带数字的图例，逐项列表里的状态标记形状各不相同。
// 相邻色块之间靠 2px 的底色间隙分隔，不描边。
export type Tone = "done" | "active" | "todo";
export type Part = { label: string; value: number; tone: Tone };

const FILL: Record<Tone, string> = { done: "bg-accent", active: "bg-warm", todo: "bg-line-strong" };

const total = (parts: Part[]) => parts.reduce((sum, p) => sum + p.value, 0);

// 细分段条：一个整体按状态拆成几段，宽度与数量成正比。具体数字由旁边的图例给出，条上不印字。
export function SegmentedBar({ parts, className = "" }: { parts: Part[]; className?: string }) {
  const sum = total(parts) || 1;
  return (
    <div role="img" aria-label={parts.map((p) => `${p.label} ${p.value}`).join("，")} className={`flex h-1.5 gap-0.5 ${className}`}>
      {parts
        .filter((p) => p.value > 0)
        .map((p) => (
          <span
            key={p.label}
            title={`${p.label} ${p.value}（${Math.round((p.value / sum) * 100)}%）`}
            className={`h-full min-w-1.5 rounded-full ${FILL[p.tone]}`}
            style={{ flex: `${p.value} 0 0` }}
          />
        ))}
    </div>
  );
}

// 图例：色点 + 名称 + 数字
export function Legend({ parts, className = "" }: { parts: Part[]; className?: string }) {
  return (
    <ul className={`flex flex-wrap gap-x-5 gap-y-1.5 text-sm ${className}`}>
      {parts.map((p) => (
        <li key={p.label} className="flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${FILL[p.tone]}`} aria-hidden />
          <span className="text-muted">{p.label}</span>
          <span className="font-medium tabular-nums">{p.value}</span>
        </li>
      ))}
    </ul>
  );
}

// 单位刻度：每个主题一根刻度，按阶段分组（组间留宽一些的间隙）。悬停可看到主题名与状态；
// 同样的信息在路线页的逐项列表里都有，刻度只是一眼看全局的方式。
export type TickGroup = { label: string; items: { name: string; state: string; tone: Tone }[] };

export function UnitTicks({ groups, label, className = "" }: { groups: TickGroup[]; label: string; className?: string }) {
  return (
    <div role="img" aria-label={label} className={`flex flex-wrap gap-x-1.5 gap-y-1.5 ${className}`}>
      {groups.map((group) => (
        <span key={group.label} className="flex gap-0.5">
          {group.items.map((item) => (
            <span
              key={item.name}
              title={`${group.label} · ${item.name}（${item.state}）`}
              className={`h-3.5 w-1 origin-bottom rounded-full transition-transform duration-200 ease-swift hover:scale-y-150 ${FILL[item.tone]}`}
            />
          ))}
        </span>
      ))}
    </div>
  );
}

// 逐项列表里的状态标记：实心 = 完成，暖色实心带外环 = 进行中，空心 = 未开始
export function StatusMark({ tone, label }: { tone: Tone; label: string }) {
  const shape =
    tone === "done"
      ? "bg-accent"
      : tone === "active"
        ? "bg-warm outline outline-1 outline-offset-2 outline-warm"
        : "border border-line-strong";
  return (
    <span className="mt-[0.55em] inline-flex shrink-0" title={label}>
      <span className={`h-2 w-2 rounded-full ${shape}`} aria-hidden />
      <span className="sr-only">{label}</span>
    </span>
  );
}
