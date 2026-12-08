import type { TocItem } from "./markdown";

export function Toc({ items }: { items: TocItem[] }) {
  if (items.length === 0) return null;
  return (
    <nav aria-label="目录" className="text-sm">
      <p className="mb-4 font-semibold">目录</p>
      <ul className="space-y-2 border-l border-line-strong">
        {items.map((item) => (
          <li key={item.id} className={item.depth === 3 ? "pl-7" : "pl-4"}>
            <a
              href={`#${item.id}`}
              className={`block leading-snug transition-colors hover:text-ink ${
                item.depth === 2 ? "text-ink-2" : "text-subtle"
              }`}
            >
              {item.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
