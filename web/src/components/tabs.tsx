"use client";

import { useRef, useState } from "react";

export type TabItem = { key: string; label: string; panel: React.ReactNode };

// 竖排标签面板，形式借鉴自 v4.brittanychiang.com 的"工作经历"：左边一列标签，
// 一根强调色的指示条滑到当前项旁边，右边是对应的内容。窄屏上标签改为横排、可左右滑动。
// 所有面板都渲染在页面里（未选中的加 hidden），所以内容在静态 HTML 中完整可见。
// 键盘：方向键在标签间移动并切换，Home / End 跳到首尾。
export function Tabs({ label, items, initial = 0 }: { label: string; items: TabItem[]; initial?: number }) {
  const [active, setActive] = useState(initial);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const select = (i: number) => {
    const next = (i + items.length) % items.length;
    setActive(next);
    const tab = tabs.current[next];
    tab?.focus();
    tab?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    const move: Record<string, () => void> = {
      ArrowDown: () => select(active + 1),
      ArrowRight: () => select(active + 1),
      ArrowUp: () => select(active - 1),
      ArrowLeft: () => select(active - 1),
      Home: () => select(0),
      End: () => select(items.length - 1),
    };
    const action = move[e.key];
    if (!action) return;
    e.preventDefault();
    action();
  };

  return (
    <div className="tabs">
      <div role="tablist" aria-label={label} className="tablist" onKeyDown={onKeyDown} style={{ "--at": active } as React.CSSProperties}>
        {items.map((item, i) => (
          <button
            key={item.key}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`tab-${item.key}`}
            aria-selected={i === active}
            aria-controls={`panel-${item.key}`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => setActive(i)}
            className="tab"
          >
            {item.label}
          </button>
        ))}
        <span className="tab-highlight" aria-hidden />
      </div>
      {items.map((item, i) => (
        <div
          key={item.key}
          role="tabpanel"
          id={`panel-${item.key}`}
          aria-labelledby={`tab-${item.key}`}
          hidden={i !== active}
          tabIndex={0}
          className="tabpanel"
          data-fresh=""
        >
          {item.panel}
        </div>
      ))}
    </div>
  );
}
