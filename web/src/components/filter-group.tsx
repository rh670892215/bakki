// 一组互斥的筛选胶囊（"全部" + 各个取值）。由客户端的筛选组件使用。
export function FilterGroup<K extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { key: K; text: string; count?: number }[];
  value: K | null;
  onChange: (value: K | null) => void;
}) {
  const all: { key: K | null; text: string; count?: number }[] = [{ key: null, text: "全部" }, ...options];
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5 text-sm">
      {all.map((option) => {
        const active = value === option.key;
        return (
          <button
            key={option.key ?? "__all"}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.key)}
            className={`rounded-full border px-3 py-1 transition-colors duration-200 ${
              active ? "border-fg bg-fg text-base" : "border-line text-muted hover:border-line-strong hover:text-fg"
            }`}
          >
            {option.text}
            {option.count !== undefined && <span className={`ml-1.5 text-xs tabular-nums ${active ? "opacity-70" : "text-subtle"}`}>{option.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
