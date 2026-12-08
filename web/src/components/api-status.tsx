"use client";

import { useEffect, useState } from "react";

type Ready = { status: string; db: string; version: string };

type State =
  | { kind: "loading" }
  | { kind: "ok"; data: Ready }
  | { kind: "error"; message: string };

// 浏览器 → Caddy → Go API → PostgreSQL 全链路探针，用于验证基础设施。
export function ApiStatus() {
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    const ctrl = new AbortController();
    fetch("/api/readyz", { signal: ctrl.signal, cache: "no-store" })
      .then(async (res) => {
        const data = (await res.json()) as Ready;
        setState(
          res.ok ? { kind: "ok", data } : { kind: "error", message: `HTTP ${res.status}` },
        );
      })
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted) setState({ kind: "error", message: String(err) });
      });
    return () => ctrl.abort();
  }, []);

  const dot =
    state.kind === "ok" ? "bg-emerald-500" : state.kind === "error" ? "bg-red-500" : "bg-zinc-400";
  const text =
    state.kind === "ok"
      ? `API 正常 · 数据库 ${state.data.db} · 版本 ${state.data.version}`
      : state.kind === "error"
        ? `API 不可用（${state.message}）`
        : "正在检查 API…";

  return (
    <p className="flex items-center gap-2 font-mono text-sm text-zinc-500 dark:text-zinc-400">
      <span className={`inline-block h-2 w-2 rounded-full ${dot}`} />
      {text}
    </p>
  );
}
