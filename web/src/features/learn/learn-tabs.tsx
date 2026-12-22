import Link from "next/link";

// "学习"页内切换：计划（三条路线串成的总览）/ 前端 / 后端 / AI
const TABS = [
  { href: "/learn", label: "计划" },
  { href: "/learn/frontend", label: "前端" },
  { href: "/learn/backend", label: "后端" },
  { href: "/learn/ai", label: "AI 与 Agent" },
];

export function LearnTabs({ current }: { current: string }) {
  return (
    <nav aria-label="学习路线" className="flex flex-wrap gap-x-7 gap-y-1 border-t border-ink pt-3 text-[0.95rem]">
      {TABS.map((tab) => {
        const active = tab.href === current;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={`group relative py-1.5 transition-colors duration-200 ${active ? "text-ink" : "text-muted hover:text-ink"}`}
          >
            {tab.label}
            <span
              className={`absolute inset-x-0 bottom-0 h-px origin-left bg-seal transition-transform duration-300 ease-swift ${
                active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
              }`}
            />
          </Link>
        );
      })}
    </nav>
  );
}
