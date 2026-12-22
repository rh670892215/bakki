import Link from "next/link";
import { ExternalIcon, FolderIcon, GitHubIcon, NoteIcon } from "@/components/icons";
import { ProjectArt } from "./project-art";
import type { Project } from "./projects";

// 一个项目的三个去处：实现笔记（站内文章）、源码仓库、参考的教程
function ProjectLinks({ project, className = "" }: { project: Project; className?: string }) {
  return (
    <div className={className}>
      {project.post && (
        <Link href={`/blog/${project.post}`} aria-label={`${project.name} 的实现笔记`} title="实现笔记" className="icon-btn text-xl">
          <NoteIcon />
        </Link>
      )}
      <a href={project.repo} aria-label={`${project.name} 的源码`} title="源码" className="icon-btn text-xl">
        <GitHubIcon />
      </a>
      {project.reference && (
        <a href={project.reference.url} aria-label={`参考教程：${project.reference.label}`} title={`参考：${project.reference.label}`} className="icon-btn text-xl">
          <ExternalIcon />
        </a>
      )}
    </div>
  );
}

const primaryHref = (project: Project) => (project.post ? `/blog/${project.post}` : project.repo);

// 精选项目：一张线稿图版与一块文字说明左右交错、互相压住一部分（形式借鉴自 v4.brittanychiang.com）。
// flip 为真时图在右、文字在左。窄屏上图版退到文字后面当背景。
export function FeaturedProject({ project, flip }: { project: Project; flip: boolean }) {
  return (
    <article id={project.slug} className="featured scroll-mt-28" data-flip={flip ? "" : undefined} data-reveal>
      <div className="featured-body">
        <p className="eyebrow">
          {project.kind} · {project.year}
        </p>
        <h3 className="mt-2 text-[1.75rem] font-semibold leading-tight tracking-tight">
          <Link href={primaryHref(project)} className="transition-colors hover:text-accent-text">
            {project.name}
          </Link>
        </h3>
        <div className="featured-desc mt-5">
          <p>{project.summary}</p>
        </div>
        <ul className="featured-tech">
          {project.stack.split(" · ").map((tech) => (
            <li key={tech}>{tech}</li>
          ))}
          <li>{project.size}</li>
        </ul>
        <ProjectLinks project={project} className="featured-links" />
      </div>
      <div className="featured-art">
        <Link href={primaryHref(project)} className="plate" tabIndex={-1} aria-hidden>
          <ProjectArt slug={project.slug} />
        </Link>
      </div>
    </article>
  );
}

// 项目卡片：文件夹图标、右上角的去处、名称、一句话说明、底部一行技术名。悬停时整张上浮。
export function ProjectCard({ project }: { project: Project }) {
  return (
    <article id={project.slug} className="tile scroll-mt-28">
      <header className="mb-8 flex items-center justify-between">
        <FolderIcon className="!h-10 !w-10 text-accent-text [stroke-width:1.1]" />
        <ProjectLinks project={project} className="-mr-2.5 flex text-fg-2" />
      </header>
      <h3 className="tile-title text-xl font-semibold tracking-tight">
        <Link href={primaryHref(project)}>{project.name}</Link>
      </h3>
      <p className="mt-1 font-mono text-xs text-subtle">
        {project.kind} · {project.year}
      </p>
      <p className="mt-3 text-[0.9375rem] leading-7 text-muted">{project.summary}</p>
      <ul className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-6 font-mono text-xs text-subtle">
        {project.stack.split(" · ").map((tech) => (
          <li key={tech}>{tech}</li>
        ))}
        <li>{project.size}</li>
      </ul>
    </article>
  );
}
