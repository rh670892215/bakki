import { ApiStatus } from "@/components/api-status";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-8 px-6 py-24">
      <div className="space-y-3">
        <h1 className="text-4xl font-semibold tracking-tight">bakki · 岸</h1>
        <p className="text-zinc-500 dark:text-zinc-400">
          坐在岸边，记下流过的一切。站点建设中。
        </p>
      </div>
      <ApiStatus />
    </main>
  );
}
