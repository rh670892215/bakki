// 线性小图标：与文字同色、随字号缩放。
type Props = { className?: string };
const base = "inline-block h-[0.9em] w-[0.9em] shrink-0";

export function ArrowRight({ className = "" }: Props) {
  return (
    <svg viewBox="0 0 16 16" className={`${base} ${className}`} fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
      <path d="M2 8h11.5M9 3.5 13.5 8 9 12.5" />
    </svg>
  );
}

export function ArrowUpRight({ className = "" }: Props) {
  return (
    <svg viewBox="0 0 16 16" className={`${base} ${className}`} fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
      <path d="M4 12 12 4M5.5 4H12v6.5" />
    </svg>
  );
}

export function SearchIcon({ className = "" }: Props) {
  return (
    <svg viewBox="0 0 16 16" className={`${base} ${className}`} fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
      <circle cx="7" cy="7" r="4.5" />
      <path d="m10.5 10.5 3.5 3.5" />
    </svg>
  );
}
