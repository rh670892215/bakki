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
    <nav aria-label="学习路线" className="mt-7 inline-flex max-w-full overflow-x-auto rounded-full border border-line bg-surface p-1 text-sm [scrollbar-width:none]">
      {TABS.map((tab) => {
        const active = tab.href === current;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={`shrink-0 rounded-full px-3.5 py-1.5 transition-colors duration-200 ${
              active ? "bg-surface-2 font-medium text-fg" : "text-muted hover:text-fg"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
