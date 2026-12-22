"use client";

import { useEffect } from "react";
import { READY_FLAG } from "@/components/theme-script";

// 滚动浮现：带 data-reveal 的元素进入视口后加上 data-shown，由 globals.css 里的过渡把它浮上来。
// 全站只挂一个观察器（放在根布局里）；之后才出现的元素（切换页面、筛选列表）由 MutationObserver 补上。
// 服务端组件只需要写 data-reveal 属性，需要错开时用 style={{ "--d": "300ms" }} 指定延迟。
export function RevealObserver() {
  useEffect(() => {
    (window as unknown as Record<string, boolean>)[READY_FLAG] = true;
    document.documentElement.classList.add("js");

    const show = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute("data-shown", "");
          show.unobserve(entry.target);
        }
      },
      // 元素顶部越过视口底边往上一成的位置才算进入
      { rootMargin: "0px 0px -10% 0px" },
    );
    const scan = (root: ParentNode) => {
      for (const el of root.querySelectorAll("[data-reveal]:not([data-shown])")) show.observe(el);
    };
    scan(document);

    const added = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (!(node instanceof Element)) continue;
          if (node.matches("[data-reveal]:not([data-shown])")) show.observe(node);
          scan(node);
        }
      }
    });
    added.observe(document.body, { childList: true, subtree: true });

    return () => {
      show.disconnect();
      added.disconnect();
    };
  }, []);
  return null;
}
