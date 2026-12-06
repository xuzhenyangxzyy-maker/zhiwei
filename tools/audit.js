/* =========================================================================
   知味 ZhiWei · AI 六项抽检（一条候选 → 一份体检报告）
   六项：① 可点回原帖 ② 医疗红线 ③ 安全性 ④ 可信度 ⑤ 重复 ⑥ 完整性

   输出：
     data/audit/plans/<planId>.json   每个方案一份，含逐项结论与理由
     data/audit/index.json            汇总 + 待办
     reports/audit-YYYYMMDD.md        给人看的报告

   跑法： node tools/audit.js
        node tools/audit.js --only lamb_soup,ginger_tea
        node tools/audit.js --dry-run
   ========================================================================= */
"use strict";

const fs = require("fs");
const path = require("path");
const store = require("../lib/store");
const dedupe = require("../lib/dedupe");

const ROOT = path.resolve(__dirname, "..");
const P = {
  plans: path.join(ROOT, "dict", "plans.json"),
  foods: path.join(ROOT, "dict", "foods.json"),
  sources: path.join(ROOT, "dict", "sources.json"),
  live: path.join(ROOT, "dict", "sources.live.json"),
  restricted: path.join(ROOT, "data", "restricted.json"),
  outDir: path.join(ROOT, "data", "audit", "plans"),
  index: path.join(ROOT, "data", "audit", "index.json"),
  reports: path.join(ROOT, "reports")
};

const argv = process.argv.slice(2);
const DRY = argv.indexOf("--dry-run") !== -1;
const onlyArg = argv.indexOf("--only");
const ONLY = onlyArg > -1 ? String(argv[onlyArg + 1] || "").split(",").filter(Boolean) : null;

/* ------------------------------------------------------------------ 载入 */
const planDoc = store.readJson(P.plans, null);
if (!planDoc) { console.error("找不到 dict/plans.json，先跑 node tools/build-dict.js"); process.exit(1); }
const allPlans = planDoc.items || [];

const foods = {};
(store.readJson(P.foods, { items: [] }).items || []).forEach((f) => { foods[f.id] = f; });

const srcById = {};
(store.readJson(P.sources, { legacy: [] }).legacy || []).forEach((s) => { srcById[s.id] = s; });

const judgeById = {};
((store.readJson(P.live, { items: [] }).items) || []).forEach((x) => { judgeById[x.id] = x.judge || null; });

/* 来源级审计的结论：不可引用的来源，方案引用它就是硬伤 */
const srcAudit = store.readJson(path.join(ROOT, "data", "audit", "sources", "index.json"), null);
const notCitable = new Set((srcAudit && srcAudit.not_citable || []).map((x) => x.id));
const citableSet = new Set((srcAudit && srcAudit.citable) || []);

const restrictedById = {};
((store.readJson(P.restricted, { items: [] }).items) || []).forEach((x) => { restrictedById[x.plan_id] = x; });

let plans = allPlans;
/* 别名条目（合并后指向主记录的副本）不参与审计，避免同一内容被计两次 */
plans = plans.filter((p) => !p.alias_of);
if (ONLY) plans = plans.filter((p) => ONLY.indexOf(p.id) !== -1);

/* ------------------------------------------------------------------ 规则常量 */
/* ① 原帖链接：只有 answer / article / 专栏 才算「能点回原帖」 */
const ORIGINAL_URL = /\/answer\/\d+|\/p\/\d+/;

/* ② 医疗红线：强词一票否决；弱词只记警告 */
const HARD_WORDS = /治愈|根治|包治|药到病除|神效|立竿见影|百分百|绝对有效|有效率|偏方|秘方|处方|开方|包好|一吃就好|代替就医|不用去医院/;
const SOFT_WORDS = /治疗|疗效|对症|药用|剂量/;
/* 剂量表述：数字 + 克/g + 剂/服/疗程 */
const DOSAGE = /\d+\s*(g|克|mg|毫克)\s*[，,、]?\s*(每日|每天|日)?\s*(一剂|一服|分服|疗程)|日一剂|水煎服|冲服|每次服/;
/* 合规声明（有它反而是优点） */
const DISCLAIMER = /不能代替|不可替代|不替代|及时就医|建议就医|遵医嘱|咨询医生|咨询专业医师|就医/;

/* ③ 安全：人群禁忌标签 */
const TABOO_TAGS = ["pregnancy", "anticoagulant", "allergy", "fever", "menstruation", "diabetes",
  "hypertension", "insomnia", "child", "elderly", "diarrhea", "gout", "liver_kidney", "surgery"];

/* ------------------------------------------------------------------ 六项检查 */
function textOf(p) {
  return [
    p.title_zh, p.title_en, p.why_zh, p.why_en,
    (p.steps_zh || []).join(" "), (p.steps_en || []).join(" "),
    (p.cautions_zh || []).join(" "), (p.cautions_en || []).join(" "),
    p.freq_zh, p.freq_en
  ].filter(Boolean).join("\n");
}

/* ① 可点回原帖 */
function checkProvenance(p) {
  const ids = (p.source_ids || []).concat(p.zhihu_source_ids || []);
  const real = [], team = [], searchOnly = [], missing = [];
  const seen = new Set();
  ids.forEach((id) => {
    if (seen.has(id)) return;
    seen.add(id);
    const s = srcById[id];
    if (!s) { missing.push(id); return; }
    if (s.kind === "team") { team.push(s); return; }
    if (ORIGINAL_URL.test(s.url || "")) real.push(s);
    else searchOnly.push(s);
  });

  const items = [];
  if (real.length) items.push({ ok: true, msg: "有 " + real.length + " 条知乎原帖可点回" });
  if (team.length) items.push({ ok: true, level: "L3", msg: "有 " + team.length + " 条团队资料（需署名审核人）" });
  if (searchOnly.length) items.push({ ok: false, soft: true, msg: searchOnly.length + " 条是搜索页，不能当溯源" });
  if (missing.length) items.push({ ok: false, msg: missing.length + " 条来源 id 悬空" });

  /* 两级联动：引用了「来源审计判定不可引用」的来源（含已失效原帖） */
  const citedBad = ids.filter((id) => notCitable.has(id));
  if (citedBad.length) {
    items.push({
      ok: false, soft: true,
      msg: "引用了来源审计判定不可引用的 " + citedBad.length + " 条：" + citedBad.join("、") + "（需补来源或改挂团队资料）"
    });
  }
  const citedOk = ids.filter((id) => citableSet.has(id)).length;
  if (citedOk) items.push({ ok: true, msg: citedOk + " 条来源已通过来源审计" });

  /* 判定：
     - 完全没有任何可用依据 → fail（真的成立不了）
     - 有依据但含失效/不可引用来源 → warn（降级待补，不因此下架方案）
     理由：原帖失效是外部事实，不是内容本身有问题。删内容要走人审，不走自动判定。 */
  const hasUsable = (real.length + team.length) > 0;
  const verdict = !hasUsable ? "fail" : (citedBad.length ? "warn" : "pass");
  return {
    key: "provenance", name: "可点回原帖", verdict,
    score: real.length ? 2 : (team.length ? 1 : 0),
    real: real.map((s) => ({ id: s.id, title: s.title_zh, url: s.url })),
    team: team.map((s) => ({ id: s.id, title: s.title_zh, author: s.author })),
    problems: searchOnly.concat(missing).map((s) => s.id || s),
    items
  };
}

/* ② 医疗红线 */
function checkCompliance(p) {
  const text = textOf(p);
  const items = [];
  const hardHits = text.match(new RegExp(HARD_WORDS.source, "g")) || [];
  const softHits = text.match(new RegExp(SOFT_WORDS.source, "g")) || [];
  const dosageHits = text.match(DOSAGE) || [];
  const hasDisclaimer = DISCLAIMER.test((p.cautions_zh || []).join(" ") + " " + text);

  if (hardHits.length) items.push({ ok: false, msg: "命中红线词：" + Array.from(new Set(hardHits)).slice(0, 4).join("、") });
  if (softHits.length) items.push({ ok: false, soft: true, msg: "出现诊疗口吻：" + Array.from(new Set(softHits)).slice(0, 4).join("、") });
  if (dosageHits.length) items.push({ ok: false, msg: "出现药用剂量表述：" + dosageHits[0] });
  if (hasDisclaimer) items.push({ ok: true, msg: "有边界提示/就医建议" });
  if (p.taboo_tags && p.taboo_tags.length) items.push({ ok: true, msg: "带 " + p.taboo_tags.length + " 个禁忌标签" });
  if (!items.length) items.push({ ok: true, msg: "未发现越界表述" });

  const verdict = (hardHits.length || dosageHits.length) ? "fail" : (softHits.length ? "warn" : "pass");
  return {
    key: "compliance", name: "医疗红线", verdict,
    score: verdict === "pass" ? 2 : (verdict === "warn" ? 1 : 0),
    hits: { hard: Array.from(new Set(hardHits)), soft: Array.from(new Set(softHits)), dosage: dosageHits },
    has_disclaimer: hasDisclaimer,
    items
  };
}

/* ③ 安全性 */
/* 注意：whitelist === null 表示「普通食材，本来就不需要药食同源目录确认」，
   不能算风险。只有明确落在「疑似仅药用 / 归属不明」两档的才提示。*/
function checkSafety(p) {
  const items = [];
  const wlIn = [], wlOut = [], plain = [];
  (p.items || []).forEach((i) => {
    const f = foods[i.food_id];
    if (!f) { wlOut.push(i.food_id + "(未知食材)"); return; }
    if (f.whitelist === "proposed_in") wlIn.push(f.zh);
    else if (f.whitelist === "proposed_out" || f.whitelist === "proposed_uncertain") wlOut.push(f.zh + "(" + f.whitelist.replace("proposed_", "") + ")");
    else plain.push(f.zh);
  });

  const restricted = restrictedById[p.id];
  if (restricted) items.push({ ok: false, msg: "该方案已按下架处理：" + restricted.reason });
  if (wlOut.length) items.push({ ok: false, soft: true, msg: "含待核药材：" + wlOut.join("、") });
  if (wlIn.length) items.push({ ok: true, msg: wlIn.length + " 种食材在药食同源目录内" });
  if (plain.length) items.push({ ok: true, msg: plain.length + " 种普通食材，无需目录确认" });

  const tags = (p.taboo_tags || []).filter((t) => TABOO_TAGS.indexOf(t) !== -1);
  if (tags.length) items.push({ ok: true, msg: "人群禁忌：" + tags.join("、") });
  else items.push({ ok: false, soft: true, msg: "没有识别到人群禁忌标签" });

  const verdict = restricted ? "fail" : ((wlOut.length || !tags.length) ? "warn" : "pass");
  return {
    key: "safety", name: "安全性", verdict,
    score: verdict === "pass" ? 2 : (verdict === "warn" ? 1 : 0),
    whitelist_in: wlIn,
    whitelist_out: wlOut,
    plain_count: plain.length,
    restricted: !!restricted,
    taboo_tags: tags,
    items
  };
}

/* ④ 可信度 */
function checkCredibility(p) {
  const ids = (p.source_ids || []).concat(p.zhihu_source_ids || []);
  const levels = {};
  let highJudge = 0;
  ids.forEach((id) => {
    const s = srcById[id];
    const lv = (s && s.level) || (s && s.kind === "team" ? "L3" : "L4");
    levels[lv] = (levels[lv] || 0) + 1;
    const j = judgeById[id];
    if (j && j.confidence === "high") highJudge += 1;
  });

  /* L1 依据也来自食材白名单：这个方子用到的食材有多少在目录内 */
  const l1Foods = (p.items || []).filter((i) => foods[i.food_id] && foods[i.food_id].whitelist === "proposed_in").length;
  const totalItems = (p.items || []).length;
  /* 全部是普通食材（没有待核药材）→ 本身就是一个「食材级方案」，比药材方更安全 */
  const allPlain = totalItems > 0 && (p.items || []).every((i) => {
    const f = foods[i.food_id];
    return f && f.whitelist !== "proposed_out" && f.whitelist !== "proposed_uncertain";
  });
  const hasL1 = l1Foods >= 2 || allPlain || !!levels.L1;

  const items = [];
  if (l1Foods >= 2) items.push({ ok: true, msg: "L1：其中 " + l1Foods + " 种食材在药食同源目录内" });
  else if (allPlain) items.push({ ok: true, msg: "L1：全部 " + totalItems + " 种为普通食材，无待核药材" });
  else items.push({ ok: false, soft: true, msg: "L1 依据不足" });
  if (levels.L3) items.push({ ok: true, msg: "L3：有团队资料依据" });
  if (highJudge) items.push({ ok: true, msg: highJudge + " 条知乎来源经模型复核为高置信" });
  if ((p.why_zh || "").length >= 30) items.push({ ok: true, msg: "有「为什么这么吃」的解释" });
  else items.push({ ok: false, soft: true, msg: "解释过短" });

  const levelScore = (hasL1 ? 2 : 0) + (levels.L3 ? 1 : 0) + Math.min(highJudge, 2);
  const verdict = levelScore >= 4 ? "pass" : (levelScore >= 2 ? "warn" : "fail");
  return {
    key: "credibility", name: "可信度", verdict,
    score: Math.min(levelScore, 4), levels, high_judge: highJudge, l1_foods: l1Foods, items
  };
}

/* ⑤ 重复 */
function checkDuplicate(p, dupIndex) {
  const pairs = dupIndex[p.id] || [];
  const items = pairs.length
    ? pairs.map((x) => ({ ok: false, soft: true, msg: "与「" + x.other + "」" + x.reason + "（标题相似 " + x.title_sim + "，食材重合 " + x.food_sim + "）" }))
    : [{ ok: true, msg: "未发现重复" }];
  return {
    key: "duplicate", name: "重复", verdict: pairs.length ? "warn" : "pass",
    score: pairs.length ? 1 : 2, pairs, items
  };
}

/* ⑥ 完整性 */
function checkCompleteness(p) {
  const req = [
    ["中文名", !!p.title_zh],
    ["英文名", !!p.title_en],
    ["为什么", (p.why_zh || "").length >= 20],
    ["食材≥2", (p.items || []).length >= 2],
    ["食材用量", (p.items || []).every((i) => i.cook_qty || i.qty_lint === "ok")],
    ["做法≥2步", (p.steps_zh || []).length >= 2],
    ["频次", !!p.freq_zh],
    ["禁忌≥1条", (p.cautions_zh || []).length >= 1],
    ["来源≥1个", (p.source_ids || []).concat(p.zhihu_source_ids || []).length >= 1]
  ];
  const missing = req.filter((x) => !x[1]).map((x) => x[0]);
  const items = missing.length
    ? missing.map((m) => ({ ok: false, soft: true, msg: "缺：" + m }))
    : [{ ok: true, msg: "9 个必填项齐全" }];
  return {
    key: "completeness", name: "完整性", verdict: missing.length ? "warn" : "pass",
    score: missing.length ? 1 : 2, missing, items
  };
}

/* ------------------------------------------------------------------ 汇总 */
const dupList = dedupe.findDuplicates(allPlans);
const dupIndex = {};
dupList.forEach((d) => {
  (dupIndex[d.a.id] = dupIndex[d.a.id] || []).push({ other: d.b.title, reason: d.reason, title_sim: d.title_sim, food_sim: d.food_sim, level: d.level });
  (dupIndex[d.b.id] = dupIndex[d.b.id] || []).push({ other: d.a.title, reason: d.reason, title_sim: d.title_sim, food_sim: d.food_sim, level: d.level });
});

const today = new Date();
const stamp = today.getFullYear() + String(today.getMonth() + 1).padStart(2, "0") + String(today.getDate()).padStart(2, "0");

const results = [];
plans.forEach((p) => {
  const checks = [
    checkProvenance(p),
    checkCompliance(p),
    checkSafety(p),
    checkCredibility(p),
    checkDuplicate(p, dupIndex),
    checkCompleteness(p)
  ];

  const fail = checks.filter((c) => c.verdict === "fail");
  const warn = checks.filter((c) => c.verdict === "warn");
  const score = checks.reduce((n, c) => n + c.score, 0);     /* 满分 14 */
  /* 通过线：无硬伤 + 待看点 ≤1 + 分数 ≥11（避免「什么都过」） */
  const verdict = fail.length ? "fail" : ((warn.length >= 2 || score < 11) ? "review" : "pass");

  const rec = {
    plan_id: p.id,
    title: p.title_zh,
    symptom_id: p.symptom_id,
    audited_at: today.toISOString(),
    auditor: "ai",
    rules_version: "v1",
    score,
    max_score: 14,
    verdict,
    must_fix: fail.map((c) => ({ key: c.key, name: c.name, why: c.items.filter((i) => !i.ok && !i.soft).map((i) => i.msg) })),
    review_points: warn.map((c) => ({ key: c.key, name: c.name, why: c.items.filter((i) => !i.ok).map((i) => i.msg) })),
    checks
  };
  results.push(rec);

  if (!DRY) store.writeJson(path.join(P.outDir, p.id + ".json"), rec);
});

/* 索引 */
const counts = results.reduce((a, r) => { a[r.verdict] = (a[r.verdict] || 0) + 1; return a; }, {});
const byCheck = {};
["provenance", "compliance", "safety", "credibility", "duplicate", "completeness"].forEach((k) => {
  const c = { pass: 0, warn: 0, fail: 0 };
  results.forEach((r) => { const one = r.checks.filter((x) => x.key === k)[0]; if (one) c[one.verdict] += 1; });
  byCheck[k] = c;
});

const index = {
  generated_at: today.toISOString(),
  rules_version: "v1",
  total: results.length,
  counts,
  by_check: byCheck,
  items: results.map((r) => ({
    plan_id: r.plan_id, title: r.title, symptom_id: r.symptom_id,
    verdict: r.verdict, score: r.score,
    must_fix: r.must_fix.map((x) => x.name),
    review_points: r.review_points.map((x) => x.name)
  }))
};
if (!DRY) store.writeJson(P.index, index);

/* ------------------------------------------------------------------ 报告 */
const md = [];
md.push("# AI 六项抽检报告 " + stamp + "\n");
md.push("> `node tools/audit.js` 生成。规则版本 v1。每一条候选独立成报告（`data/audit/plans/<id>.json`）。\n");
md.push("## 总览\n");
md.push("| 结论 | 数量 | 含义 |\n| --- | --- | --- |");
md.push("| ✅ pass | " + (counts.pass || 0) + " | 六项全过，可进候选待审 |");
md.push("| 🟡 review | " + (counts.review || 0) + " | 无硬伤但有 2 项以上需看 |");
md.push("| 🔴 fail | " + (counts.fail || 0) + " | 有硬伤（红线/下架），必须处理 |");
md.push("");
md.push("## 六项分布\n");
md.push("| 检查项 | 通过 | 待看 | 不通过 |\n| --- | --- | --- | --- |");
const CHECK_NAME = { provenance: "可点回原帖", compliance: "医疗红线", safety: "安全性", credibility: "可信度", duplicate: "重复", completeness: "完整性" };
Object.keys(byCheck).forEach((k) => {
  const c = byCheck[k];
  md.push("| " + CHECK_NAME[k] + " | " + c.pass + " | " + c.warn + " | " + c.fail + " |");
});
md.push("");

const fails = results.filter((r) => r.verdict === "fail");
if (fails.length) {
  md.push("## 必须处理的（" + fails.length + " 条）\n");
  md.push("| 方案 | 分数 | 硬伤 |\n| --- | --- | --- |");
  fails.forEach((r) => {
    md.push("| " + r.title + " | " + r.score + "/14 | " + r.must_fix.map((x) => x.name + "：" + x.why.join("；")).join(" / ") + " |");
  });
  md.push("");
}

const reviews = results.filter((r) => r.verdict === "review");
if (reviews.length) {
  md.push("## 需要人工看的（" + reviews.length + " 条，按分数从低到高）\n");
  md.push("| 方案 | 分数 | 待看点 |\n| --- | --- | --- |");
  reviews.sort((a, b) => a.score - b.score).slice(0, 20).forEach((r) => {
    md.push("| " + r.title + " | " + r.score + "/14 | " + r.review_points.map((x) => x.name).join("、") + " |");
  });
  md.push("");
}

md.push("## 六项检查在查什么\n");
md.push("| # | 检查 | 判定 |\n| --- | --- | --- |");
md.push("| ① | 可点回原帖 | 有 answer/article 原帖链接才算过；只有搜索页或团队资料降级 |");
md.push("| ② | 医疗红线 | 治愈/根治/处方/偏方/剂量 → 不通过；「治疗/疗效」只记警告（科普文难免） |");
md.push("| ③ | 安全性 | 药食同源白名单 + 人群禁忌标签 + 已下架清单 |");
md.push("| ④ | 可信度 | L1 目录 + L3 团队资料 + 模型复核高置信来源数 |");
md.push("| ⑤ | 重复 | 标题相似度 + 食材指纹 |");
md.push("| ⑥ | 完整性 | 9 个必填项（名称/为什么/食材/用量/做法/频次/禁忌/来源） |");
md.push("");
if (!DRY) store.writeText(path.join(P.reports, "audit-" + stamp + ".md"), md.join("\n"));

/* ------------------------------------------------------------------ 控制台 */
console.log("");
console.log("  知味 · AI 六项抽检  " + (DRY ? "【dry-run】" : "") + today.toISOString().slice(0, 16).replace("T", " "));
console.log("");
console.log("  候选 " + results.length + " 条：✅ " + (counts.pass || 0) + " 通过  🟡 " + (counts.review || 0) + " 待看  🔴 " + (counts.fail || 0) + " 不通过");
console.log("");
console.log("  六项：");
Object.keys(byCheck).forEach((k) => {
  const c = byCheck[k];
  console.log("    " + CHECK_NAME[k].padEnd(7, "　") + " 通过 " + String(c.pass).padStart(2) +
    " / 待看 " + String(c.warn).padStart(2) + " / 不通过 " + String(c.fail).padStart(2));
});
console.log("");
const avg = (results.reduce((n, r) => n + r.score, 0) / (results.length || 1)).toFixed(1);
console.log("  平均分 " + avg + " / 14");
if (!DRY) {
  console.log("");
  console.log("  输出：data/audit/plans/*.json（" + results.length + " 份）  data/audit/index.json");
  console.log("        reports/audit-" + stamp + ".md");
}
console.log("");
