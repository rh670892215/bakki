#!/usr/bin/env node
// 文章配图与正文放在同一目录（content/blog/<slug>/），便于写作时用相对路径预览；
// 构建前把配图同步到 public/assets/blog/<slug>/ 供站点访问。生成目录不进 git。
import fs from "node:fs";
import path from "node:path";

const webDir = path.resolve(import.meta.dirname, "..");
const srcRoot = path.join(webDir, "content/blog");
const dstRoot = path.join(webDir, "public/assets/blog");

fs.rmSync(dstRoot, { recursive: true, force: true });
if (!fs.existsSync(srcRoot)) process.exit(0);

let count = 0;
for (const slug of fs.readdirSync(srcRoot)) {
  const dir = path.join(srcRoot, slug);
  if (!fs.statSync(dir).isDirectory()) continue;
  for (const file of fs.readdirSync(dir)) {
    if (file.endsWith(".md") || file.startsWith(".")) continue;
    fs.mkdirSync(path.join(dstRoot, slug), { recursive: true });
    fs.copyFileSync(path.join(dir, file), path.join(dstRoot, slug, file));
    count++;
  }
}
console.log(`synced ${count} content assets`);
