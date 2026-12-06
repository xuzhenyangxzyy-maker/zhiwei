/* =========================================================================
   知味 ZhiWei · 打包路演包
   ------------------------------------------------------------------
   产出一个双击就能跑的目录：dist/知味路演包/
     启动前台.bat  → 起服务并打开 index.html
     启动后台.bat  → 起服务并打开 admin.html
     停止.bat      → 关掉服务
     说明.md       → 怎么用、演示脚本、已知边界

   为什么要打包整个结构而不是只打 zhiwei-demo：
     admin.html 的接口要读 data/（审查队列、抽检结果）和 dict/（生产库），
     server.js 用 path.resolve(__dirname, "..") 找这些目录。所以包里必须
     保持 zhiwei-demo/ 在根下一层，其余目录与它并列。

   跑法： node tools/pack-demo.js
        node tools/pack-demo.js --with-node   连 node.exe 一起打（+89MB，但零依赖）
   ========================================================================= */
"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const LIGHT = process.argv.indexOf("--light") !== -1;
const OUT = path.join(ROOT, "dist", LIGHT ? "知味路演包-轻量" : "知味路演包");
const WITH_NODE = !LIGHT && process.argv.indexOf("--with-node") !== -1;
const NODE_EXE = process.execPath;

/* ------------------------------------------------------------------ 要带的东西 */
const DIRS = [
  "zhiwei-demo",          /* 前台 + 后台 + 数据 */
  "lib",                  /* 仓库级库（server 会 require） */
  "tools",                /* 后台接口会 require autofix / extract */
  "jobs",                 /* 每日巡检，后台按钮会调 */
  "probe"                 /* 只有 .env 被我读，密钥不进包 —— 见下方过滤 */
];
/* dict 全带；data 里快照太大且演示用不到 */
const DATA_SKIP = [/[\\/]snapshots[\\/]/, /[\\/]zhihu-raw[\\/]/, /[\\/]client-log\.jsonl$/];
const PROBE_SKIP = [/[\\/]\.env$/, /[\\/]\.env\..+/];

function walk(src, rel, out, skip) {
  const abs = path.join(src, rel);
  if (!fs.existsSync(abs)) return;
  const st = fs.statSync(abs);
  if (st.isDirectory()) {
    fs.readdirSync(abs).forEach((f) => walk(src, path.join(rel, f), out, skip));
    return;
  }
  const full = path.join(src, rel);
  if ((skip || []).some((re) => re.test(full))) return;
  out.push(rel);
}

function copyList(files, srcRoot) {
  let bytes = 0;
  files.forEach((rel) => {
    const from = path.join(srcRoot, rel);
    const to = path.join(OUT, rel);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(from, to);
    bytes += fs.statSync(from).size;
  });
  return bytes;
}

/* ------------------------------------------------------------------ 主流程 */
(function main() {
  if (fs.existsSync(OUT)) fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });

  let total = 0;
  const manifest = [];

  DIRS.forEach((d) => {
    const files = [];
    const skip = d === "data" ? DATA_SKIP : (d === "probe" ? PROBE_SKIP : null);
    walk(ROOT, d, files, skip);
    const b = copyList(files, ROOT);
    manifest.push({ dir: d, files: files.length, mb: +(b / 1048576).toFixed(2) });
    total += b;
  });

  /* dict 带全（含生产库、候选、来源） */
  const dictFiles = [];
  walk(ROOT, "dict", dictFiles, null);
  const dictBytes = copyList(dictFiles, ROOT);
  manifest.push({ dir: "dict", files: dictFiles.length, mb: +(dictBytes / 1048576).toFixed(2) });
  total += dictBytes;

  /* data 带审计/队列/返修，跳过快照 */
  const dataFiles = [];
  walk(ROOT, "data", dataFiles, DATA_SKIP);
  const dataBytes = copyList(dataFiles, ROOT);
  manifest.push({ dir: "data", files: dataFiles.length, mb: +(dataBytes / 1048576).toFixed(2) });
  total += dataBytes;

  /* node.exe（可选） */
  if (WITH_NODE && fs.existsSync(NODE_EXE)) {
    const to = path.join(OUT, "node.exe");
    fs.copyFileSync(NODE_EXE, to);
    const mb = +(fs.statSync(to).size / 1048576).toFixed(1);
    manifest.push({ dir: "node.exe", files: 1, mb: mb });
    total += fs.statSync(to).size;
  }

  /* ------------------------------------------------------------------ 启动脚本 */
  /* 批处理必须是纯 ASCII：cmd 默认按 GBK 解析，中文会乱码甚至报错 */
  const batRun = (which, port, page) => `@echo off
setlocal
cd /d "%~dp0"
title ZhiWei Demo (port ${port})

set NODEEXE=
if exist "%~dp0node.exe" set NODEEXE=%~dp0node.exe
if "%NODEEXE%"=="" (
  where node >nul 2>nul
  if errorlevel 1 (
    echo.
    echo [ERROR] Node.js not found.
    echo   Either install Node.js ^(https://nodejs.org^)
    echo   or use the package built with --with-node.
    echo.
    pause
    exit /b 1
  )
  set NODEEXE=node
)

echo.
echo   ZhiWei demo starting on http://localhost:${port}/${page}
echo   Keep this window open. Close it to stop the server.
echo.

start "" "http://localhost:${port}/${page}"
"%NODEEXE%" "%~dp0zhiwei-demo\\server.js" --port ${port}
pause
`;

  const bats = [
    ["启动前台.bat", batRun("front", 5174, "index.html")],
    ["启动后台.bat", batRun("admin", 5174, "admin.html")],
    ["前台-仅本机备用.bat", batRun("front2", 5175, "index.html")]
  ];
  bats.forEach(([name, content]) => {
    fs.writeFileSync(path.join(OUT, name), content.replace(/\n/g, "\r\n"), "ascii");
  });

  /* 停止脚本：找占用端口的进程并结束 */
  fs.writeFileSync(path.join(OUT, "停止服务.bat"), [
    "@echo off",
    "setlocal",
    "title Stop ZhiWei Demo",
    "for /f \"tokens=5\" %%a in ('netstat -ano ^| findstr :5174 ^| findstr LISTENING') do (",
    "  echo Stopping PID %%a ...",
    "  taskkill /PID %%a /F >nul 2>nul",
    ")",
    "for /f \"tokens=5\" %%a in ('netstat -ano ^| findstr :5175 ^| findstr LISTENING') do (",
    "  taskkill /PID %%a /F >nul 2>nul",
    ")",
    "echo Done.",
    "timeout /t 2 >nul",
    ""
  ].join("\r\n"), "ascii");

  /* ------------------------------------------------------------------ 说明 */
  const counts = (() => {
    try {
      const m = JSON.parse(fs.readFileSync(path.join(ROOT, "dict", "production", "_manifest.json"), "utf8"));
      return m.counts;
    } catch (e) { return null; }
  })();

  const readme = `# 知味 ZhiWei · 路演包

> ⚠ **先解压，再双击 bat。**
> 不要在压缩包里直接双击 index.html —— 那样样式和脚本取不到，页面会是白底裸字。

打开方式：**右键 zip → 全部解压缩 → 进文件夹 → 双击「启动前台.bat」**。
会自己起本地服务并打开浏览器。
关掉那个黑窗口（或双击「停止服务.bat」）就停了服务。

## 三个入口

| 文件 | 用途 |
| --- | --- |
| 启动前台.bat | 打开产品页（给观众/评委看）→ http://localhost:5174/index.html |
| 启动后台.bat | 打开内容后台（演示 AI 抽查 + 人工复检）→ http://localhost:5174/admin.html |
| 停止服务.bat | 关掉占用 5174 / 5175 的进程 |

## 数据现状

${counts ? `生产库：**${counts.plans} 条方案 / ${counts.symptoms} 个证型 / ${counts.sources} 条来源**，全部可溯源。` : "生产库见 dict/production/。"}
每条方案都过了六项规则抽检 + 五项 AI 复核，来源逐条查过存活。

## 演示脚本（2 分钟版）

1. 前台输入：\`每天都很累，爬两层楼就喘，说话都没什么力气\`
   → 应出「气虚质」方向，并显示「我们是怎么理解的」
2. 点勾「素食」→ 结果数变化，并提示「已按素食过滤掉 N 条」
3. 点「其他国家」→ 选「泰国」或「日本」→ 食材替代说法变化
4. 首页下方点「没什么不舒服？看看大家最近在吃什么」→ 热榜
   → 切「英国 / 新加坡 / 日本」看排序不同
   → 点任意一条「看看 →」，会跳到那道方子所属的证型并高亮
5. 切右上角 EN，输入英文：
   \`I'm exhausted every day and get breathless after two flights of stairs.\`
   → 同样出结果，解释全英文

## 后台演示（老师建议的两点）

1. 「AI 抽取」：填主题（如「便秘」）→ 点开始抽取 → 看到抽取结果 + 预检
2. 「人工检查」：点开任一条 → 四个区块：这一条现状 / AI 发现的问题 / AI 改了什么 / 依据链接
   → 可自己改文字和来源 → 填名字 → 通过或驳回
3. 「抽检明细」：逐条列出规则六项 + AI 五项 + 来源存活状态

## 已知边界（被问到就这么说）

- **热榜的点赞/评论是演示数据**（social.json 里带 _seed 标记），真实版本靠线上累积
- 知乎专栏文章**无法用官方接口验存活**，界面上标「无法核验」，需人工点开
- 英文口语层覆盖常见说法，俚语会漏
- 需要联网才能查知乎原帖；断网时页面照常能开（数据是本地编译的）

## 组员怎么试用

### 方式 1：同一个 Wi-Fi（最快，不用配置）

1. 启动服务（双击「启动前台.bat」）
2. 查本机局域网地址：命令行运行 ipconfig，找 IPv4 地址，例如 192.168.1.23
3. 把链接发给组员：\`http://192.168.1.23:5174/index.html?k=口令\`
4. 如果对方打不开，多半是 Windows 防火墙拦了。管理员命令行跑一次：
   New-NetFirewallRule -DisplayName "ZhiWei 5174" -Direction Inbound -Action Allow -Protocol TCP -LocalPort 5174 -Profile Private

### 方式 2：内网穿透（不同网络也能用，免费）

装 cloudflared（https://github.com/cloudflare/cloudflared/releases），然后：

\`\`\`
cloudflared tunnel --url http://localhost:5174
\`\`\`

它会打印一个 https://xxx.trycloudflare.com 的地址，把
https://xxx.trycloudflare.com/index.html?k=口令 发给组员即可。
**关掉命令窗口地址就失效**，适合临时试用。

ngrok 同理：ngrok http 5174。

### 方式 3：部署到公网（长期）

需要一台能跑 Node 的服务器（Railway / Render / Fly / 自己的 VPS）。
把包里除了 node.exe 的目录传上去，启动命令：
\`\`\`
node zhiwei-demo/server.js --port 5174
\`\`\`
环境变量（在平台后台配，别写进代码）：
- DEMO_PASS  访问口令（**必配**，否则接口敞开）
- ZHIHU_ACCESS_SECRET  只有要演示 AI 抽取时才需要

## 口令是怎么保护的

设了 DEMO_PASS 之后，**只保护后台**：

| 访问 | 不带口令 | 带口令 |
| --- | --- | --- |
| 前台 index.html | 正常 | 正常 |
| 前台互动接口（点赞 / 评论 / 分享 / 社交） | 正常 | 正常 |
| 后台 admin.html 与根路径 | 401 提示页 | 正常 |
| 后台接口（审查队列、抽检、AI 抽取、改稿、重编） | 401 | 正常 |
| 静态资源 css/js/data | 放行 | 放行 |

也就是说：**组员拿到链接就能直接看产品、点赞评论，不用口令；只有要进后台改内容才要口令。**

带一次 ?k=口令 之后会写 cookie，之后站内跳转不用每次都带 k。

**没设 DEMO_PASS 时不启用**（本机演示默认就是这样）。
要开的话，在包内建 probe/.env，写一行：
\`\`\`
DEMO_PASS=你自己定的口令
\`\`\`

## 换一台电脑怎么用

| 目标机器 | 用哪个包 | 怎么做 |
| --- | --- | --- |
| Windows（64 位） | 知味路演包（含 node.exe） | 整个文件夹拷过去，双击「启动前台.bat」。不用装任何东西 |
| Windows，只拷了 zip | 同上 | 先解压，再双击 bat |
| macOS / Linux | 知味路演包-轻量 | 先装 Node.js（nodejs.org），再在终端运行：node zhiwei-demo/server.js --port 5174 |
| 场馆电脑 / U 盘 | 知味路演包（含 node.exe） | 拷文件夹即可。注意 U 盘拔掉前先关服务 |

**可能遇到的拦截**：Windows SmartScreen 会提示「未知发布者」，点「更多信息 → 仍要运行」即可（node.exe 没有签名）。

**端口冲突**：如果 5174 被占用，窗口会报 EADDRINUSE，改用「前台-仅本机备用.bat」（5175）。

**换机器后数据是独立的**：点赞/评论写在包内 zhiwei-demo/data/social.json，不会跟着同步。

**后台的「AI 抽取」按钮在别的电脑上会失败**：因为它要用知乎密钥，而密钥没有打进包里。人工检查、抽检明细、榜单这些读本地数据的都能用。

## 技术要求

${WITH_NODE ? "本包已内置 node.exe，**不需要装任何东西**。" : "需要本机装有 Node.js（https://nodejs.org）。若要零依赖版本，请用 \`node tools/pack-demo.js --with-node\` 重新打包。"}
服务只监听本机，不对外提供访问。

---
生成时间：${new Date().toISOString().slice(0, 16).replace("T", " ")}
`;
  fs.writeFileSync(path.join(OUT, "说明.md"), readme, "utf8");

  /* ------------------------------------------------------------------ 报告 */
  const totalMb = (total / 1048576).toFixed(1);
  console.log("");
  console.log("  知味 · 打包路演包");
  console.log("");
  console.log("  输出：" + path.relative(ROOT, OUT));
  manifest.forEach((m) => console.log("    " + m.dir.padEnd(14) + String(m.files).padStart(5) + " 个文件  " + String(m.mb).padStart(6) + " MB"));
  console.log("");
  console.log("  合计 " + totalMb + " MB" + (WITH_NODE ? "（含 node.exe）" : "（不含 node.exe，需本机装 Node）"));
  console.log("");
  console.log("  双击「启动前台.bat」即可运行。");
  console.log("");
})();
