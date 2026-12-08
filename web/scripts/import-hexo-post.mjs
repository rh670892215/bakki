#!/usr/bin/env node
// 把一篇 Hexo 文章迁移为本站格式：content/blog/<slug>/index.md + 同目录 WebP 配图。
//
//   node scripts/import-hexo-post.mjs <hexo-source-dir> <post-file> <slug> <date>
//   例：node scripts/import-hexo-post.mjs ~/files/blog/source "_posts/linux内核策略.md" linux-kernel 2023-07-11
//
// 处理内容：
//   - front matter：title 保留，tags/categories 合并为 tags，date 由参数指定（Hexo 常缺省）
//   - 清理 Hexo 专有写法：referrer meta、<!-- more -->、与标题重复的首个一级标题
//   - 配图：本地或远程图片统一下载/转换，PNG→无损 WebP、JPEG→有损 WebP，其余格式原样复制；
//     按出现顺序命名 fig-01、fig-02…，避免非 ASCII 文件名在不同系统间的编码问题
//
// 依赖：cwebp（brew install webp）。迁移后请人工补充 summary 并通读一遍。
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import YAML from "yaml";

const [srcDir, postFile, slug, date] = process.argv.slice(2);
if (!srcDir || !postFile || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug ?? "") || !/^\d{4}-\d{2}-\d{2}$/.test(date ?? "")) {
  console.error("usage: import-hexo-post.mjs <hexo-source-dir> <post-file> <slug: a-z0-9-> <date: YYYY-MM-DD>");
  process.exit(2);
}

const webDir = path.resolve(import.meta.dirname, "..");
const outDir = path.join(webDir, "content/blog", slug);
if (fs.existsSync(outDir)) {
  console.error(`${outDir} already exists`);
  process.exit(1);
}

const raw = fs.readFileSync(path.resolve(srcDir, postFile), "utf8").replace(/^\uFEFF/, "");
const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
if (!match) throw new Error("missing front matter");
const fm = YAML.parse(match[1]) ?? {};
const title = String(fm.title ?? "").trim();
if (!title) throw new Error("missing title");

let body = match[2]
  .replace(/<meta\s+name="referrer"[^>]*>\s*/gi, "")
  .replace(/<!--\s*more\s*-->\s*/gi, "");
body = body.replace(/^\s*#\s+(.+)\r?\n/, (line, heading) => (heading.trim() === title ? "" : line));

// 配图
const IMAGE_RE = /!\[([^\]]*)\]\(([^)\s]+)\)/g;
const refs = [...new Set([...body.matchAll(IMAGE_RE)].map((m) => m[2]))];
const names = new Map();
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "hexo-import-"));
fs.mkdirSync(outDir, { recursive: true });

for (const [i, ref] of refs.entries()) {
  let input;
  if (/^https?:\/\//.test(ref)) {
    const res = await fetch(ref, { referrerPolicy: "no-referrer" });
    if (!res.ok) throw new Error(`download ${ref}: HTTP ${res.status}`);
    input = path.join(tmp, `${i}${path.extname(new URL(ref).pathname) || ".png"}`);
    fs.writeFileSync(input, Buffer.from(await res.arrayBuffer()));
  } else {
    input = path.join(srcDir, decodeURIComponent(ref).replace(/^\//, ""));
  }
  const ext = path.extname(input).toLowerCase();
  const base = `fig-${String(i + 1).padStart(2, "0")}`;
  let name;
  if (ext === ".png" || ext === ".jpg" || ext === ".jpeg") {
    name = `${base}.webp`;
    const quality = ext === ".png" ? ["-lossless", "-z", "9"] : ["-q", "85"];
    execFileSync("cwebp", ["-quiet", ...quality, input, "-o", path.join(outDir, name)]);
  } else {
    name = `${base}${ext}`;
    fs.copyFileSync(input, path.join(outDir, name));
  }
  names.set(ref, name);
}
fs.rmSync(tmp, { recursive: true, force: true });
body = body.replace(IMAGE_RE, (_, alt, ref) => `![${alt}](./${names.get(ref)})`);

const toList = (v) => (v == null ? [] : Array.isArray(v) ? v.flat() : [v]).map((x) => String(x).trim()).filter(Boolean);
const meta = {
  title,
  date,
  summary: "",
  tags: [...new Set([...toList(fm.tags), ...toList(fm.categories)])],
  draft: false,
};
fs.writeFileSync(path.join(outDir, "index.md"), `---\n${YAML.stringify(meta)}---\n\n${body.trimStart()}`);

console.log(`imported "${title}" → content/blog/${slug}/ (${refs.length} images)`);
