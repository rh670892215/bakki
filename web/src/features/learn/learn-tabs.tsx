import Link from "next/link";

// "技术学习"页内切换：总览（全栈计划）/ 后端 / 前端
const TABS = [
  { href: "/learn", label: "总览" },
  { href: "/learn/backend", label: "后端" },
  { href: "/learn/frontend", label: "前端" },
];

export function LearnTabs({ current }: { current: string }) {
  return (
    <nav className="inline-flex overflow-hidden rounded-lg border border-line-strong text-sm">
      {TABS.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={tab.href === current ? "page" : undefined}
          className={`border-r border-line-strong px-4 py-1.5 last:border-r-0 ${
            tab.href === current ? "bg-ink text-paper" : "bg-card-2 text-ink-2 hover:bg-card"
          }`}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
