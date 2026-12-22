"use client";

import { useEffect } from "react";

// 文章正文是构建期生成的静态 HTML（dangerouslySetInnerHTML），React 不管理其内部节点。
// 这里在浏览器端补上两个交互：代码块的"复制"按钮、配图点击放大。清理函数会把 DOM 完全还原。
export function PostEnhancer({ targetId }: { targetId: string }) {
  useEffect(() => {
    const root = document.getElementById(targetId);
    if (!root) return;
    const undo: (() => void)[] = [];

    // 代码块：外包一层定位容器，按钮固定在右上角（放在 pre 里会跟着横向滚动走）
    root.querySelectorAll<HTMLPreElement>("pre.shiki").forEach((pre) => {
      const wrap = document.createElement("div");
      wrap.className = "code-wrap";
      const button = document.createElement("button");
      button.type = "button";
      button.className = "code-copy";
      button.textContent = "复制";
      button.addEventListener("click", () => {
        navigator.clipboard
          ?.writeText(pre.querySelector("code")?.textContent ?? "")
          .then(() => {
            button.textContent = "已复制";
            window.setTimeout(() => (button.textContent = "复制"), 1600);
          })
          .catch(() => {});
      });
      pre.replaceWith(wrap);
      wrap.append(pre, button);
      undo.push(() => wrap.replaceWith(pre));
    });

    // 配图放大：原生 dialog，点击任意处或按 Esc 关闭
    const dialog = document.createElement("dialog");
    dialog.className = "zoom-dialog";
    const image = document.createElement("img");
    dialog.append(image);
    dialog.addEventListener("click", () => dialog.close());
    document.body.append(dialog);
    const onClick = (e: MouseEvent) => {
      const target = e.target;
      if (!(target instanceof HTMLImageElement) || target.closest("a")) return;
      image.src = target.currentSrc || target.src;
      image.alt = target.alt;
      dialog.showModal();
    };
    root.addEventListener("click", onClick);
    undo.push(() => {
      root.removeEventListener("click", onClick);
      dialog.remove();
    });

    return () => undo.forEach((fn) => fn());
  }, [targetId]);

  return null;
}
