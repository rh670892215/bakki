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

type Tone = "ok" | "error" | "loading";
const DOT: Record<Tone, string> = { ok: "bg-ok", error: "bg-seal", loading: "bg-line-strong" };

function Dot({ tone }: { tone: Tone }) {
  return <span className={`inline-block h-1.5 w-1.5 shrink-0 rounded-full ${DOT[tone]}`} />;
}

// 单行状态（页脚、关于页）
export function ApiStatus() {
  const state = useReadiness();
  const text =
    state.kind === "ok"
      ? `服务正常 · ${state.data.version.slice(0, 7)}`
      : state.kind === "error"
        ? "服务不可用"
        : "检查服务状态…";
  return (
    <span className="inline-flex items-center gap-2 font-mono text-xs" title="浏览器 → Caddy → Go API → PostgreSQL">
      <Dot tone={state.kind} />
      {text}
    </span>
  );
}

// 分项状态（首页）：每一层单独一项，文字始终写明状态，不只靠颜色
export function ApiStatusList() {
  const state = useReadiness();
  const ok = state.kind === "ok";
  const pending = state.kind === "loading";
  const items: [string, string, Tone][] = [
    ["Caddy", pending ? "…" : "在线", pending ? "loading" : "ok"],
    ["Go API", ok ? "正常" : pending ? "…" : "异常", state.kind],
    ["PostgreSQL", ok ? (state.data.db === "up" ? "正常" : "异常") : pending ? "…" : "未知", state.kind],
    ["版本", ok ? state.data.version.slice(0, 7) : "—", state.kind],
  ];
  return (
    <ul className="flex flex-wrap gap-x-6 gap-y-2 font-mono text-xs">
      {items.map(([name, value, tone]) => (
        <li key={name} className="flex items-center gap-2">
          <Dot tone={tone} />
          <span className="text-subtle">{name}</span>
          <span className="text-ink">{value}</span>
        </li>
      ))}
    </ul>
  );
}
