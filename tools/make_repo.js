"use strict";
/* =========================================================================
   组装开源仓库：给作品广场的「代码仓库链接」（选交加分项）
   ------------------------------------------------------------------
   原则：
     · 能把项目跑起来（前端 + 后端 + 数据流水线 + 工具）
     · 不带任何密钥（probe/.env 绝不入库）
     · 不带大二进制（node.exe / 各平台运行时 / dist 压缩包）
     · 不带 8.6MB 的历史快照与原始抓取
   产出：D:\黑客松\repo\zhiwei  （已 git init 并完成首次提交）
   ========================================================================= */
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = "D:/黑客松";
const OUT = path.join(ROOT, "repo", "zhiwei");

const COPY_DIRS = ["zhiwei-demo", "lib", "tools", "jobs", "dict"];
const COPY_FILES = ["README.md"];
const SKIP = [
  /[\\/]node_modules[\\/]/,
  /[\\/]\.env$/,
  /[\\/]\.env\..+/,
  /[\\/]snapshots[\\/]/,
  /[\\/]zhihu-raw[\\/]/,
  /[\\/]client-log\.jsonl$/,
  /[\\/]data-prod\.json$/,
  /[\\/]\.DS_Store$/,
  /[\\/]out[\\/]/
];

function walk(src, rel, out) {
  const abs = path.join(src, rel);
  if (!fs.existsSync(abs)) return;
  if (fs.statSync(abs).isDirectory()) {
    fs.readdirSync(abs).forEach((f) => walk(src, path.join(rel, f), out));
    return;
  }
  if (SKIP.some((re) => re.test(abs))) return;
  out.push(rel);
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

let total = 0, count = 0;
COPY_DIRS.forEach((d) => {
  const files = [];
  walk(ROOT, d, files);
  files.forEach((rel) => {
    const from = path.join(ROOT, rel);
    const to = path.join(OUT, rel);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(from, to);
    total += fs.statSync(from).size;
    count++;
  });
});

/* 精简版 data：只保留审查队列与审计结果，不带快照 */
const dataFiles = [];
walk(ROOT, "data", dataFiles);
dataFiles.forEach((rel) => {
  const from = path.join(ROOT, rel);
  const to = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
  total += fs.statSync(from).size;
  count++;
});

/* docs：只带可公开的方法论文档，不带 PPT/计划书成品 */
fs.mkdirSync(path.join(OUT, "docs"), { recursive: true });
["部署与提交指南.md", "作品广场提交文案.md"].forEach((f) => {
  const from = path.join(ROOT, "docs", f);
  if (fs.existsSync(from)) {
    fs.copyFileSync(from, path.join(OUT, "docs", f));
    total += fs.statSync(from).size;
  }
});

/* .gitignore：守住密钥与产物 */
fs.writeFileSync(path.join(OUT, ".gitignore"), [
  "# 凭证（绝不入库）",
  "probe/.env",
  "probe/.env.*",
  "*.key",
  "",
  "# 产物与二进制",
  "dist/",
  "build/",
  "node.exe",
  "runtime/",
  "*.zip",
  "*.exe",
  "",
  "# 运行时与缓存",
  "node_modules/",
  "data/client-log.jsonl",
  "data/snapshots/",
  "data/zhihu-raw/",
  "",
  "# 系统",
  ".DS_Store",
  "Thumbs.db"
].join("\n"), "utf8");

/* .env.example：让人知道要配什么（不含值） */
fs.mkdirSync(path.join(OUT, "probe"), { recursive: true });
fs.writeFileSync(path.join(OUT, "probe", ".env.example"), [
  "# 复制为 probe/.env 后填写",
  "# 知乎开放平台凭证（developer.zhihu.com）",
  "ZHIHU_ACCESS_SECRET=",
  "",
  "# 直答模型名",
  "ZHIDA_MODEL=zhida-fast-1p5",
  "",
  "# 可选：任意 OpenAI 兼容端点（不填则用知乎直答）",
  "LLM_BASE_URL=",
  "LLM_API_KEY=",
  "LLM_MODEL=",
  "",
  "# 可选：后台演示口令（设了之后后台要 ?k=口令，前台不需要）",
  "DEMO_PASS="
].join("\n"), "utf8");

/* README：仓库首页，评委第一眼看到的就是它 */
const counts = (() => {
  try {
    return JSON.parse(fs.readFileSync(path.join(ROOT, "dict", "production", "_manifest.json"), "utf8")).counts;
  } catch (e) { return null; }
})();

fs.writeFileSync(path.join(OUT, "README.md"), `# 知味 ZhiWei

把知乎上的中医食疗经验，换成海外用户买得到、做得出的做法。

> 知乎黑客松 S3 · 湾区共创季（澳门高校站） · 赛道 AI × 出海 · 团队 五味 Five Flavors

## 这个项目在解决什么

中医食疗出海有三道断层：**看不懂**（术语直译没人懂）、**做不了**（当地买不到药材）、**信不过**（内容碎片化、会编）。

知味把「知乎长文」翻译成「可执行的一餐」：用户说一句自己的状态，系统判断一个饮食方向，
给出用当地超市食材就能做的方子，并把每一条结论回链到知乎原帖。

**AI 在这里不是作者，是编辑**：模型只做抽取与判定，判定不通过时自己改一稿，最后永远由人签字。

## 核心能力

| 能力 | 说明 |
| --- | --- |
| 口语 → 饮食方向 | 46 条中文说法 + 39 条英文说法，含「为什么这么理解」 |
| 本地食材替代 | 52 个在用食材中 31 个有地区替代（北美/欧洲/亚太/日本/中东） |
| 每条可溯源 | 结论附知乎原帖；来源存活用官方接口核验 |
| AI 治理四道闸门 | 规则抽检六项 → AI 复核五项 → AI 返修 → 人工签字 |
| 双语 | 界面与数据全量双语；英文名「人话在前、术语括注」 |
| 覆盖无症状用户 | 按地区分的「大家最近在吃什么」热榜 |

## 数据现状

${counts ? `生产库：**${counts.plans} 条方案 / ${counts.symptoms} 个证型 / ${counts.sources} 条来源**（食材 ${counts.foods} 个）。` : ""}
全部内容过四道闸门，来源审计 63 条（可引用 50 / 不可引用 13）。

## 目录结构

\`\`\`
zhiwei-demo/     前端（纯静态）+ 后台（内容治理）+ server.js（零依赖 Node）
  assets/        app.js（交互）、lexicon.js（口语词表）、data-prod.js（编译后的生产数据）
lib/             仓库级库：知乎接口、抽取、存活核验、评论滤镜、存储
tools/           数据流水线：编译、审核、返修、发布、打包、冒烟测试
jobs/            每日巡检（死链、重复、互动回流）
dict/            数据字典：候选库 dict/*.json、生产库 dict/production/
data/            审查队列、抽检结果、返修记录、来源审计
docs/            方法论文档
\`\`\`

## 本地运行

需要 Node.js 18+（无第三方依赖）。

\`\`\`bash
# 前台（静态，直接开也行）
node zhiwei-demo/server.js --port 5174
# 打开 http://localhost:5174/index.html
\`\`\`

后台（内容治理 / AI 抽取 / 人工复检）：

\`\`\`
http://localhost:5174/admin.html
\`\`\`

## 配置

复制 \`probe/.env.example\` 为 \`probe/.env\` 并填入知乎开放平台凭证。
**凭证不要提交到仓库。**

## 设计取舍

- **不做电商导流**：不加微信、不带货、不做代购。价值在可验证的内容，不在流量变现。
- **不自动删内容**：原帖死链时降级为「待补」并进入人工队列，用户可接受内容更新，不能接受内容悄悄消失。
- **少而可审**：宁可 64 条都过审，也不做「量大但没审」的库。
- **模型可替换**：知乎直答与任意 OpenAI 兼容端点一键切换，避免被单一供应商锁死。

## 合规

只做日常饮食科普与本地化生活工具：**不看病、不开方、不涉医疗**。
红旗症状（发麻、心悸、便血等）直接提示就医；不出现处方、剂量、疗程；中英双语免责声明常驻。

## License

MIT（代码）；\`dict/\` 与 \`data/\` 下的内容为演示语料，引用请保留来源链接。
`, "utf8");

/* git init + 首次提交 */
try {
  const git = (args) => execFileSync("git", args, { cwd: OUT, stdio: "pipe", encoding: "utf8" });
  git(["init", "-q"]);
  git(["config", "user.email", "team@zhiwei.local"]);
  git(["config", "user.name", "ZhiWei Team"]);
  git(["add", "-A"]);
  git(["commit", "-q", "-m", "知味 ZhiWei：中医食疗跨文化适配（知乎黑客松 S3 参赛作品）"]);
  const log = git(["log", "--oneline"]);
  console.log("  git 提交完成：", log.trim());
} catch (e) {
  console.log("  git 初始化失败：", String(e.message).slice(0, 120));
}

console.log("");
console.log("  开源仓库已组装：" + path.relative(ROOT, OUT));
console.log("  文件 " + count + " 个，" + (total / 1048576).toFixed(1) + " MB");
console.log("");
