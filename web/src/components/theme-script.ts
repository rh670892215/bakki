// 首次绘制前设置主题的内联脚本（由 layout.tsx 放进 <head>）：读取用户的选择，没有选择则跟随系统。
// 单独放在一个非客户端模块里：服务端组件要拿到的是这段字符串本身。
export const THEME_KEY = "theme";
export const THEME_SCRIPT = `(function(){try{var s=localStorage.getItem("${THEME_KEY}");var d=s?s==="dark":matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d)}catch(e){}})()`;
