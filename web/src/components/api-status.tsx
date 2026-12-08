"use client";

import { useEffect, useState } from "react";

type Ready = { status: string; db: string; version: string };

type State =
  | { kind: "loading" }
  | { kind: "ok"; data: Ready }
  | { kind: "error" };

// 浏览器 → Caddy → Go API → PostgreSQL 全链路探针
export function ApiStatus() {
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

  const [dot, text] =
    state.kind === "ok"
      ? ["bg-emerald-500", `服务正常 · ${state.data.version.slice(0, 7)}`]
      : state.kind === "error"
        ? ["bg-red-500", "服务不可用"]
        : ["bg-zinc-400", "检查服务状态…"];

  return (
    <p className="flex items-center gap-2 font-mono text-xs" title="Caddy → Go API → PostgreSQL">
      <span className={`inline-block h-1.5 w-1.5 rounded-full ${dot}`} />
      {text}
    </p>
  );
}
