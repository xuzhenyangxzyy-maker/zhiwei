/* =========================================================================
   知味 ZhiWei · 每日增量巡检（第 3 步）
   ------------------------------------------------------------------
   和全量重跑的区别：先算指纹，只处理「新增 / 变更 / 失效」，没变化就明说没变化。
   它**不发布**任何内容 —— 发布必须人签字，定时任务没有这个权力。

   一次运行做五件事：
     1. 算指纹，跟上次比：新增 / 变更 / 删除
     2. 来源存活：检查上次标记失效的，以及新出现的
     3. 有变化才重跑抽检（audit-sources + audit），没变化跳过
     4. 重算审查队列
     5. 写心跳 data/daily-heartbeat.json + 报告 reports/incremental-YYYYMMDD.md

   跑法： node jobs/daily-incremental.js
        node jobs/daily-incremental.js --force    # 无视变化，强制全量重跑
   ========================================================================= */
"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { execFileSync } = require("child_process");
const store = require("../lib/store");

const ROOT = path.resolve(__dirname, "..");
const P = {
  plans: path.join(ROOT, "dict", "plans.json"),
  sources: path.join(ROOT, "dict", "sources.json"),
  fp: path.join(ROOT, "data", "fingerprints.json"),
  heartbeat: path.join(ROOT, "data", "daily-heartbeat.json"),
  auditIdx: path.join(ROOT, "data", "audit", "index.json"),
  srcIdx: path.join(ROOT, "data", "audit", "sources", "index.json"),
  queue: path.join(ROOT, "data", "review-queue.json"),
  reports: path.join(ROOT, "reports"),
  logs: path.join(ROOT, "data", "cron.log")
};

const FORCE = process.argv.indexOf("--force") !== -1;
const NODE = process.execPath;
const now = new Date();
const stamp = now.getFullYear() + String(now.getMonth() + 1).padStart(2, "0") + String(now.getDate()).padStart(2, "0");

function log(line) {
  const s = "[" + now.toISOString() + "] " + line;
  console.log("  " + line);
  store.ensureDir(path.dirname(P.logs));
  fs.appendFileSync(P.logs, s + "\n", "utf8");
}

/* ------------------------------------------------------------------ 指纹 */
/* 只对「内容」取指纹：不动 promoted_* / audit_* 这些运行时字段 */
function planFingerprint(p) {
  const core = {
    t: p.title_zh,
    w: p.why_zh,
    i: (p.items || []).map((x) => x.food_id + "|" + (x.cook_qty || "")),
    s: p.steps_zh || [],
    c: p.cautions_zh || [],
    f: p.freq_zh,
    src: (p.source_ids || []).concat(p.zhihu_source_ids || []).sort()
  };
  return crypto.createHash("sha1").update(JSON.stringify(core)).digest("hex").slice(0, 12);
}

function sourceFingerprint(s) {
  const core = { t: s.title_zh, a: s.author, u: s.url, k: s.kind };
  return crypto.createHash("sha1").update(JSON.stringify(core)).digest("hex").slice(0, 12);
}

/* ------------------------------------------------------------------ 主流程 */
(function main() {
  console.log("");
  console.log("  知味 · 每日增量巡检  " + now.toISOString().slice(0, 16).replace("T", " "));
  console.log(FORCE ? "  （--force：忽略变化，强制重跑）" : "");
  console.log("");

  const planDoc = store.readJson(P.plans, null);
  if (!planDoc) { log("✗ 找不到 dict/plans.json"); process.exit(1); }
  const plans = (planDoc.items || []).filter((p) => !p.alias_of);
  const srcDoc = store.readJson(P.sources, { legacy: [] });
  const sources = srcDoc.legacy || [];

  const prev = store.readJson(P.fp, { plans: {}, sources: {}, updated_at: null });
  const cur = { plans: {}, sources: {}, updated_at: now.toISOString() };

  /* 方案差异 */
  const added = [], changed = [], same = [];
  plans.forEach((p) => {
    const h = planFingerprint(p);
    cur.plans[p.id] = h;
    const old = prev.plans[p.id];
    if (!old) added.push(p); else if (old !== h) changed.push(p); else same.push(p);
  });
  const removed = Object.keys(prev.plans || {}).filter((id) => !cur.plans[id]);

  /* 来源差异 */
  const sAdded = [], sChanged = [], sSame = [];
  sources.forEach((s) => {
    const h = sourceFingerprint(s);
    cur.sources[s.id] = h;
    const old = prev.sources[s.id];
    if (!old) sAdded.push(s); else if (old !== h) sChanged.push(s); else sSame.push(s);
  });
  const sRemoved = Object.keys(prev.sources || {}).filter((id) => !cur.sources[id]);

  log("方案 " + plans.length + "：新增 " + added.length + " / 变更 " + changed.length +
    " / 删除 " + removed.length + " / 无变化 " + same.length);
  log("来源 " + sources.length + "：新增 " + sAdded.length + " / 变更 " + sChanged.length +
    " / 删除 " + sRemoved.length + " / 无变化 " + sSame.length);

  /* 上次的失效来源 */
  const srcIdx = store.readJson(P.srcIdx, null);
  const deadBefore = new Set(((srcIdx && srcIdx.not_citable) || []).map((x) => x.id));
  const deadNow = sources.filter((s) => deadBefore.has(s.id)).map((s) => s.id);

  const hasChange = FORCE || added.length || changed.length || removed.length ||
    sAdded.length || sChanged.length || sRemoved.length;

  /* 有变化才重跑抽检
     注意：必须用 stdio:"ignore" —— 受限环境下 pipe 会被 EPERM 拦住，
     而且这里也不需要子进程输出（各自的报告都会落盘）。 */
  const run = (args, label) => {
    try {
      execFileSync(NODE, args, { cwd: ROOT, stdio: "ignore", timeout: 180000 });
      log("  ✓ " + label + " 完成");
      return true;
    } catch (e) {
      log("  ✗ " + label + " 失败：" + String(e.message || e).slice(0, 120));
      return false;
    }
  };

  let ranAudit = false;
  if (hasChange) {
    log("检测到变化 → 重跑来源审计 + 方案抽检");
    run([path.join(ROOT, "tools", "audit-sources.js")], "来源审计");
    ranAudit = run([path.join(ROOT, "tools", "audit.js")], "方案抽检");
    run([path.join(ROOT, "jobs", "daily.js"), "--no-check"], "审查队列重算");
  } else {
    log("无变化 → 跳过重跑（这就是增量：没变就不算）");
  }

  /* 落盘指纹 + 心跳 */
  store.writeJson(P.fp, cur);

  const auditIdx = store.readJson(P.auditIdx, null);
  const queue = store.readJson(P.queue, { items: [] });
  const pending = (queue.items || []).filter((x) => x.status === "pending").length;
  const heartbeat = {
    last_run: cur.updated_at,
    stamp,
    has_change: !!hasChange,
    ran_audit: ranAudit,
    diff: {
      plans: { total: plans.length, added: added.length, changed: changed.length, removed: removed.length },
      sources: { total: sources.length, added: sAdded.length, changed: sChanged.length, removed: sRemoved.length }
    },
    dead_sources: deadNow,
    audit: auditIdx ? auditIdx.counts : null,
    queue_pending: pending,
    hint: "发布必须人工签字：node tools/promote.js --by \"名字\""
  };
  store.writeJson(P.heartbeat, heartbeat);

  /* 报告 */
  const md = [];
  md.push("# 每日增量巡检 " + stamp + "\n");
  md.push("> `node jobs/daily-incremental.js` 生成。" + (hasChange ? "**检测到变化，已重跑抽检**" : "**无变化，本次跳过重跑**") + "\n");
  md.push("## 差异\n");
  md.push("| 类型 | 总数 | 新增 | 变更 | 删除 |\n| --- | --- | --- | --- | --- |");
  md.push("| 方案 | " + plans.length + " | " + added.length + " | " + changed.length + " | " + removed.length + " |");
  md.push("| 来源 | " + sources.length + " | " + sAdded.length + " | " + sChanged.length + " | " + sRemoved.length + " |");
  md.push("");

  if (added.length) {
    md.push("### 新增方案（" + added.length + "）\n");
    added.forEach((p) => md.push("- " + p.title_zh + "（" + p.symptom_id + "）"));
    md.push("");
  }
  if (changed.length) {
    md.push("### 内容变更（" + changed.length + "）\n");
    changed.forEach((p) => md.push("- " + p.title_zh + "（" + p.id + "）"));
    md.push("");
  }
  if (removed.length) {
    md.push("### 已删除（" + removed.length + "）\n");
    removed.forEach((id) => md.push("- " + id));
    md.push("");
  }
  if (deadNow.length) {
    md.push("### 失效来源（" + deadNow.length + "）\n");
    deadNow.forEach((id) => md.push("- " + id + "（不可引用，已从方案依据中剔除）"));
    md.push("");
  }

  md.push("## 状态\n");
  md.push("| 项 | 值 |\n| --- | --- |");
  md.push("| 方案抽检 | " + (heartbeat.audit ? (heartbeat.audit.pass + " 通过 / " + heartbeat.audit.review + " 待看 / " + heartbeat.audit.fail + " 不通过") : "未跑") + " |");
  md.push("| 待审条目 | " + pending + " |");
  md.push("| 本次是否重跑抽检 | " + (ranAudit ? "是" : "否") + " |");
  md.push("");
  md.push("> **定时任务不发布任何内容。** 发布要人签字：`node tools/promote.js --by \"名字\"`\n");

  store.writeText(path.join(P.reports, "incremental-" + stamp + ".md"), md.join("\n"));

  console.log("");
  console.log("  心跳已写：data/daily-heartbeat.json");
  console.log("  报告：reports/incremental-" + stamp + ".md");
  console.log("  下次运行：明天 08:00（需先安装定时任务）");
  console.log("");
  process.exit(0);
})();
