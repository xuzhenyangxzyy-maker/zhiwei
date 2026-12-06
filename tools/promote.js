/* =========================================================================
   知味 ZhiWei · 发布到生产库（promote）
   ------------------------------------------------------------------
   规则（不可绕过）：
     1. 只有 AI 六项抽检 verdict = pass 的条目能进
     2. data/restricted.json 里的方案永远不进（药材方）
     3. 审查队列里被 reject 的条目永远不进
     4. 必须署名（--by 名字），不签字不发布
     5. 写之前先快照，可回滚

   跑法：
     node tools/promote.js --by "乐子"            # 发布全部合格条目
     node tools/promote.js --by "乐子" --dry-run  # 只预览，不写
     node tools/promote.js --by "乐子" --only lamb_soup,ginger_tea
     node tools/promote.js --by "乐子" --verdict pass,review   # 连「待看」也一起发（不推荐）
     node tools/promote.js --rollback latest      # 回滚到上一版
   ========================================================================= */
"use strict";

const fs = require("fs");
const path = require("path");
const store = require("../lib/store");
const dataset = require("../lib/dataset");

const ROOT = path.resolve(__dirname, "..");
const P = {
  staging: path.join(ROOT, "dict"),
  prod: path.join(ROOT, "dict", "production"),
  audit: path.join(ROOT, "data", "audit", "index.json"),
  queue: path.join(ROOT, "data", "review-queue.json"),
  restricted: path.join(ROOT, "data", "restricted.json"),
  snapshots: path.join(ROOT, "data", "snapshots", "production"),
  log: path.join(ROOT, "data", "promote-log.jsonl"),
  reports: path.join(ROOT, "reports")
};

const argv = process.argv.slice(2);
const flag = (n, d) => { const i = argv.indexOf("--" + n); return i > -1 ? (argv[i + 1] || true) : d; };
const DRY = argv.indexOf("--dry-run") !== -1;
const BY = flag("by", "");
const ONLY = flag("only", null);
const VERDICTS = String(flag("verdict", "pass")).split(",").map((s) => s.trim()).filter(Boolean);

/* ------------------------------------------------------------------ 回滚 */
if (argv.indexOf("--rollback") !== -1) {
  const target = flag("rollback", "latest");
  const files = fs.existsSync(P.snapshots) ? fs.readdirSync(P.snapshots).filter((f) => f.endsWith(".json")).sort() : [];
  if (!files.length) { console.error("\n  没有可回滚的快照。\n"); process.exit(1); }
  const pick = target === "latest" ? files[files.length - 1] : files.filter((f) => f.indexOf(target) !== -1)[0];
  if (!pick) { console.error("\n  没找到快照：" + target + "\n  现有：" + files.slice(-5).join(", ") + "\n"); process.exit(1); }
  const snap = store.readJson(path.join(P.snapshots, pick), null);
  if (!snap || !snap.files) { console.error("\n  快照格式不对：" + pick + "\n"); process.exit(1); }
  Object.keys(snap.files).forEach((name) => {
    store.writeJson(path.join(P.prod, name), snap.files[name]);
  });
  store.appendAudit(P.log, { job: "promote", action: "rollback", snapshot: pick, by: BY || "未署名" });
  console.log("\n  已回滚到快照 " + pick + "（" + Object.keys(snap.files).length + " 个文件）\n");
  process.exit(0);
}

/* ------------------------------------------------------------------ 前置检查 */
if (!BY) {
  console.error("\n  必须署名： --by \"你的名字\"\n");
  console.error("  原因：发布是唯一让内容对外的动作，必须能追到人。");
  console.error("  预览不上线可以加 --dry-run。\n");
  process.exit(1);
}

const audit = store.readJson(P.audit, null);
if (!audit) {
  console.error("\n  没有 data/audit/index.json。先跑 node tools/audit.js\n");
  process.exit(1);
}

/* 注意：必须从「候选区」读源，不能走 dataset.resolve（那会优先命中生产库，造成自我引用） */
const S = {
  symptoms: store.readJson(path.join(P.staging, "symptoms.json"), { items: [] }),
  plans: store.readJson(path.join(P.staging, "plans.json"), { items: [] }),
  foods: store.readJson(path.join(P.staging, "foods.json"), { items: [] }),
  sources: store.readJson(path.join(P.staging, "sources.json"), { legacy: [] })
};

const restrictedIds = new Set(((store.readJson(P.restricted, { items: [] }).items) || []).map((x) => x.plan_id));

/* 队列里被「驳回」的条目 → 对应方案永远不进生产库
   qid 前缀有几种：chk-<planId>（逐条复检）、ai-<planId>、plan-<planId>
   之前只认 plan-，会出现「人工驳回了 chk-xxx，方案照样发布」—— 真漏洞，已修。 */
const queue = store.readJson(P.queue, { items: [] });
const rejectedPlans = new Set();
const approvedPlans = new Set();
(queue.items || []).forEach((q) => {
  const m = String(q.qid || "").match(/^(?:chk|ai|plan)-(.+)$/);
  if (!m) return;
  if (q.status === "rejected") rejectedPlans.add(m[1]);
  if (q.status === "approved") approvedPlans.add(m[1]);
});

/* AI 复核结论（模型判的内容质量），fail 的也不许发布 */
const aiIdx = store.readJson(path.join(ROOT, "data", "audit", "ai", "index.json"), null);
const aiById = {};
((aiIdx && aiIdx.items) || []).forEach((x) => { aiById[x.plan_id] = x; });

/* ------------------------------------------------------------------ 选条目 */
const byId = {};
(audit.items || []).forEach((x) => { byId[x.plan_id] = x; });

const plansAll = S.plans.items || [];
const decisions = { promote: [], skip: [] };

plansAll.forEach((p) => {
  /* 别名方案（合并后的副本）沿用主记录的审计结论 */
  const a = byId[p.id] || (p.alias_of ? byId[p.alias_of] : null);
  const reasons = [];

  if (restrictedIds.has(p.id)) reasons.push("已按合规下架（药材）");
  if (rejectedPlans.has(p.id)) reasons.push("审查队列已驳回");
  const ai = aiById[p.id];
  if (ai && ai.verdict === "fail") {
    /* AI 判 fail 默认拦下；但人工在审查队列里「通过」这一条，就等于放行 */
    const override = (queue.items || []).filter((q) => (q.qid === "ai-" + p.id || q.qid === "chk-" + p.id) && q.status === "approved")[0];
    if (override) {
      /* 人工已放行，记在案 */
      p.ai_overridden_by = override.decided_by;
    } else {
      reasons.push("AI 复核不通过" + (ai.issues && ai.issues.length ? "（" + ai.issues.map((i) => (typeof i === "string" ? i : i.type)).join("/") + "）" : "") +
        "，待人工在审查队列放行");
    }
  }
  if (!a) reasons.push("没有抽检记录（先跑 audit）");
  else if (VERDICTS.indexOf(a.verdict) === -1) reasons.push("抽检结论为 " + a.verdict + "（不在 " + VERDICTS.join("/") + " 白名单）");
  if (ONLY && String(ONLY).split(",").indexOf(p.id) === -1) reasons.push("未被 --only 选中");

  if (reasons.length) decisions.skip.push({ id: p.id, title: p.title_zh, reasons });
  else decisions.promote.push({ plan: p, audit: a });
});

/* ------------------------------------------------------------------ 组装生产库 */
const now = new Date();
const stamp = now.getFullYear() + String(now.getMonth() + 1).padStart(2, "0") + String(now.getDate()).padStart(2, "0");
const promotedIds = new Set(decisions.promote.map((x) => x.plan.id));

const prodPlans = decisions.promote.map((x) => Object.assign({}, x.plan, {
  promoted_at: now.toISOString(),
  promoted_by: BY,
  audit_score: x.audit.score,
  audit_verdict: x.audit.verdict,
  rules_version: x.audit.rules_version || "v1"
}));

const usedSymptom = new Set(prodPlans.map((p) => p.symptom_id));
const usedFood = new Set();
prodPlans.forEach((p) => (p.items || []).forEach((i) => usedFood.add(i.food_id)));
const usedSource = new Set();
prodPlans.forEach((p) => (p.source_ids || []).concat(p.zhihu_source_ids || []).forEach((s) => usedSource.add(s)));

/* 证型词表全量保留：如果一个证型的方子全被下架，它的关键词还得在，
   否则用户说「易怒火气大」会被误匹配到别的证型，而且我们没法解释「这一类已下架」。 */
const prodSymptoms = S.symptoms.items || [];
const prodFoods = (S.foods.items || []).filter((f) => usedFood.has(f.id));
const prodSources = { legacy: (S.sources.legacy || []).filter((s) => usedSource.has(s.id)) };

const manifest = {
  _layer: "production",
  promoted_at: now.toISOString(),
  promoted_by: BY,
  rules_version: (audit.rules_version || "v1"),
  audit_generated_at: audit.generated_at,
  verdicts_allowed: VERDICTS,
  counts: {
    plans: prodPlans.length,
    symptoms: prodSymptoms.length,
    foods: prodFoods.length,
    sources: prodSources.legacy.length,
    skipped: decisions.skip.length
  },
  skipped_summary: decisions.skip.reduce((a, x) => {
    const k = x.reasons[0] || "其他";
    a[k] = (a[k] || 0) + 1;
    return a;
  }, {})
};

const FILES = {
  "plans.json": { _schema: "v1", _count: prodPlans.length, items: prodPlans },
  "symptoms.json": { _schema: "v1", _count: prodSymptoms.length, items: prodSymptoms },
  "foods.json": { _schema: "v1", _count: prodFoods.length, items: prodFoods },
  "sources.json": { _schema: "v1", _count: prodSources.legacy.length, legacy: prodSources.legacy },
  "_manifest.json": manifest
};

/* ------------------------------------------------------------------ 落盘 */
if (!DRY) {
  /* ① 先快照当前生产库 */
  if (fs.existsSync(path.join(P.prod, "plans.json"))) {
    const snap = { at: now.toISOString(), by: BY, files: {} };
    Object.keys(FILES).forEach((name) => {
      const cur = store.readJson(path.join(P.prod, name), null);
      if (cur) snap.files[name] = cur;
    });
    store.writeJson(path.join(P.snapshots, stamp + "-" + now.toISOString().slice(11, 19).replace(/:/g, "") + ".json"), snap);
  }

  /* ② 写生产库 */
  Object.keys(FILES).forEach((name) => store.writeJson(path.join(P.prod, name), FILES[name]));

  /* ③ 记日志 */
  store.appendAudit(P.log, {
    job: "promote", action: "publish", by: BY, stamp,
    plans: prodPlans.length, skipped: decisions.skip.length,
    verdicts_allowed: VERDICTS
  });
}

/* ------------------------------------------------------------------ 报告 */
const md = [];
md.push("# 发布记录 " + stamp + "\n");
md.push("> 发布人：**" + BY + "**　|　规则版本：" + (audit.rules_version || "v1") + "　|　" + (DRY ? "**dry-run（未写入）**" : "已写入 `dict/production/`") + "\n");
md.push("## 结果\n");
md.push("| 项 | 数量 |\n| --- | --- |");
md.push("| 进入生产库的方案 | **" + prodPlans.length + "** |");
md.push("| 未通过 / 被排除 | " + decisions.skip.length + " |");
md.push("| 涉及证型 | " + prodSymptoms.length + " |");
md.push("| 涉及食材 | " + prodFoods.length + " |");
md.push("| 涉及来源 | " + prodSources.legacy.length + " |");
md.push("");

if (decisions.skip.length) {
  md.push("## 没进生产库的（" + decisions.skip.length + " 条）\n");
  md.push("| 方案 | 原因 |\n| --- | --- |");
  decisions.skip.slice(0, 40).forEach((x) => md.push("| " + x.title + " | " + x.reasons.join("；") + " |"));
  md.push("");
}

md.push("## 进生产库的（按证型）\n");
const grouped = {};
decisions.promote.forEach((x) => { (grouped[x.plan.symptom_id] = grouped[x.plan.symptom_id] || []).push(x); });
Object.keys(grouped).forEach((sid) => {
  const s = prodSymptoms.filter((x) => x.id === sid)[0];
  md.push("- **" + (s ? s.zh : sid) + "**（" + grouped[sid].length + "）: " +
    grouped[sid].map((x) => x.plan.title_zh + " " + x.audit.score + "分").join("、"));
});
md.push("");
md.push("> 回滚：`node tools/promote.js --rollback latest`\n");

if (!DRY) store.writeText(path.join(P.reports, "promote-" + stamp + ".md"), md.join("\n"));

/* ------------------------------------------------------------------ 控制台 */
console.log("");
console.log("  知味 · 发布到生产库  " + (DRY ? "【dry-run 未写入】" : "") + now.toISOString().slice(0, 16).replace("T", " "));
console.log("  发布人：" + BY + "　规则版本：" + (audit.rules_version || "v1"));
console.log("");
console.log("  ✅ 进入生产库 " + prodPlans.length + " 个方案");
console.log("  ⛔ 排除 " + decisions.skip.length + " 个");
const skipSummary = decisions.skip.reduce((a, x) => {
  const k = x.reasons[0] || "其他";
  a[k] = (a[k] || 0) + 1; return a;
}, {});
Object.keys(skipSummary).forEach((k) => console.log("       " + String(skipSummary[k]).padStart(2) + " 个：" + k));
console.log("");
console.log("  证型 " + prodSymptoms.length + " / 食材 " + prodFoods.length + " / 来源 " + prodSources.legacy.length);
if (!DRY) {
  console.log("");
  console.log("  写入：dict/production/{plans,symptoms,foods,sources,_manifest}.json");
  console.log("  快照：data/snapshots/production/");
  console.log("  报告：reports/promote-" + stamp + ".md");
  console.log("");
  console.log("  现在打开路演台，顶栏徽标应变成「生产库（已审核）」。");
}
console.log("");
