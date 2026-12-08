import type { TocItem } from "./markdown";

export function Toc({ items }: { items: TocItem[] }) {
  if (items.length === 0) return null;
  return (
    <nav aria-label="目录" className="text-sm">
      <p className="mb-3 font-medium">目录</p>
      <ul className="space-y-1.5 border-l border-zinc-200 dark:border-zinc-800">
        {items.map((item) => (
          <li key={item.id} className={item.depth === 3 ? "pl-6" : "pl-3"}>
            <a
              href={`#${item.id}`}
              className="block leading-6 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              {item.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
