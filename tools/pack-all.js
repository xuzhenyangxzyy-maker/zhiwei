"use strict";
/* =========================================================================
   知味 · 全平台路演包
   ------------------------------------------------------------------
   一个 zip，Windows / macOS / Linux 都能跑：
     node.exe                   Windows 用
     runtime/node-mac-arm64     Apple Silicon Mac 用
     runtime/node-mac-x64       Intel Mac 用
     runtime/node-linux-x64     Linux 用
     启动前台.bat / 启动后台.bat          Windows 双击
     前台-mac.command / 后台-mac.command  macOS 双击（首次需右键→打开）
     前台-linux.sh / 后台-linux.sh        Linux：bash 前台-linux.sh

   同时写入 probe/.env：
     DEMO_PASS    → 后台要口令，前台不要
     ZHIHU_ACCESS_SECRET → 让组员的后台「AI 抽取」直接能用

   跑法： node tools/pack-all.js
   ========================================================================= */
const fs = require("fs");
const path = require("path");

const ROOT = "D:/黑客松";
const PROFILE = process.argv.indexOf("--extra") !== -1 ? "extra" : (process.argv.indexOf("--main") !== -1 ? "main" : "all");
const OUT = path.join(ROOT, "dist", PROFILE === "extra" ? "知味路演包-补充" : (PROFILE === "main" ? "知味路演包-全平台" : "知味路演包-全平台"));
const RUNTIME = path.join(ROOT, "build", "runtime");

const SKIP_DATA = [/[\\/]snapshots[\\/]/, /[\\/]zhihu-raw[\\/]/, /[\\/]client-log\.jsonl$/];
const SKIP_PROBE = [/[\\/]\.env$/, /[\\/]\.env\..+/];

function walk(src, rel, out, skip) {
  const abs = path.join(src, rel);
  if (!fs.existsSync(abs)) return;
  if (fs.statSync(abs).isDirectory()) {
    fs.readdirSync(abs).forEach((f) => walk(src, path.join(rel, f), out, skip));
    return;
  }
  if ((skip || []).some((re) => re.test(abs))) return;
  out.push(rel);
}

function copy(files, skip) {
  let n = 0;
  files.forEach((rel) => {
    const from = path.join(ROOT, rel);
    const to = path.join(OUT, rel);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(from, to);
    n += fs.statSync(from).size;
  });
  return n;
}

/* ------------------------------------------------------------------ 主体 */
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const DIRS = ["zhiwei-demo", "lib", "tools", "jobs", "probe", "dict"];
let total = 0;
const report = [];
DIRS.forEach((d) => {
  const files = [];
  walk(ROOT, d, files, d === "probe" ? SKIP_PROBE : null);
  const b = copy(files);
  total += b;
  report.push([d, files.length, b]);
});

const dataFiles = [];
walk(ROOT, "data", dataFiles, SKIP_DATA);
const db = copy(dataFiles);
total += db;
report.push(["data", dataFiles.length, db]);

/* ------------------------------------------------------------------ 运行时 */
const RUNTIMES_ALL = [
  ["node-mac-arm64", "mac-arm64"],
  ["node-mac-x64", "mac-x64"],
  ["node-linux-x64", "linux-x64"]
];
const RUNTIMES = PROFILE === "main"
  ? RUNTIMES_ALL.filter(([d]) => d === "node-mac-arm64")
  : (PROFILE === "extra" ? RUNTIMES_ALL.filter(([d]) => d !== "node-mac-arm64") : RUNTIMES_ALL);
const got = [];
RUNTIMES.forEach(([dest, src]) => {
  const from = path.join(RUNTIME, "node-" + src);
  if (!fs.existsSync(from)) return;
  const to = path.join(OUT, "runtime", dest);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
  try { fs.chmodSync(to, 0o755); } catch (e) { }
  total += fs.statSync(to).size;
  got.push(dest);
  report.push(["runtime/" + dest, 1, fs.statSync(to).size]);
});

/* Windows 的 node.exe */
const NODE_EXE = process.execPath;
if (PROFILE !== "extra" && fs.existsSync(NODE_EXE)) {
  const to = path.join(OUT, "node.exe");
  fs.copyFileSync(NODE_EXE, to);
  total += fs.statSync(to).size;
  report.push(["node.exe", 1, fs.statSync(to).size]);
}

/* ------------------------------------------------------------------ 口令 + 密钥 */
const envSrc = fs.readFileSync(path.join(ROOT, "probe", ".env"), "utf8");
const pick = (k) => {
  const m = envSrc.match(new RegExp("^\\s*" + k + "\\s*=\\s*(\\S+)\\s*$", "m"));
  return m ? m[1] : "";
};
const secret = pick("ZHIHU_ACCESS_SECRET");
const model = pick("ZHIDA_MODEL") || "zhida-fast-1p5";
fs.mkdirSync(path.join(OUT, "probe"), { recursive: true });
fs.writeFileSync(path.join(OUT, "probe", ".env"), [
  "# 知味演示包配置",
  "# 前台不需要口令；后台需要 ?k=口令",
  "DEMO_PASS=wuweiteam",
  "",
  "# 让后台的「AI 抽取」能直接调用知乎（组员机器上也能用）",
  secret ? "ZHIHU_ACCESS_SECRET=" + secret : "# ZHIHU_ACCESS_SECRET=（未配置，AI 抽取不可用）",
  "ZHIDA_MODEL=" + model,
  ""
].join("\r\n"), "utf8");

/* ------------------------------------------------------------------ 启动脚本 */
const winBat = (page, port) => `@echo off
setlocal
cd /d "%~dp0"
title ZhiWei ${page} (port ${port})

set NODEEXE=
if exist "%~dp0node.exe" set NODEEXE=%~dp0node.exe
if "%NODEEXE%"=="" (
  where node >nul 2>nul
  if errorlevel 1 (
    echo.
    echo [ERROR] Node.js not found. Use the bundled node.exe or install Node.js.
    echo.
    pause
    exit /b 1
  )
  set NODEEXE=node
)

echo.
echo   ZhiWei starting: http://localhost:${port}/${page}
echo   Keep this window open. Close it to stop.
echo.
start "" "http://localhost:${port}/${page}"
"%NODEEXE%" "%~dp0zhiwei-demo\\server.js" --port ${port}
pause
`;

const shScript = (page, port) => `#!/bin/sh
# 知味演示包 · macOS / Linux 启动脚本
cd "$(dirname "$0")" || exit 1

OS=$(uname -s)
ARCH=$(uname -m)
NODE=""

if [ "$OS" = "Darwin" ]; then
  if [ "$ARCH" = "arm64" ] && [ -x "./runtime/node-mac-arm64" ]; then
    NODE="./runtime/node-mac-arm64"
  elif [ -x "./runtime/node-mac-x64" ]; then
    NODE="./runtime/node-mac-x64"
  fi
elif [ "$OS" = "Linux" ] && [ -x "./runtime/node-linux-x64" ]; then
  NODE="./runtime/node-linux-x64"
fi

if [ -z "$NODE" ]; then
  if command -v node >/dev/null 2>&1; then
    NODE="node"
  else
    echo ""
    echo "  找不到可用的 Node 运行环境。"
    echo "  包内自带的运行时可能不匹配你的系统（$(uname -sm)）。"
    echo "  请安装 Node.js（https://nodejs.org）后重试，或换一台 Windows 电脑。"
    echo ""
    exit 1
  fi
fi

chmod +x "$NODE" 2>/dev/null

echo ""
echo "  ZhiWei 启动中：http://localhost:${port}/${page}"
echo "  这个窗口别关，关掉就停服务。"
echo ""

if [ "$OS" = "Darwin" ]; then
  (sleep 1 && open "http://localhost:${port}/${page}") &
else
  (sleep 1 && xdg-open "http://localhost:${port}/${page}" >/dev/null 2>&1) &
fi

exec "$NODE" "./zhiwei-demo/server.js" --port ${port}
`;

const write = (name, content, ascii) => {
  fs.writeFileSync(path.join(OUT, name), content, ascii ? "ascii" : "utf8");
  try { fs.chmodSync(path.join(OUT, name), 0o755); } catch (e) { }
};

write("启动前台.bat", winBat("index.html", 5174).replace(/\n/g, "\r\n"), true);
write("启动后台.bat", winBat("admin.html", 5174).replace(/\n/g, "\r\n"), true);
write("前台-mac.command", shScript("index.html", 5174).replace(/\n/g, "\n"));
write("后台-mac.command", shScript("admin.html", 5174).replace(/\n/g, "\n"));
write("前台-linux.sh", shScript("index.html", 5174));
write("后台-linux.sh", shScript("admin.html", 5174));
write("停止服务.bat", [
  "@echo off",
  "setlocal",
  "for /f \"tokens=5\" %%a in ('netstat -ano ^| findstr :5174 ^| findstr LISTENING') do taskkill /PID %%a /F >nul 2>nul",
  "echo Stopped.",
  "timeout /t 2 >nul",
  ""
].join("\r\n"), true);

/* ------------------------------------------------------------------ 说明 */
const counts = (() => {
  try {
    return JSON.parse(fs.readFileSync(path.join(ROOT, "dict", "production", "_manifest.json"), "utf8")).counts;
  } catch (e) { return null; }
})();

write("说明.md", `# 知味 ZhiWei · 全平台路演包

**解压后按系统双击对应的启动文件。** 前台不需要口令，后台需要。

## 入口一览

| 你的系统 | 打开前台 | 打开后台 |
| --- | --- | --- |
| Windows | 双击 **启动前台.bat** | 双击 **启动后台.bat** |
| macOS | 双击 **前台-mac.command**（首次右键 → 打开） | 双击 **后台-mac.command** |
| Linux | 终端运行 \`bash 前台-linux.sh\` | 终端运行 \`bash 后台-linux.sh\` |

> ⚠️ 不要在压缩包里直接双击 html —— 先解压，再点启动脚本。

## 链接与口令

- 前台（谁都能看，**不要口令**）：http://localhost:5174/index.html
- 后台（**要口令**）：http://localhost:5174/admin.html?k=wuweiteam

**后台口令：wuweiteam**

带一次口令之后浏览器会记住，后台里点来点去不用再输。

## 后台的「AI 抽取」可以直接用

包里已配置好知乎凭证（\`probe/.env\`），在组员自己的电脑上也能：
1. 打开后台 → 「AI 抽取」tab
2. 填主题（例如「便秘」）→ 点「开始抽取」
3. 约 20 秒出结果，可直接入库为候选草稿

> 这会消耗**演示者的知乎额度**（直答 100 次/天，搜索 5000 次/天）。试用时请别连续刷。

## 数据现状

${counts ? `生产库：**${counts.plans} 条方案 / ${counts.symptoms} 个证型 / ${counts.sources} 条来源**，每条都可点回知乎原帖。` : "见 dict/production/。"}

## 演示脚本（2 分钟）

1. 前台输入：\`每天都很累，爬两层楼就喘，说话都没什么力气\` → 出气虚方向 + 「我们是怎么理解的」
2. 勾「素食」→ 结果变少并提示「已过滤 N 条」
3. 点「其他国家」→ 选「日本」→ 食材替代变日文说法
4. 首页下方「没什么不舒服？看看大家最近在吃什么」→ 切英国/新加坡看排序不同
5. 右上角切 EN，输入英文：\`I'm exhausted every day and get breathless after two flights of stairs.\`

## 已知边界（被问到就这么回答）

- 热榜的点赞/评论是**演示数据**（social.json 带 _seed 标记），真实版本靠线上累积
- 知乎**专栏文章**无法用接口验存活，界面标「无法核验」，需人工点开
- 英文口语层覆盖常见说法，俚语会漏
- 需要联网才能用后台 AI 抽取和点开知乎原帖；前台数据是本地编译的，断网也能看

## 安全提醒

这个包里带着演示者的知乎凭证，**请不要发到公开群或上传公开仓库**。如果包流传出去了，请联系我更换凭证。

---
生成时间：${new Date().toISOString().slice(0, 16).replace("T", " ")}
`, false);

/* ------------------------------------------------------------------ 报告 */
console.log("");
console.log("  知味 · 全平台包");
console.log("");
report.forEach(([name, files, bytes]) => {
  console.log("    " + name.padEnd(22) + String(files).padStart(4) + " 个  " + (bytes / 1048576).toFixed(1).padStart(7) + " MB");
});
console.log("");
console.log("  合计 " + (total / 1048576).toFixed(1) + " MB");
console.log("  平台运行时：" + (got.length ? got.join("、") : "（无，仅 Windows）"));
console.log("  口令：" + (secret ? "已内置知乎凭证，组员可直接用 AI 抽取" : "未内置凭证"));
console.log("");
