"use client";

import { useEffect, useState } from "react";

type Ready = { status: string; db: string; version: string };
type State = { kind: "loading" } | { kind: "ok"; data: Ready } | { kind: "error" };

// 浏览器 → Caddy → Go API → PostgreSQL 全链路探针
function useReadiness(): State {
  const [state, setState] = useState<State>({ kind: "loading" });
  useEffect(() => {
    const ctrl = new AbortController();
    fetch("/api/readyz", { signal: ctrl.signal, cache: "no-store" })
      .then(async (res) => {
        const data = (await res.json()) as Ready;
        setState(res.ok ? { kind: "ok", data } : { kind: "error" });
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setState({ kind: "error" });
      });
    return () => ctrl.abort();
  }, []);
  return state;
}

const DOT = { ok: "bg-emerald-400", error: "bg-red-400", loading: "bg-on-night-muted" } as const;

// 单行状态（页脚）
export function ApiStatus() {
  const state = useReadiness();
  const text =
    state.kind === "ok"
      ? `服务正常 · ${state.data.version.slice(0, 7)}`
      : state.kind === "error"
        ? "服务不可用"
        : "检查服务状态…";
  return (
    <p className="flex items-center gap-2 font-mono text-xs" title="Caddy → Go API → PostgreSQL">
      <span className={`inline-block h-1.5 w-1.5 rounded-full ${DOT[state.kind]}`} />
      {text}
    </p>
  );
}

// 分项状态（视觉面板 / 关于页）
export function ApiStatusChips() {
  const state = useReadiness();
  const ok = state.kind === "ok";
  const items: [string, string, keyof typeof DOT][] = [
    ["Caddy", state.kind === "loading" ? "…" : "在线", state.kind === "loading" ? "loading" : "ok"],
    ["Go API", ok ? "正常" : state.kind === "error" ? "异常" : "…", state.kind],
    ["PostgreSQL", ok ? (state.data.db === "up" ? "正常" : "异常") : state.kind === "error" ? "未知" : "…", state.kind],
    ["版本", ok ? state.data.version.slice(0, 7) : "—", state.kind],
  ];
  return (
    <ul className="flex flex-wrap gap-2 font-mono text-[0.72rem]">
      {items.map(([name, value, kind]) => (
        <li key={name} className="flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 backdrop-blur">
          <span className={`inline-block h-1.5 w-1.5 rounded-full ${DOT[kind]}`} />
          <span className="text-on-night-muted">{name}</span>
          <span className="text-on-night">{value}</span>
        </li>
      ))}
    </ul>
  );
}
