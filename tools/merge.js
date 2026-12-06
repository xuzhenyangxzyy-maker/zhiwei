/* =========================================================================
   知味 ZhiWei · 合并（第 2 步）
   ------------------------------------------------------------------
   只合并「确实是同一个东西」，不合并「看起来像」：
     ✅ 自动合并：标题完全相同（同一道菜被复制成两条）
     ✅ 自动合并：来源 URL 完全相同（同一篇被检索两次）
     ❌ 不合并：只是食材重合度高（例如「红糖姜茶」vs「姜枣茶」、「银耳雪梨百合羹」vs「枸杞雪梨汤」）
        —— 食材重合不代表同一个方，误合并会丢内容

   合并方式：不是删掉一条，而是
     主记录保留全部内容；被合并的那条改成「别名」，字段从主记录继承，但保留自己的证型归属。
     这样每个证型都还有方子，而内容只有一份真相。

   跑法： node tools/merge.js
        node tools/merge.js --dry-run
   ========================================================================= */
"use strict";

const fs = require("fs");
const path = require("path");
const store = require("../lib/store");
const dedupe = require("../lib/dedupe");

const ROOT = path.resolve(__dirname, "..");
const P = {
  dir: path.join(ROOT, "dict"),
  plans: path.join(ROOT, "dict", "plans.json"),
  sources: path.join(ROOT, "dict", "sources.json"),
  srcAudit: path.join(ROOT, "data", "audit", "sources", "index.json"),
  log: path.join(ROOT, "data", "merge-log.jsonl"),
  snapshots: path.join(ROOT, "data", "snapshots"),
  reports: path.join(ROOT, "reports")
};

const argv = process.argv.slice(2);
const DRY = argv.indexOf("--dry-run") !== -1;

const planDoc = store.readJson(P.plans, null);
if (!planDoc) { console.error("\n  找不到 dict/plans.json，先跑 tools/build-dict.js\n"); process.exit(1); }
const plans = planDoc.items || [];
const srcDoc = store.readJson(P.sources, { legacy: [] });
const citable = new Set(((store.readJson(P.srcAudit, {}) || {}).citable) || []);

/* ------------------------------------------------------------------ 保留哪条 */
function richness(p) {
  const steps = (p.steps_zh || []).length;
  const caut = (p.cautions_zh || []).length;
  const items = (p.items || []).length;
  const why = (p.why_zh || "").length;
  const cites = (p.source_ids || []).concat(p.zhihu_source_ids || []).filter((id) => citable.has(id)).length;
  /* 完整度优先，其次看有没有可引用来源 */
  return steps * 3 + caut * 2 + items + Math.min(why, 80) / 20 + cites * 4;
}

/* 把主记录的内容搬到别名上（保留别名自己的 id / 证型） */
function inherit(primary, alias) {
  const out = JSON.parse(JSON.stringify(primary));
  out.id = alias.id;
  out.symptom_id = alias.symptom_id;
  out.alias_of = primary.id;
  out.merged_at = new Date().toISOString();
  /* 来源取并集 */
  out.source_ids = Array.from(new Set((primary.source_ids || []).concat(alias.source_ids || [])));
  out.zhihu_source_ids = Array.from(new Set((primary.zhihu_source_ids || []).concat(alias.zhihu_source_ids || [])));
  out.legacy_source_ids = Array.from(new Set((primary.legacy_source_ids || []).concat(alias.legacy_source_ids || [])));
  return out;
}

/* ------------------------------------------------------------------ 方案层 */
const byTitle = {};
plans.filter((p) => !p.alias_of).forEach((p) => {
  const k = dedupe.norm(p.title_zh);
  (byTitle[k] = byTitle[k] || []).push(p);
});

const mergeActions = [];
const nextPlans = plans.map((p) => p);      /* 就地替换 */
const mergeMap = {};

Object.keys(byTitle).forEach((k) => {
  const group = byTitle[k];
  if (group.length < 2) return;

  /* 保留分数最高的 */
  const sorted = group.slice().sort((a, b) => richness(b) - richness(a));
  const primary = sorted[0];
  const others = sorted.slice(1);

  others.forEach((o) => {
    const idx = nextPlans.findIndex((x) => x.id === o.id);
    if (idx === -1) return;
    nextPlans[idx] = inherit(primary, o);
    mergeMap[o.id] = { merged_into: primary.id, type: "plan", reason: "标题完全相同", at: new Date().toISOString() };
    mergeActions.push({
      type: "plan",
      primary: { id: primary.id, title: primary.title_zh, symptom: primary.symptom_id, score: Number(richness(primary).toFixed(1)) },
      merged: { id: o.id, title: o.title_zh, symptom: o.symptom_id, score: Number(richness(o).toFixed(1)) },
      reason: "标题完全相同，内容保留一份，两个证型都还能调用"
    });
  });
});

/* ------------------------------------------------------------------ 来源层 */
/* 注意：分组键必须用「完整 URL」。
   曾经用 url.split("?")[0] 做键，结果 10 条 zhihu.com/search 占位链接全被当成同一篇，
   s2–s10 被误合并进 s1 —— 这是个会毁库的错误，别改回去。 */
const byUrl = {};
(srcDoc.legacy || []).forEach((s) => {
  const u = String(s.url || "").trim();
  if (!u) return;
  (byUrl[u] = byUrl[u] || []).push(s);
});

const nextSources = (srcDoc.legacy || []).map((s) => s);
Object.keys(byUrl).forEach((u) => {
  const group = byUrl[u];
  if (group.length < 2) return;
  /* 保留 id 最小（最早）那条 */
  const sorted = group.slice().sort((a, b) => String(a.id).localeCompare(String(b.id)));
  const primary = sorted[0];
  sorted.slice(1).forEach((o) => {
    const idx = nextSources.findIndex((x) => x.id === o.id);
    if (idx > -1) nextSources[idx] = Object.assign({}, o, { alias_of: primary.id });
    mergeMap[o.id] = { merged_into: primary.id, type: "source", reason: "URL 完全相同", at: new Date().toISOString() };
    mergeActions.push({
      type: "source",
      primary: { id: primary.id, title: primary.title_zh },
      merged: { id: o.id, title: o.title_zh },
      reason: "URL 完全相同（同一篇被检索两次）"
    });
  });
});

/* ------------------------------------------------------------------ 明确「不合并」的 */
const suggestions = dedupe.findDuplicates(plans.filter((p) => !p.alias_of))
  .filter((d) => d.title_sim < 0.9)   /* 标题不同的，一律不自动合并 */
  .map((d) => ({
    a: { id: d.a.id, title: d.a.title, symptom: d.a.symptom },
    b: { id: d.b.id, title: d.b.title, symptom: d.b.symptom },
    title_sim: d.title_sim, food_sim: d.food_sim,
    decision: "不合并",
    why: "标题不同（" + d.title_sim + "），只是食材重合度高（" + d.food_sim + "）——「" +
      d.a.title + "」和「" + d.b.title + "」是不同的方子，合并会丢内容"
  }));

/* ------------------------------------------------------------------ 落盘 */
const now = new Date();
const stamp = now.getFullYear() + String(now.getMonth() + 1).padStart(2, "0") + String(now.getDate()).padStart(2, "0");

if (!DRY && mergeActions.length) {
  /* 快照 */
  store.writeJson(path.join(P.snapshots, stamp + "-premerge-plans.json"), planDoc);
  store.writeJson(path.join(P.snapshots, stamp + "-premerge-sources.json"), srcDoc);

  store.writeJson(P.plans, { _schema: "v1", _count: nextPlans.length, _merged_at: now.toISOString(), items: nextPlans });
  store.writeJson(P.sources, Object.assign({}, srcDoc, { legacy: nextSources, _merged_at: now.toISOString() }));

  mergeActions.forEach((a) => store.appendAudit(P.log, Object.assign({ job: "merge", stamp }, a)));
}

/* ------------------------------------------------------------------ 报告 */
const md = [];
md.push("# 合并报告 " + stamp + "\n");
md.push("> `node tools/merge.js` 生成" + (DRY ? "（**dry-run 未写入**）" : "") + "\n");
md.push("## 原则\n");
md.push("只合并「确实同一个东西」，不合并「看起来像」：\n");
md.push("| 情况 | 处理 |\n| --- | --- |");
md.push("| 标题完全相同 | ✅ 合并（内容留一份，两个证型都能调用） |");
md.push("| 来源 URL 完全相同 | ✅ 合并（同一篇被检索两次） |");
md.push("| 只是食材重合度高 | ❌ **不合并**（食材像不等于同一个方，误合并会丢内容） |");
md.push("");

md.push("## 已合并（" + mergeActions.length + " 组）\n");
if (!mergeActions.length) {
  md.push("没有需要合并的。\n");
} else {
  md.push("| 类型 | 保留 | 合并掉 | 理由 |\n| --- | --- | --- | --- |");
  mergeActions.forEach((a) => {
    md.push("| " + (a.type === "plan" ? "方案" : "来源") + " | " +
      (a.primary.title || a.primary.id) + (a.primary.symptom ? "（" + a.primary.symptom + "）" : "") + " | " +
      (a.merged.title || a.merged.id) + (a.merged.symptom ? "（" + a.merged.symptom + "）" : "") + " | " + a.reason + " |");
  });
  md.push("");
}

md.push("## 明确不合并（" + suggestions.length + " 组）\n");
if (!suggestions.length) {
  md.push("无。\n");
} else {
  md.push("| A | B | 标题相似 | 食材重合 | 为什么不动 |\n| --- | --- | --- | --- | --- |");
  suggestions.forEach((s) => {
    md.push("| " + s.a.title + "（" + s.a.symptom + "） | " + s.b.title + "（" + s.b.symptom + "） | " +
      s.title_sim + " | " + s.food_sim + " | " + s.why + " |");
  });
  md.push("");
}

md.push("## 合并后怎么调用\n");
md.push("被合并的方案不是被删掉，而是变成**别名**：`alias_of` 指向主记录，字段继承主记录，但保留自己的证型归属。");
md.push("所以「乏力」和「特禀质」都还能拿到同一个方子，而库里只有一份内容。\n");
md.push("回滚：`data/snapshots/" + stamp + "-premerge-*.json`\n");

if (!DRY) store.writeText(path.join(P.reports, "merge-" + stamp + ".md"), md.join("\n"));

/* ------------------------------------------------------------------ 控制台 */
console.log("");
console.log("  知味 · 合并  " + (DRY ? "【dry-run 未写入】" : "") + now.toISOString().slice(0, 16).replace("T", " "));
console.log("");
console.log("  已合并 " + mergeActions.length + " 组：");
mergeActions.forEach((a) => {
  console.log("    " + (a.type === "plan" ? "[方案]" : "[来源]") + " 保留 " + (a.primary.title || a.primary.id) +
    " ← 合并 " + (a.merged.title || a.merged.id));
});
console.log("");
console.log("  明确不合并 " + suggestions.length + " 组：");
suggestions.forEach((s) => console.log("    " + s.a.title + " ≠ " + s.b.title + "（仅食材重合 " + s.food_sim + "）"));
console.log("");
console.log("  方案 " + plans.length + " 条（其中别名 " + Object.keys(mergeMap).filter((k) => mergeMap[k].type === "plan").length + " 条）");
if (!DRY) {
  console.log("");
  console.log("  输出：dict/plans.json · dict/sources.json（就地合并，已留快照）");
  console.log("        data/merge-log.jsonl   reports/merge-" + stamp + ".md");
}
console.log("");
