#!/usr/bin/env bash
# 移动端横向溢出检查：在手机宽度下逐页测量，报告把页面撑宽的元素。改动样式或内容后建议运行。
#
#   cd web && pnpm build && bash scripts/check-overflow.sh          # 默认检查 360px 与 390px
#   bash scripts/check-overflow.sh 375 414                          # 自定义宽度
#
# 依赖：Google Chrome（可用 CHROME 环境变量指定可执行文件路径）、python3。
# 原理：无头 Chrome 的最小窗口约 500px，直接按 390px 截图不可信。这里在同源页面里用指定宽度的 iframe
#      逐个加载 out/ 下的页面，测量 documentElement.scrollWidth；定位元凶时排除被 overflow 容器裁剪的元素
#      （代码块、表格滚动容器），只报告真正撑宽页面的元素。
# 退出码：0 = 无溢出；1 = 有溢出；2 = 环境问题。
set -euo pipefail

WEB_DIR=$(cd "$(dirname "$0")/.." && pwd)
OUT="$WEB_DIR/out"
CHROME=${CHROME:-"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"}
PORT=${PORT:-4173}
WIDTHS=${*:-"360 390"}

[[ -d $OUT ]] || { echo "未找到 $OUT，请先运行 pnpm build" >&2; exit 2; }
[[ -x $CHROME ]] || { echo "未找到 Chrome：$CHROME（可设置 CHROME 环境变量）" >&2; exit 2; }

PAGES=$(cd "$OUT" && find . -name '*.html' ! -name '__*' ! -path './_not-found*' | sed 's#^\.##' | sort | python3 -c 'import sys,json; print(json.dumps([l.strip() for l in sys.stdin if l.strip()]))')
WIDTHS_JSON=$(python3 -c 'import sys,json; print(json.dumps([int(w) for w in sys.argv[1:]]))' $WIDTHS)
MEASURE="$OUT/__measure.html"

cat > "$MEASURE" <<EOF
<!doctype html><meta charset="utf-8"><body><pre id="out">pending</pre><script>
const pages = $PAGES, widths = $WIDTHS_JSON;
const jobs = pages.flatMap(p => widths.map(w => [p, w])); const results = [];
const clipped = (e, win) => { for (let a = e.parentElement; a; a = a.parentElement) {
  if (a === win.document.documentElement || a === win.document.body) return false;
  if (win.getComputedStyle(a).overflowX !== 'visible') return true; } return false; };
function run(k) {
  if (k >= jobs.length) { document.getElementById('out').textContent =
    (results.join('\n') || 'NO OVERFLOW') + '\nchecked ' + pages.length + ' pages x ' + widths.length + ' widths'; return; }
  const [p, w] = jobs[k]; const f = document.createElement('iframe');
  f.style.cssText = 'width:' + w + 'px;height:700px;border:0'; f.src = p;
  f.onload = () => setTimeout(() => {
    const win = f.contentWindow, d = f.contentDocument, sw = d.documentElement.scrollWidth;
    if (sw > w) {
      const culprits = [...d.querySelectorAll('body *')]
        .filter(e => e.getBoundingClientRect().right > w + 1 && !clipped(e, win))
        .filter(e => ![...e.children].some(c => c.getBoundingClientRect().right > w + 1 && !clipped(c, win)))
        .slice(0, 2).map(e => e.tagName.toLowerCase() + ' "' + (e.textContent || '').trim().slice(0, 40) + '"');
      results.push('OVERFLOW ' + p + ' @' + w + 'px: scrollWidth=' + sw + ' <- ' + culprits.join(' | '));
    }
    f.remove(); run(k + 1);
  }, 250);
  document.body.appendChild(f);
}
run(0);
</script></body>
EOF

cleanup() { rm -f "$MEASURE"; [[ -n ${SERVER_PID:-} ]] && kill "$SERVER_PID" 2>/dev/null || true; }
trap cleanup EXIT
python3 -m http.server "$PORT" --bind 127.0.0.1 --directory "$OUT" > /dev/null 2>&1 &
SERVER_PID=$!
sleep 1

BUDGET=$(( $(python3 -c "import json; print(len(json.loads('$WIDTHS_JSON')))") * $(python3 -c "import json,sys; print(len(json.loads(sys.argv[1])))" "$PAGES") * 1500 + 10000 ))
RESULT=$("$CHROME" --headless=new --disable-gpu --window-size=1200,900 --virtual-time-budget="$BUDGET" \
  --dump-dom "http://127.0.0.1:$PORT/__measure.html" 2> /dev/null \
  | python3 -c 'import sys,re,html; m=re.search(r"<pre id=\"out\">(.*?)</pre>", sys.stdin.read(), re.S); print(html.unescape(m.group(1)) if m else "MEASURE FAILED")')

echo "$RESULT"
[[ $RESULT == *"NO OVERFLOW"* ]]
