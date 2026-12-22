// 首次绘制前执行的内联脚本（由 layout.tsx 放进 <head>）：
// 1. 设置主题：读取用户的选择，没有选择则跟随系统。
// 2. 给 <html> 加上 js 类：进入动效（滚动浮现、解码文字、错落进场）只在脚本可用时启用。
//    如果 5 秒后页面脚本仍未接管（比如脚本文件加载失败），撤掉 js 类，保证内容一定可见。
// 单独放在一个非客户端模块里：服务端组件要拿到的是这段字符串本身。
export const THEME_KEY = "theme";
export const READY_FLAG = "__bakkiReady";
export const THEME_SCRIPT = `(function(){var r=document.documentElement;try{var s=localStorage.getItem("${THEME_KEY}");var d=s?s==="dark":matchMedia("(prefers-color-scheme: dark)").matches;r.classList.toggle("dark",d)}catch(e){}r.classList.add("js");setTimeout(function(){if(!window.${READY_FLAG})r.classList.remove("js")},5000)})()`;
