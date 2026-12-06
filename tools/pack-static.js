"use strict";
/* =========================================================================
   打包「静态站」：给作品广场用的体验链接
   ------------------------------------------------------------------
   为什么单独做一份：
     作品广场只需要一个「随时能打开的链接」，评审在 12.7–12.19 之间会随时点开。
     静态托管（Vercel / Netlify / Cloudflare Pages）拖一下就上线，永久在线、不需要服务器。

   代价：
     · 点赞 / 评论 / 分享 退化为本地存储（每个浏览器各算各的）
     · 后台 admin.html 不在这里（它要 Node 服务），路演时在本机开
   前端已内建降级：/api/social 取不到 → 自动切本地模式，不会白屏。

   产出：dist/知味-静态站/
        index.html
        assets/*（data-prod.js / app.js / lexicon.js / styles.css 等）
        README-部署说明.txt
   ========================================================================= */
const fs = require("fs");
const path = require("path");

const SRC = "D:/黑客松/zhiwei-demo";
const OUT = "D:/黑客松/dist/知味-静态站";

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, "assets"), { recursive: true });

/* 1) index.html：只改一处 —— 后台链接在静态站上会 404，换成说明 */
let html = fs.readFileSync(path.join(SRC, "index.html"), "utf8");
html = html.replace(
  '<a href="admin.html" style="color:var(--muted);text-decoration:none;border-bottom:1px dashed var(--line)">内容后台</a>',
  '<span title="内容治理后台需在演示机本地运行（含 AI 抽取与人工复检）" ' +
  'style="color:var(--muted);border-bottom:1px dashed var(--line);cursor:help">内容后台（路演现场演示）</span>'
);
fs.writeFileSync(path.join(OUT, "index.html"), html, "utf8");

/* 2) assets：只带前台用得到的，不带 data-admin.js（后台专用） */
const skip = /data-admin\.js$/;
let n = 0, bytes = 0;
fs.readdirSync(path.join(SRC, "assets")).forEach((f) => {
  if (skip.test(f)) return;
  const from = path.join(SRC, "assets", f);
  if (fs.statSync(from).isDirectory()) return;
  fs.copyFileSync(from, path.join(OUT, "assets", f));
  n++; bytes += fs.statSync(from).size;
});

/* 3) 部署说明（放在站长看得到的地方） */
fs.writeFileSync(path.join(OUT, "README-部署说明.txt"), [
  "知味 ZhiWei · 静态站（作品广场体验链接用）",
  "",
  "这个文件夹是纯静态的，任何静态托管都能直接跑：",
  "",
  "【Vercel】vercel.com → Add New → Project → Deploy 时选 Upload（或直接把这个文件夹拖进浏览器）",
  "【Netlify】app.netlify.com/drop → 把整个文件夹拖进去 → 立刻得到一个 https 链接",
  "【Cloudflare Pages】dash.cloudflare.com → Workers & Pages → Create → Pages → Upload assets",
  "【GitHub Pages】把这个文件夹推到仓库 → Settings → Pages → 选分支根目录",
  "",
  "特点：",
  "· 打开就能用：症状/状态输入、地区切换、饮食过滤、热榜、中英切换、打印",
  "· 点赞/评论/分享 走浏览器本地存储（每人各算各的，不会串数据）",
  "· 不需要任何服务器、不会因为演示机关机而失效",
  "",
  "注意：内容后台（AI 抽取 + 人工复检 + 签字）需要 Node 服务，",
  "      不在这个静态站里。路演时在演示机上双击「启动后台.bat」现场演示。",
  ""
].join("\r\n"), "utf8");

console.log("");
console.log("  知味 · 静态站打包完成");
console.log("");
console.log("  输出：" + path.relative("D:/黑客松", OUT));
console.log("  文件：" + (n + 2) + " 个   " + (bytes / 1048576).toFixed(2) + " MB（assets " + n + " 个）");
console.log("");
