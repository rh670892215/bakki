// 一组互斥的筛选开关（"全部" + 各个取值）。由客户端的筛选组件使用。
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
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {all.map((option) => (
        <button key={option.key ?? "__all"} type="button" aria-pressed={value === option.key} onClick={() => onChange(option.key)} className="chip">
          {option.text}
          {option.count !== undefined && <span className="ml-1.5 opacity-70">{option.count}</span>}
        </button>
      ))}
    </div>
  );
}
