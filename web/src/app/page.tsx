import { HeroShore } from "@/components/hero-shore";
import { SectionLabel } from "@/components/section-label";
import { PostGrid } from "@/features/blog/post-grid";
import { getAllPosts } from "@/features/blog/posts";
import { ProjectCard } from "@/features/projects/project-card";
import { projects } from "@/features/projects/projects";

const STACK: [string, string][] = [
  ["前端", "Next.js 16 · React 19 · TypeScript · Tailwind CSS，构建期静态导出"],
  ["后端", "Go 1.27 标准库 net/http · pgx · goose 迁移 · 结构化日志"],
  ["数据", "PostgreSQL 17，每日备份"],
  ["网关", "Caddy：静态托管、反向代理、自动 HTTPS、zstd 压缩"],
  ["发布", "GitHub Actions 检查 → 增量送达 → 服务器构建 → 健康检查，失败自动回滚"],
  ["运行", "Docker Compose · 腾讯云北京 2C4G · Ubuntu 26.04"],
];

export default function Home() {
  const posts = getAllPosts().slice(0, 6);
  const featured = projects.filter((p) => p.featured);

  return (
    <div className="mx-auto w-full max-w-[1280px] px-6 md:px-10">
      <section className="pb-10 pt-8 md:pb-14 md:pt-14">
        <h1 className="max-w-[62rem] text-[2rem] leading-[1.3] tracking-tight md:text-[3.1rem] md:leading-[1.22]">
          <span className="font-semibold">我是 bank，用 Go 构建后端系统的工程师。</span>
          <span className="font-serif text-ink-2">
            这里是我的岸：记录对系统原理的理解、从零实现的项目，以及一路流过的思考。
          </span>
        </h1>
      </section>

      <HeroShore />

      <section className="mt-20 md:mt-24">
        <SectionLabel title="从零实现" href="/projects" linkText="全部项目" />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {featured.map((project) => (
            <ProjectCard key={project.slug} project={project} />
          ))}
        </div>
      </section>

      <section className="mt-20 md:mt-24">
        <SectionLabel title="最新文章" href="/blog" linkText="全部文章" />
        <PostGrid posts={posts} />
      </section>

      <section className="mt-20 grid gap-10 border-t border-line-strong pt-12 md:mt-24 md:grid-cols-[1fr_1.4fr] md:gap-16">
        <div>
          <h2 className="font-serif text-[2rem] leading-snug md:text-[2.6rem]">
            这个网站本身，
            <br />
            也是一个作品。
          </h2>
          <p className="mt-5 max-w-md leading-7 text-muted">
            前端、后端、数据库、网关与发布流水线全部自建，运行在一台云服务器上。上方面板里那组状态，就是它此刻的真实运行情况。
          </p>
        </div>
        <dl className="divide-y divide-line-strong border-y border-line-strong text-[0.95rem]">
          {STACK.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[4.5rem_1fr] gap-4 py-4">
              <dt className="font-semibold">{k}</dt>
              <dd className="leading-7 text-muted">{v}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
