#!/usr/bin/env node
// 把一篇 Hexo 文章迁移为本站格式：content/blog/<slug>/index.md + 同目录配图。
//
//   node scripts/import-hexo-post.mjs <hexo-source-dir> <post-file> <slug> <date> [--draft] [--force]
//   例：node scripts/import-hexo-post.mjs ~/files/blog/source "_posts/linux内核策略.md" linux-kernel 2023-07-11
//
// 处理内容（文本转换只作用于代码块之外，代码原样保留）：
//   - front matter：title 保留，tags/categories 合并为 tags，date 由参数指定（Hexo 常缺省）
//   - 清理 Hexo / 笔记导出残留：<meta>、<!-- more -->、<?xml>、DOCTYPE、<html>/<head>/<body> 外壳
//   - CSDN 写法：@[TOC] 删除，<font color> → <strong>，==高亮== → <mark>，<center> 去掉
//   - 标题层级：删除与标题重复的首个一级标题；正文若用一级标题分章，整体下调一级（页面标题才是 h1）
//   - 配图：Markdown 与 HTML <img> 中的本地、远程、data: 图片统一落地，
//     JPEG→有损 WebP（q85），PNG 自适应（见 encodePng），其余格式原样复制；按出现顺序命名 fig-01、fig-02…
//
// 依赖：cwebp（brew install webp）。迁移后请人工补充 summary 并通读一遍。
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { visit } from "unist-util-visit";
import YAML from "yaml";

const flags = new Set(process.argv.slice(2).filter((a) => a.startsWith("--")));
const [srcDir, postFile, slug, date] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
if (!srcDir || !postFile || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug ?? "") || !/^\d{4}-\d{2}-\d{2}$/.test(date ?? "")) {
  console.error("usage: import-hexo-post.mjs <hexo-source-dir> <post-file> <slug: a-z0-9-> <date: YYYY-MM-DD> [--draft] [--force]");
  process.exit(2);
}

const webDir = path.resolve(import.meta.dirname, "..");
const outDir = path.join(webDir, "content/blog", slug);
if (fs.existsSync(outDir)) {
  if (!flags.has("--force")) {
    console.error(`${outDir} already exists (use --force to overwrite)`);
    process.exit(1);
  }
  fs.rmSync(outDir, { recursive: true });
}

const raw = fs.readFileSync(path.resolve(srcDir, postFile), "utf8").replace(/^\uFEFF/, "");
const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
if (!match) throw new Error("missing front matter");
const fm = YAML.parse(match[1]) ?? {};
const title = String(fm.title ?? "").trim();
if (!title) throw new Error("missing title");

// ---- 只在代码之外做转换 ----
// 用与渲染器相同的 CommonMark 解析器（remark）定位代码，而不是用正则模拟语法：
// 两边对"哪里是代码"的判断由此天然一致（缩进围栏、长围栏、缩进代码块等边界情况都不必单独处理）。
function mapOutside(text, types, fn) {
  const ranges = [];
  visit(unified().use(remarkParse).parse(text), (node) => {
    if (types.includes(node.type) && node.position) {
      ranges.push([node.position.start.offset, node.position.end.offset]);
    }
  });
  ranges.sort((a, b) => a[0] - b[0]);
  let out = "";
  let last = 0;
  for (const [start, end] of ranges) {
    if (start < last) continue;
    out += fn(text.slice(last, start)) + text.slice(start, end);
    last = end;
  }
  return out + fn(text.slice(last));
}
const outsideFences = (text, fn) => mapOutside(text, ["code"], fn);
const outsideCode = (text, fn) => mapOutside(text, ["code", "inlineCode"], fn);

// 笔记软件导出的 HTML 文档：标签行的行首缩进在 HTML 中无意义，但在 Markdown 中会被当作缩进代码块
// （导致整段 HTML 被当成代码），必须在任何解析之前去掉；<pre> 内的缩进保留。
let body = match[2];
if (/<!DOCTYPE|<html[\s>]/i.test(body)) {
  body = body
    .split(/(<pre[\s>][\s\S]*?<\/pre>)/i)
    .map((part, i) => (i % 2 ? part : part.replace(/^[ \t]+(?=<)/gm, "")))
    .join("");
}

body = outsideFences(body, (t) =>
  t
    .replace(/<\?xml[^>]*\?>/gi, "")
    .replace(/<!DOCTYPE[^>]*>/gi, "")
    .replace(/<head[\s>][\s\S]*?<\/head>/gi, "")
    .replace(/<\/?(html|body)(\s[^>]*)?>/gi, "")
    .replace(/<meta\b[^>]*>/gi, "")
    .replace(/<!--\s*more\s*-->/gi, "")
    .replace(/^[ \t]*@\[TOC\]\([^)]*\)[ \t]*$/gim, "")
    .replace(/<\/?center\s*>/gi, ""),
);
body = outsideCode(body, (t) =>
  t
    .replace(/<font\b[^>]*>([^\n]*?)<\/font>/gi, (_, x) => (x.trim() ? `<strong>${x.trim()}</strong>` : ""))
    .replace(/==([^=\s](?:[^=\n]*[^=\s])?)==/g, "<mark>$1</mark>"),
);

// 标题层级
body = body.replace(/^\s*#\s+(.+)\r?\n/, (line, heading) => (heading.trim() === title ? "" : line));
let minLevel = 7;
outsideFences(body, (t) => {
  for (const m of t.matchAll(/^(#{1,6})[ \t]/gm)) minLevel = Math.min(minLevel, m[1].length);
  for (const m of t.matchAll(/<h([1-6])\b/gi)) minLevel = Math.min(minLevel, Number(m[1]));
  return t;
});
if (minLevel === 1) {
  body = outsideFences(body, (t) =>
    t
      .replace(/^(#{1,6})([ \t])/gm, (_, h, sp) => "#".repeat(Math.min(6, h.length + 1)) + sp)
      .replace(/<(\/?)h([1-6])\b/gi, (_, slash, n) => `<${slash}h${Math.min(6, Number(n) + 1)}`),
  );
}

// ---- 配图 ----
const IMAGE_RE = /!\[([^\]]*)\]\(([^)\s]+)((?:\s+"[^"]*")?)\)|(<img\b[^>]*?\bsrc=)(["'])([^"']+)\5/gi;
const refs = [];
outsideFences(body, (t) => {
  for (const m of t.matchAll(IMAGE_RE)) refs.push(m[2] ?? m[6]);
  return t;
});
const uniqueRefs = [...new Set(refs)];
const EXT_BY_TYPE = { "image/png": ".png", "image/jpeg": ".jpg", "image/gif": ".gif", "image/webp": ".webp", "image/svg+xml": ".svg" };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "hexo-import-"));

// PNG 自适应编码：截图类（大色块、锐利文字）无损最清晰且体积小；照片/扫描类无损会保存所有噪点、
// 体积暴涨。两种都编码，仅当 q90 不到无损的一半时采用有损。
function encodePng(input, output) {
  const lossy = path.join(tmp, "lossy.webp");
  execFileSync("cwebp", ["-quiet", "-lossless", "-m", "6", input, "-o", output]);
  execFileSync("cwebp", ["-quiet", "-q", "90", input, "-o", lossy]);
  if (fs.statSync(lossy).size < fs.statSync(output).size / 2) fs.copyFileSync(lossy, output);
}
const names = new Map();
const missing = [];
fs.mkdirSync(outDir, { recursive: true });

for (const ref of uniqueRefs) {
  const i = names.size;
  let input;
  if (/^https?:\/\//i.test(ref)) {
    const res = await fetch(ref, { headers: { "User-Agent": "Mozilla/5.0 (compatible; blog-migrator)" } });
    if (!res.ok) throw new Error(`download ${ref}: HTTP ${res.status}`);
    const type = (res.headers.get("content-type") ?? "").split(";")[0].trim();
    input = path.join(tmp, `${i}${EXT_BY_TYPE[type] ?? (path.extname(new URL(ref).pathname) || ".png")}`);
    fs.writeFileSync(input, Buffer.from(await res.arrayBuffer()));
  } else if (/^data:/i.test(ref)) {
    const m = ref.match(/^data:([^;,]+);base64,(.*)$/i);
    if (!m) throw new Error(`unsupported data URI: ${ref.slice(0, 40)}…`);
    input = path.join(tmp, `${i}${EXT_BY_TYPE[m[1]] ?? ".png"}`);
    fs.writeFileSync(input, Buffer.from(m[2], "base64"));
  } else {
    input = path.join(srcDir, decodeURIComponent(ref).replace(/^\//, ""));
    if (!fs.existsSync(input)) {
      missing.push(ref);
      continue;
    }
  }
  const ext = path.extname(input).toLowerCase();
  const base = `fig-${String(i + 1).padStart(2, "0")}`;
  let name;
  if (ext === ".png") {
    name = `${base}.webp`;
    encodePng(input, path.join(outDir, name));
  } else if (ext === ".jpg" || ext === ".jpeg") {
    name = `${base}.webp`;
    execFileSync("cwebp", ["-quiet", "-q", "85", input, "-o", path.join(outDir, name)]);
  } else {
    name = `${base}${ext}`;
    fs.copyFileSync(input, path.join(outDir, name));
  }
  names.set(ref, name);
}
fs.rmSync(tmp, { recursive: true, force: true });

body = outsideFences(body, (t) =>
  t.replace(IMAGE_RE, (all, alt, mdRef, mdTitle, imgPrefix, quote, htmlRef) => {
    const name = names.get(mdRef ?? htmlRef);
    if (!name) return all;
    return mdRef ? `![${alt}](./${name}${mdTitle ?? ""})` : `${imgPrefix}${quote}./${name}${quote}`;
  }),
);

// 以 HTML 开头的行（含列表项）会被当作 HTML 块原样输出，其中的 Markdown 图片不会被解析，改写为 <img>
body = outsideFences(body, (t) =>
  t.replace(/^([ \t]*(?:[*+-]|\d+\.)?[ \t]*<.*)$/gm, (line) =>
    line.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, (_, alt, src) => `<img src="${src}" alt="${alt.replace(/"/g, "&quot;")}">`),
  ),
);

const toList = (v) => (v == null ? [] : Array.isArray(v) ? v.flat() : [v]).map((x) => String(x).trim()).filter(Boolean);
const meta = {
  title,
  date,
  summary: "",
  tags: [...new Set([...toList(fm.tags), ...toList(fm.categories)])],
  draft: flags.has("--draft"),
};
fs.writeFileSync(path.join(outDir, "index.md"), `---\n${YAML.stringify(meta)}---\n\n${outsideFences(body, (t) => t.replace(/\n{3,}/g, "\n\n")).replace(/^(?:[ \t]*\n)+/, "")}`);

console.log(`imported "${title}" → content/blog/${slug}/ (${names.size} images${minLevel === 1 ? ", headings shifted" : ""})`);
for (const ref of missing) console.warn(`  ! missing image, left as-is: ${ref}`);
