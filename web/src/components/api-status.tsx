"use client";

import Link from "next/link";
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
const DOT: Record<Tone, string> = { ok: "bg-ok", error: "bg-bad", loading: "bg-line-strong" };

function Dot({ tone }: { tone: Tone }) {
  return (
    <span className="relative inline-flex h-1.5 w-1.5 shrink-0">
      {tone === "ok" && <span className="ping-soft absolute inline-flex h-full w-full rounded-full bg-ok opacity-60" />}
      <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${DOT[tone]}`} />
    </span>
  );
}

// 单行状态（首页、页脚、关于页）：文字始终写明状态，不只靠颜色
export function ApiStatus({ className = "" }: { className?: string }) {
  const state = useReadiness();
  const text =
    state.kind === "ok" ? `服务运行正常 · ${state.data.version.slice(0, 7)}` : state.kind === "error" ? "服务不可用" : "检查服务状态…";
  return (
    <span className={`inline-flex items-center gap-2 font-mono text-xs tabular-nums text-subtle ${className}`} title="浏览器 → Caddy → Go API → PostgreSQL">
      <Dot tone={state.kind} />
      {text}
    </span>
  );
}

// 竖排状态（屏幕右侧的固定竖栏）：点击去关于页看分项状态
export function RailStatus() {
  const state = useReadiness();
  const text =
    state.kind === "ok" ? `服务运行正常 · ${state.data.version.slice(0, 7)}` : state.kind === "error" ? "服务不可用" : "检查服务状态";
  return (
    <Link href="/about#status" className="rail-text flex items-center gap-2.5" title="浏览器 → Caddy → Go API → PostgreSQL">
      <Dot tone={state.kind} />
      {text}
    </Link>
  );
}

// 分项状态（关于页）：网关、接口、数据库各一项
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
    <ul className="flex flex-wrap gap-x-6 gap-y-2.5">
      {items.map(([name, value, tone]) => (
        <li key={name} className="flex items-center gap-2 font-mono text-[0.8125rem] tabular-nums text-subtle">
          <Dot tone={tone} />
          <span>{name}</span>
          <span className="text-fg">{value}</span>
        </li>
      ))}
    </ul>
  );
}
