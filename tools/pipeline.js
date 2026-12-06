/* =========================================================================
   知味 ZhiWei · 一条命令重算全库
   ------------------------------------------------------------------
   顺序很重要，不能乱：
     1. build-dict      从 data.js + 知乎检索结果编译候选字典（**会覆盖上一次的合并**）
     2. merge           合并真正重复的条目（必须在 build-dict 之后）
     3. audit-sources   来源级审计（六项 + 可选存活复核）
     4. audit           方案级六项抽检
     5. promote         发布到生产库（**需要 --by 署名**，没署名就跳过）
     6. build-web-data  编译成前台可读的 data-prod.js
     7. daily           重算审查队列

   跑法：
     node tools/pipeline.js                          # 只算不发布
     node tools/pipeline.js --by "乐子"               # 一路算完并发布
     node tools/pipeline.js --by "乐子" --live        # 额外做来源存活复核（要 Secret）
   ========================================================================= */
"use strict";

const path = require("path");
const fs = require("fs");
const { execFileSync } = require("child_process");
const store = require("../lib/store");

const ROOT = path.resolve(__dirname, "..");
const NODE = process.execPath;

const argv = process.argv.slice(2);
const flag = (n, d) => { const i = argv.indexOf("--" + n); return i > -1 ? (argv[i + 1] || true) : d; };
const BY = flag("by", "");
const DRY = argv.indexOf("--dry-run") !== -1;

/* 存活复核默认开：只要有 Secret 就去知乎复查原帖还在不在。
   代价是每次多花 ~40 次搜索额度（每天 5000），但这是「上知乎复查」的本意。 */
const HAS_SECRET = (() => {
  const env = path.join(ROOT, "probe", ".env");
  if (!fs.existsSync(env)) return !!process.env.ZHIHU_ACCESS_SECRET;
  const txt = fs.readFileSync(env, "utf8");
  return /ZHIHU_ACCESS_SECRET=\S{10,}/.test(txt) || !!process.env.ZHIHU_ACCESS_SECRET;
})();
const LIVE = argv.indexOf("--no-live") === -1 && HAS_SECRET;

/* 注意：stdio 用 "ignore"，受限环境下 pipe 会被拦，而且每步自己的输出都会落盘 */
function run(label, script, args) {
  const t0 = Date.now();
  process.stdout.write("  ▸ " + label + " … ");
  try {
    execFileSync(NODE, [path.join(ROOT, script)].concat(args || []), {
      cwd: ROOT, stdio: "ignore", timeout: 300000
    });
    const ms = Date.now() - t0;
    console.log("✓ " + (ms / 1000).toFixed(1) + "s");
    return { label, ok: true, ms };
  } catch (e) {
    const ms = Date.now() - t0;
    console.log("✗ " + (ms / 1000).toFixed(1) + "s  " + String(e.message || e).slice(0, 80));
    return { label, ok: false, ms, error: String(e.message || e) };
  }
}

console.log("");
console.log("  知味 · 重算全库  " + new Date().toISOString().slice(0, 16).replace("T", " "));
console.log("  " + (DRY ? "dry-run：只打印步骤" : (BY ? "发布人：" + BY : "不发布（没给 --by）")) +
  "　存活复核：" + (LIVE ? "开（复查原帖是否还在）" : "关（--no-live 或没有 Secret）"));
console.log("");

if (DRY) {
  ["build-dict", "merge", "audit-sources" + (LIVE ? " --check-live" : ""), "audit",
    BY ? 'promote --by "' + BY + '"' : "（跳过 promote）", "build-web-data", "daily --no-check"]
    .forEach((s) => console.log("  ▸ " + s));
  console.log("");
  process.exit(0);
}

const steps = [];

/* 1. 自动修正候选（必须在 build-dict 之前：build-dict 读 .fixed.json） */
steps.push(run("autofix 自动修正候选", "tools/autofix.js"));

/* 2. 编译候选字典 */
steps.push(run("build-dict 编译候选字典", "tools/build-dict.js"));

/* 2. 合并（必须在 1 之后：1 会覆盖合并结果） */
if (steps[0].ok) steps.push(run("merge 合并重复条目", "tools/merge.js"));

/* 3. 来源级审计 */
steps.push(run("audit-sources 来源级审计", "tools/audit-sources.js", LIVE ? ["--check-live"] : []));

/* 4. 方案级抽检 */
steps.push(run("audit 方案六项抽检", "tools/audit.js"));

/* 5. AI 复核（只判新增/变更的；结论 fail 的会被 promote 拦下） */
steps.push(run("ai-audit AI 复核", "tools/ai-audit.js"));

/* 6. AI 自动返修（判不过的先让 AI 改一版） */
steps.push(run("ai-repair AI 自动返修", "tools/ai-repair.js", ["--limit", "8"]));

/* 7. 第二遍：应用返修稿 → 重抽检 → 重判（返修过的内容指纹变了，缓存会自动失效） */
const repairDir = path.join(ROOT, "data", "repairs");
const hasRepairs = (() => { try { return fs.readdirSync(repairDir).filter((f) => f.endsWith(".json")).length > 0; } catch (e) { return false; } })();
if (hasRepairs) {
  steps.push(run("build-dict 应用返修稿", "tools/build-dict.js"));
  steps.push(run("audit 重抽检（返修后）", "tools/audit.js"));
  steps.push(run("ai-audit 重判（返修后）", "tools/ai-audit.js"));
}

/* 8. 发布（需要署名；这是唯一让内容对外的动作） */
if (BY) {
  steps.push(run("promote 发布到生产库", "tools/promote.js", ["--by", String(BY), "--verdict", "pass,review"]));
} else {
  console.log("  ▸ promote 跳过（没给 --by，发布必须人签字）");
}

/* 6. 编译前台数据 */
if (steps.filter((s) => s.label.indexOf("promote") === 0)[0]) {
  steps.push(run("build-web-data 编译前台数据", "tools/build-web-data.js"));

/* 前端冒烟：用假 DOM 真跑一遍 app.js，专抓「语法合法但运行时炸」的错。
   这一格是加出来的——之前删旧代码把 RED_FLAGS 定义删掉了，语法检查查不出来，
   是用户点按钮时才炸的。这格跑通，说明前台的加载与点击路径是活的。 */
steps.push(run("browser-smoke 前端冒烟", "tools/browser-smoke.js"));
steps.push(run("i18n-check 中英文案一致", "tools/i18n-check.js"));
} else {
  console.log("  ▸ build-web-data 跳过（生产库没更新）");
}

/* 7. 重算审查队列 */
steps.push(run("daily 重算审查队列", "jobs/daily.js", ["--no-check"]));

/* ------------------------------------------------------------------ 汇总 */
const failed = steps.filter((s) => !s.ok);
const report = {
  at: new Date().toISOString(),
  by: BY || null,
  live: LIVE,
  steps,
  ok: failed.length === 0
};
store.writeJson(path.join(ROOT, "data", "pipeline-last.json"), report);

/* 关键数字 */
const audit = store.readJson(path.join(ROOT, "data", "audit", "index.json"), null);
const srcIdx = store.readJson(path.join(ROOT, "data", "audit", "sources", "index.json"), null);
const manifest = store.readJson(path.join(ROOT, "dict", "production", "_manifest.json"), null);
const queue = store.readJson(path.join(ROOT, "data", "review-queue.json"), { items: [] });

console.log("");
console.log("  ── 结果 ──");
if (audit) console.log("  方案抽检：" + (audit.counts.pass || 0) + " 通过 / " + (audit.counts.review || 0) +
  " 待看 / " + (audit.counts.fail || 0) + " 不通过（共 " + audit.total + "）");
if (srcIdx) console.log("  来源审计：可引用 " + ((srcIdx.counts && srcIdx.counts.pass) || 0) +
  " / 不可引用 " + ((srcIdx.counts && srcIdx.counts.fail) || 0));
if (manifest) console.log("  生产库：" + manifest.counts.plans + " 方案 / " + manifest.counts.symptoms +
  " 证型 / " + manifest.counts.sources + " 来源（" + manifest.promoted_by + "）");
console.log("  待审队列：" + (queue.items || []).filter((x) => x.status === "pending").length + " 条");
console.log("");
if (failed.length) {
  console.log("  ✗ 有 " + failed.length + " 步失败：" + failed.map((f) => f.label).join("、"));
  console.log("");
  process.exit(1);
}
console.log("  ✓ 全部完成。前台刷新即可看到最新数据。");
console.log("");
