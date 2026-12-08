import Link from "next/link";
import { Meta } from "@/components/section-label";
import type { Project } from "./projects";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-3">
      <dt className="shrink-0">{label}</dt>
      <dd className="text-right text-muted">{children}</dd>
    </div>
  );
}

export function ProjectCard({ project }: { project: Project }) {
  return (
    <article className="flex flex-col rounded-2xl bg-card p-6 md:p-7">
      <Meta tag={project.kind}>{project.year}</Meta>
      <h3 className="mt-4 text-2xl font-semibold tracking-tight">{project.name}</h3>
      <p className="mt-3 text-[0.95rem] leading-7 text-muted">{project.summary}</p>
      <div className="mt-auto pt-8">
        <dl className="divide-y divide-line-strong/70 border-t border-line-strong/70 text-sm">
          <Row label="技术">{project.stack}</Row>
          <Row label="规模">{project.size}</Row>
          {project.reference && (
            <Row label="参考">
              <a href={project.reference.url} className="hover:text-ink">
                {project.reference.label} ↗
              </a>
            </Row>
          )}
          <Row label="源码">
            <a href={project.repo} className="hover:text-ink">
              GitHub ↗
            </a>
          </Row>
        </dl>
        {project.post && (
          <Link
            href={`/blog/${project.post}`}
            className="mt-3 block rounded-lg bg-line py-2.5 text-center text-sm transition-colors hover:bg-line-strong"
          >
            阅读实现笔记 →
          </Link>
        )}
      </div>
    </article>
  );
}
