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
    <nav aria-label="学习路线" className="mt-10 flex flex-wrap gap-2">
      {TABS.map((tab) => (
        <Link key={tab.href} href={tab.href} aria-current={tab.href === current ? "page" : undefined} className="chip">
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
