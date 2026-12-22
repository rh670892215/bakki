import { navIndex } from "@/components/nav";
import { PageHead, SectionHead } from "@/components/section-label";
import { pageMeta } from "@/config/meta";
import { FeaturedProject, ProjectCard } from "@/features/projects/project-card";
import { projects } from "@/features/projects/projects";

export const metadata = pageMeta({
  title: "项目",
  description: "亲手实现一遍常用的基础设施：Web 框架、RPC 框架、ORM、分布式缓存等，每个项目都配有实现笔记。",
  path: "/projects",
});

export default function ProjectsPage() {
  const featured = projects.filter((p) => p.featured);
  const others = projects.filter((p) => !p.featured);
  return (
    <div className="shell">
      <div className="wrap">
        <PageHead
          index={navIndex("/projects")}
          en="Work"
          title="项目"
          lead="亲手实现一遍常用的基础设施，是理解它们最直接的方式。每个项目都配有一篇实现笔记，讲清楚设计取舍与关键代码。"
        />

        <section className="sect">
          <SectionHead index="01" title="用 Go 从零实现" />
          <p className="-mt-2 mb-16 max-w-3xl text-[1.0625rem] leading-8 text-muted" data-reveal>
            参考 geektutu 的《7 天用 Go 从零实现》系列，按自己的理解复现（均带单元测试），并把设计取舍整理成实现笔记。
          </p>
          <div className="space-y-20 md:space-y-28">
            {featured.map((project, i) => (
              <FeaturedProject key={project.slug} project={project} flip={i % 2 === 1} />
            ))}
          </div>
        </section>

        <section className="sect">
          <SectionHead index="02" title="更多实践" />
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((project, i) => (
              <li key={project.slug} data-reveal style={{ "--d": `${150 + i * 100}ms` } as React.CSSProperties}>
                <ProjectCard project={project} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
