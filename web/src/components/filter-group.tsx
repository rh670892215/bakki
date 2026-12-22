// 一组互斥的文字筛选项（"全部" + 各个取值），当前项下方有朱色细线。由客户端的筛选组件使用。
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
    <div role="group" aria-label={label} className="flex flex-wrap items-baseline gap-x-5 gap-y-1 text-sm">
      {all.map((option) => {
        const active = value === option.key;
        return (
          <button
            key={option.key ?? "__all"}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.key)}
            className={`group relative py-1.5 transition-colors duration-200 ${active ? "text-ink" : "text-muted hover:text-ink"}`}
          >
            {option.text}
            {option.count !== undefined && <span className="ml-1.5 font-mono text-[0.6875rem] text-subtle">{option.count}</span>}
            <span
              className={`absolute inset-x-0 bottom-0 h-px origin-left bg-seal transition-transform duration-300 ease-swift ${
                active ? "scale-x-100" : "scale-x-0"
              }`}
            />
          </button>
        );
      })}
    </div>
  );
}
