// 博客内容层：读取 content/blog/<slug>/index.md。只在构建期（服务端组件）调用。
import fs from "node:fs";
import path from "node:path";
import YAML from "yaml";
import { renderMarkdown, type TocItem } from "./markdown";

const CONTENT_DIR = path.join(process.cwd(), "content/blog");
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
// 开发环境可预览草稿，生产构建不包含
const SHOW_DRAFTS = process.env.NODE_ENV === "development";

export type PostMeta = {
  slug: string;
  title: string;
  date: string;
  summary: string;
  tags: string[];
  draft: boolean;
};

export type Post = PostMeta & { html: string; toc: TocItem[] };

function readPost(slug: string): { meta: PostMeta; body: string } {
  const raw = fs.readFileSync(path.join(CONTENT_DIR, slug, "index.md"), "utf8");
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) throw new Error(`blog/${slug}: missing front matter`);

  const fm = (YAML.parse(match[1]) ?? {}) as Record<string, unknown>;
  if (typeof fm.title !== "string" || !fm.title.trim()) {
    throw new Error(`blog/${slug}: "title" is required`);
  }
  if (typeof fm.date !== "string" || !DATE_RE.test(fm.date)) {
    throw new Error(`blog/${slug}: "date" must be YYYY-MM-DD`);
  }
  return {
    meta: {
      slug,
      title: fm.title.trim(),
      date: fm.date,
      summary: typeof fm.summary === "string" ? fm.summary.trim() : "",
      tags: Array.isArray(fm.tags) ? fm.tags.map(String) : [],
      draft: fm.draft === true,
    },
    body: match[2],
  };
}

export function getAllPosts(): PostMeta[] {
  if (!fs.existsSync(CONTENT_DIR)) return [];
  return fs
    .readdirSync(CONTENT_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => {
      if (!SLUG_RE.test(entry.name)) {
        throw new Error(`blog/${entry.name}: directory name must be lowercase letters, digits and hyphens`);
      }
      return readPost(entry.name).meta;
    })
    .filter((post) => SHOW_DRAFTS || !post.draft)
    .sort((a, b) => b.date.localeCompare(a.date));
}

// 文章目录是否存在（含草稿）。用于校验其他模块对文章的引用：写错 slug 应当构建失败。
export function postExists(slug: string): boolean {
  return SLUG_RE.test(slug) && fs.existsSync(path.join(CONTENT_DIR, slug, "index.md"));
}

export async function getPost(slug: string): Promise<Post | null> {
  if (!SLUG_RE.test(slug) || !fs.existsSync(path.join(CONTENT_DIR, slug, "index.md"))) return null;
  const { meta, body } = readPost(slug);
  if (meta.draft && !SHOW_DRAFTS) return null;
  return { ...meta, ...(await renderMarkdown(body, slug)) };
}
