import { ApiStatus } from "@/components/api-status";
import { site } from "@/config/site";

export function SiteFooter() {
  return (
    <footer className="border-t border-zinc-200 dark:border-zinc-800">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-2 px-6 py-8 text-sm text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {new Date().getFullYear()} {site.author} ·{" "}
          <a href={site.github} className="hover:text-zinc-900 dark:hover:text-zinc-100">
            GitHub
          </a>
        </p>
        <ApiStatus />
      </div>
    </footer>
  );
}
