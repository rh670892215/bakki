"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SearchIcon } from "@/components/icons";
import type { SearchEntry } from "@/features/search/types";

const MAX_RESULTS = 10;

function isTyping(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
}

// 多个关键词都要命中（标题或补充信息）；标题开头命中 > 标题命中 > 补充信息命中，同分保持索引顺序
function search(entries: SearchEntry[], query: string): SearchEntry[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return entries.filter((e) => e.kind === "页面").slice(0, MAX_RESULTS);
  const scored: [number, SearchEntry][] = [];
  for (const entry of entries) {
    const title = entry.title.toLowerCase();
    const hay = `${title} ${(entry.sub ?? "").toLowerCase()}`;
    if (!terms.every((t) => hay.includes(t))) continue;
    scored.push([terms.reduce((s, t) => s + (title.startsWith(t) ? 3 : title.includes(t) ? 2 : 1), 0), entry]);
  }
  return scored
    .sort((a, b) => b[0] - a[0])
    .slice(0, MAX_RESULTS)
    .map(([, entry]) => entry);
}

// 站内搜索面板：⌘K / Ctrl+K 或 "/" 打开，方向键选择，回车跳转。
// 索引（/search-index.json）在首次打开时才加载；面板用原生 dialog，焦点管理与 Esc 关闭由浏览器处理。
export function CommandPalette() {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const requested = useRef(false);
  const router = useRouter();
  const [entries, setEntries] = useState<SearchEntry[]>([]);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const open = useCallback(() => {
    const d = dialog.current;
    if (!d || d.open) return;
    d.showModal();
    input.current?.select();
    if (!requested.current) {
      requested.current = true;
      fetch("/search-index.json")
        .then((res) => res.json())
        .then((data: SearchEntry[]) => setEntries(data))
        .catch(() => {
          requested.current = false; // 下次打开时重试
        });
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const d = dialog.current;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (d?.open) d.close();
        else open();
      } else if (e.key === "/" && !d?.open && !isTyping(e.target)) {
        e.preventDefault();
        open();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const results = useMemo(() => search(entries, query), [entries, query]);

  const go = (entry: SearchEntry | undefined) => {
    if (!entry) return;
    dialog.current?.close();
    setQuery("");
    setActive(0);
    router.push(entry.href);
  };

  const move = (delta: number) => {
    if (results.length === 0) return;
    const next = (active + delta + results.length) % results.length;
    setActive(next);
    document.getElementById(`palette-item-${next}`)?.scrollIntoView({ block: "nearest" });
  };

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-label="搜索（快捷键 ⌘K 或 Ctrl+K）"
        className="inline-flex items-center gap-2 px-2 py-1.5 transition-colors hover:text-ink"
      >
        <SearchIcon />
        <span className="hidden lg:inline">搜索</span>
        <kbd className="hidden rounded-[3px] border border-line-strong px-1.5 font-mono text-[0.6875rem] leading-5 text-subtle lg:inline">⌘K</kbd>
      </button>

      <dialog
        ref={dialog}
        aria-label="站内搜索"
        className="palette mx-auto mt-[14vh] w-[min(40rem,calc(100vw-2rem))] max-w-none border border-ink bg-paper p-0 text-ink shadow-[0_24px_60px_-20px_rgb(0_0_0/0.35)]"
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close(); // 点击遮罩关闭
        }}
      >
        <div className="flex items-center gap-3 border-b border-line px-5">
          <SearchIcon className="text-subtle" />
          <input
            ref={input}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                move(1);
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                move(-1);
              } else if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                e.preventDefault();
                go(results[active]);
              }
            }}
            placeholder="搜索文章、学习主题、书与项目…"
            aria-label="搜索关键词"
            aria-controls="palette-list"
            autoComplete="off"
            spellCheck={false}
            className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-subtle"
          />
          <kbd className="font-mono text-[0.6875rem] text-subtle">ESC</kbd>
        </div>

        <ul id="palette-list" role="listbox" aria-label="搜索结果" className="max-h-[52vh] overflow-y-auto py-2">
          {results.map((entry, i) => (
            <li key={`${entry.href}-${entry.title}-${entry.kind}`} id={`palette-item-${i}`} role="option" aria-selected={i === active}>
              <button
                type="button"
                tabIndex={-1}
                onClick={() => go(entry)}
                onPointerMove={() => setActive(i)}
                className={`flex w-full items-baseline gap-4 px-5 py-2.5 text-left ${i === active ? "bg-wash" : ""}`}
              >
                <span className="min-w-0 flex-1 truncate">{entry.title}</span>
                {entry.sub && <span className="hidden max-w-[40%] shrink-0 truncate text-sm text-subtle sm:block">{entry.sub}</span>}
                <span className="eyebrow w-16 shrink-0 text-right normal-case tracking-normal">{entry.kind}</span>
              </button>
            </li>
          ))}
          {results.length === 0 && <li className="px-5 py-6 text-sm text-muted">{entries.length === 0 ? "正在加载索引…" : "没有找到相关内容。"}</li>}
        </ul>

        <p className="flex gap-5 border-t border-line px-5 py-2.5 font-mono text-[0.6875rem] text-subtle">
          <span>↑↓ 选择</span>
          <span>↵ 打开</span>
          <span>ESC 关闭</span>
        </p>
      </dialog>
    </>
  );
}
