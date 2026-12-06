/* =========================================================================
   知味 ZhiWei · 每日自检（不开服务也能跑）
   每天开工前跑一次，10 秒告诉你：文件齐不齐、字典有没有坏、覆盖够不够。

   跑法： node tools/smoke-all.js
   ========================================================================= */
"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const R = (p, d) => {
  try { return JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8")); } catch (e) { return d; }
};

const C = {
  ok: (s) => "\x1b[32m✓\x1b[0m " + s,
  bad: (s) => "\x1b[31m✗\x1b[0m " + s,
  warn: (s) => "\x1b[33m!\x1b[0m " + s,
  dim: (s) => "\x1b[2m" + s + "\x1b[0m",
  b: (s) => "\x1b[1m" + s + "\x1b[0m"
};

let problems = 0;
const fail = (msg) => { problems++; console.log("  " + C.bad(msg)); };
const warn = (msg) => console.log("  " + C.warn(msg));
const ok = (msg) => console.log("  " + C.ok(msg));

/* ------------------------------------------------------------------ 1. 文件 */
console.log("\n" + C.b("  知味 · 每日自检") + C.dim("  " + new Date().toISOString().slice(0, 16).replace("T", " ")) + "\n");

const FILES = [
  ["dict/symptoms.json", true], ["dict/foods.json", true], ["dict/plans.json", true],
  ["dict/sources.json", true], ["dict/sources.live.json", false],
  ["data/review-queue.json", false], ["data/status.json", false], ["data/audit.jsonl", false],
  ["demo/showcase.html", true], ["demo/server.js", true],
  ["probe/probe.js", false], ["probe/.env", false]
];
console.log(C.b("  ① 文件"));
FILES.forEach(([rel, required]) => {
  const p = path.join(ROOT, rel);
  const exists = fs.existsSync(p);
  if (exists) {
    const kb = Math.round(fs.statSync(p).size / 1024);
    console.log("    " + C.ok(rel + C.dim("  " + kb + " KB")));
  } else if (required) {
    fail(rel + " 缺失（必需）");
  } else {
    warn(rel + " 还没有（可选，缺了部分功能不可用）");
  }
});

/* ------------------------------------------------------------------ 2. 字典一致性 */
console.log("\n" + C.b("  ② 字典一致性"));
const sym = R("dict/symptoms.json", { items: [] }).items;
const plans = R("dict/plans.json", { items: [] }).items;
const foods = R("dict/foods.json", { items: [] }).items;
const srcs = R("dict/sources.json", { legacy: [] });
const srcIds = new Set((srcs.legacy || []).map((x) => x.id));
const symIds = new Set(sym.map((x) => x.id));
const foodIds = new Set(foods.map((x) => x.id));

console.log("    " + C.dim(sym.length + " 症状 / " + plans.length + " 方案 / " + foods.length + " 食材 / " + srcIds.size + " 来源"));

const badSym = plans.filter((p) => !symIds.has(p.symptom_id));
badSym.length ? fail("有 " + badSym.length + " 个方案的证型不存在： " + badSym.slice(0, 3).map((p) => p.id).join(", ")) : ok("所有方案的证型都存在");

const badFood = [];
plans.forEach((p) => (p.items || []).forEach((i) => { if (!foodIds.has(i.food_id)) badFood.push(p.id + "→" + i.food_id); }));
badFood.length ? fail("有 " + badFood.length + " 处引用不存在的食材： " + badFood.slice(0, 3).join(", ")) : ok("所有方案的食材都存在");

const badSrc = [];
plans.forEach((p) => (p.source_ids || []).concat(p.zhihu_source_ids || []).forEach((id) => { if (!srcIds.has(id)) badSrc.push(p.id + "→" + id); }));
badSrc.length ? fail("有 " + badSrc.length + " 处引用不存在的来源： " + badSrc.slice(0, 3).join(", ")) : ok("所有来源引用都存在");

const noLive = plans.filter((p) => !(p.zhihu_source_ids || []).length);
console.log("    " + (noLive.length ? C.warn("有 " + noLive.length + " 个方案还没有知乎真原帖来源") :
  C.ok("所有方案都挂上了知乎真原帖来源")));
if (noLive.length) console.log("    " + C.dim("    " + noLive.slice(0, 6).map((p) => p.title_zh).join("、") + (noLive.length > 6 ? " 等" : "")));

const noSteps = plans.filter((p) => !(p.steps_zh || []).length);
noSteps.length ? warn("有 " + noSteps.length + " 个方案没有做法步骤") : ok("所有方案都有做法步骤");

/* ------------------------------------------------------------------ 3. 覆盖测试 */
console.log("\n" + C.b("  ③ 常见说法覆盖"));
const CASES = [
  ["一到冬天手脚冰凉", "cold"], ["喝完冰美式就胃胀", "stomach"], ["熬夜后口干口苦长痘", "heat"],
  ["湿气重，身体沉", "damp"], ["失眠多梦睡不着", "sleep"], ["每天很累爬两层楼就喘", "fatigue"],
  ["痛经，小腹凉", "period"], ["老爱叹气胸口发闷", "liver_qi"], ["一紧张就胃胀打嗝", "liver_stomach"],
  ["眼干眼花头晕", "liver_blood"], ["焦虑想太多", "liver_fire_mind"], ["易怒火气大", "liver_fire_heart"],
  ["我是湿热质", "damp_heat"], ["我是阳虚质", "yang_deficiency"], ["我是气虚体质", "qi_deficiency"],
  ["换季就打喷嚏", "special_constitution"], ["My hands are freezing", "cold"], ["最近不太舒服", "general"]
];

function bestMatch(text) {
  const q = String(text).toLowerCase();
  const CONST = [
    [/平和质/, "balanced"], [/气虚质|气虚体质/, "qi_deficiency"], [/阳虚质|阳虚体质/, "yang_deficiency"],
    [/阴虚质|阴虚体质/, "yin_deficiency"], [/痰湿质|痰湿体质/, "phlegm_damp"], [/湿热质|湿热体质/, "damp_heat"],
    [/血瘀质|血瘀体质/, "blood_stasis"], [/气郁质|气郁体质/, "qi_stagnation"], [/特禀质|特禀体质/, "special_constitution"]
  ];
  for (const [re, id] of CONST) if (re.test(text)) return id;
  let best = null, score = 0;
  sym.forEach((s) => {
    let w = 0;
    (s.keywords_zh || []).forEach((k) => { if (k && q.indexOf(k.toLowerCase()) !== -1) w += k.length; });
    (s.keywords_en || []).forEach((k) => { if (k && q.indexOf(k.toLowerCase()) !== -1) w += Math.min(k.length, 12) * 1.2; });
    if (w > score) { score = w; best = s.id; }
  });
  return best || (symIds.has("general") ? "general" : null);
}

let hit = 0;
CASES.forEach(([text, want]) => {
  const got = bestMatch(text);
  const good = got === want;
  if (good) hit++;
  console.log("    " + (good ? C.ok("") : C.bad("")) + text.padEnd(20, "　").slice(0, 20) +
    " → " + (got || "—") + (good ? "" : C.dim("（期望 " + want + "）")));
});
const rate = Math.round((hit / CASES.length) * 100);
console.log("\n    " + (rate === 100 ? C.ok("覆盖率 " + rate + "%（" + hit + "/" + CASES.length + "）")
  : C.warn("覆盖率 " + rate + "%（" + hit + "/" + CASES.length + "）")));

/* ------------------------------------------------------------------ 4. 巡检与审查 */
console.log("\n" + C.b("  ④ 巡检与审查状态"));
const q = R("data/review-queue.json", { items: [] });
const pend = (q.items || []).filter((x) => x.status === "pending");
const byType = {};
pend.forEach((x) => { byType[x.type] = (byType[x.type] || 0) + 1; });
console.log("    队列：" + (q.items || []).length + " 条，待审 " + pend.length + " 条" +
  (pend.length ? C.dim("（" + Object.keys(byType).map((k) => k + " " + byType[k]).join(" / ") + "）") : ""));

const live = R("dict/sources.live.json", null);
if (live) {
  console.log("    真检索来源：" + live.items.length + " 条，覆盖 " + live.symptoms_with_source + " / " +
    (live.symptoms_covered || "?") + " 类，消耗搜索 " + live.api_calls + " 次");
  const high = live.items.filter((x) => x.judge && x.judge.confidence === "high").length;
  console.log("    " + C.dim("其中高置信 " + high + " 条 / 参考级 " + (live.items.length - high) + " 条"));
} else {
  warn("还没跑过真检索：node tools/zhihu-sources.js");
}

let auditLines = 0;
try { auditLines = fs.readFileSync(path.join(ROOT, "data/audit.jsonl"), "utf8").trim().split(/\r?\n/).filter(Boolean).length; } catch (e) { }
console.log("    审计日志：" + auditLines + " 条记录");

const au = R("data/audit/index.json", null);
if (au) {
  const c = au.counts || {};
  console.log("    六项抽检：" + (c.pass || 0) + " 通过 / " + (c.review || 0) + " 待看 / " + (c.fail || 0) + " 不通过" +
    C.dim("（" + (au.generated_at || "").slice(0, 10) + "，规则 " + (au.rules_version || "-") + "）"));
  if (c.fail) console.log("    " + C.dim("不通过的：" + (au.items || []).filter((x) => x.verdict === "fail").map((x) => x.title).join("、")));
} else {
  warn("还没跑过六项抽检：node tools/audit.js");
}

const sa = R("data/audit/sources/index.json", null);
if (sa) {
  const c = sa.counts || {};
  console.log("    来源审计：" + (sa.total || 0) + " 条 → 可引用 " + (c.pass || 0) +
    " / 需注意 " + (c.warn || 0) + " / 不可引用 " + (c.fail || 0));
  if ((sa.not_citable || []).length) {
    console.log("    " + C.dim("不可引用：" + sa.not_citable.slice(0, 6).map((x) => x.id).join("、") +
      (sa.not_citable.length > 6 ? " 等 " + sa.not_citable.length + " 条" : "")));
  }
} else {
  warn("还没跑过来源级审计：node tools/audit-sources.js");
}

const restr = R("data/restricted.json", null);
if (restr) console.log("    合规下架：" + (restr.items || []).length + " 个方案（前台不推荐，库内保留）");

/* 生产库 */
const manifest = R("dict/production/_manifest.json", null);
if (manifest) {
  const c = manifest.counts || {};
  console.log("    " + C.ok("生产库已发布：") + c.plans + " 方案 / " + c.symptoms + " 证型 / " + c.foods + " 食材 / " + c.sources + " 来源" +
    C.dim("（" + (manifest.promoted_at || "").slice(0, 10) + " 由 " + manifest.promoted_by + "）"));
  const allowed = (manifest.verdicts_allowed || []).join("/");
  if (allowed.indexOf("review") !== -1) {
    console.log("    " + C.dim("放行档位：" + allowed + "（含待看档，由签字人承担）"));
  }
} else {
  warn("生产库还没有内容：node tools/promote.js --by \"名字\"");
}

/* ------------------------------------------------------------------ 5. 结论 */
console.log("");
if (problems) {
  console.log("  " + C.bad("发现 " + problems + " 个问题，先修再往下做。") + "\n");
  process.exitCode = 1;
} else {
  console.log("  " + C.ok("全部通过。可以开工了。") + "\n");
  console.log("  " + C.dim("想看演示：node demo/server.js  →  http://localhost:5180/"));
  console.log("  " + C.dim("今天做什么：docs/任务清单.md 第四节\n"));
}
