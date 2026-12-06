/* =========================================================================
   知味 ZhiWei · 抽检明细报告（一条一条列出：查了什么、依据是什么）
   ------------------------------------------------------------------
   把六项规则抽检 +五项 AI 复核 + 来源事实 + 返修记录拼成一份人看得懂的报告。

   跑法： node tools/audit-report.js
   输出： reports/抽检明细-YYYYMMDD.md
   ========================================================================= */
"use strict";

const fs = require("fs");
const path = require("path");
const store = require("../lib/store");

const ROOT = path.resolve(__dirname, "..");
const P = {
  plans: path.join(ROOT, "dict", "plans.json"),
  symptoms: path.join(ROOT, "dict", "symptoms.json"),
  sources: path.join(ROOT, "dict", "sources.json"),
  rule: path.join(ROOT, "data", "audit", "plans"),
  ruleIdx: path.join(ROOT, "data", "audit", "index.json"),
  srcIdx: path.join(ROOT, "data", "audit", "sources", "index.json"),
  ai: path.join(ROOT, "data", "audit", "ai"),
  repairs: path.join(ROOT, "data", "repairs"),
  prod: path.join(ROOT, "dict", "production", "_manifest.json"),
  out: path.join(ROOT, "reports")
};

const plans = (store.readJson(P.plans, { items: [] }).items || []).filter((p) => !p.alias_of);
const symptoms = store.readJson(P.symptoms, { items: [] }).items || [];
const symById = {};
symptoms.forEach((s) => { symById[s.id] = s; });

const srcById = {};
((store.readJson(P.sources, { legacy: [] }).legacy) || []).forEach((s) => { srcById[s.id] = s; });

const srcIdx = store.readJson(P.srcIdx, null);
const citable = new Set((srcIdx && srcIdx.citable) || []);
const notCitable = new Set(((srcIdx && srcIdx.not_citable) || []).map((x) => x.id));
const srcDetail = {};
try {
  fs.readdirSync(path.join(ROOT, "data", "audit", "sources")).filter((f) => f.endsWith(".json") && f !== "index.json").forEach((f) => {
    const d = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "audit", "sources", f), "utf8"));
    if (d && d.source_id) srcDetail[d.source_id] = d;
  });
} catch (e) { }

const ruleById = {};
try {
  fs.readdirSync(P.rule).filter((f) => f.endsWith(".json")).forEach((f) => {
    const d = JSON.parse(fs.readFileSync(path.join(P.rule, f), "utf8"));
    if (d && d.plan_id) ruleById[d.plan_id] = d;
  });
} catch (e) { }

const aiById = {};
try {
  fs.readdirSync(P.ai).filter((f) => f.endsWith(".json") && ["index.json", "cache.json"].indexOf(f) === -1).forEach((f) => {
    const d = JSON.parse(fs.readFileSync(path.join(P.ai, f), "utf8"));
    if (d && d.id) aiById[d.id] = d;
  });
} catch (e) { }

const repairById = {};
try {
  fs.readdirSync(P.repairs).filter((f) => f.endsWith(".json")).forEach((f) => {
    const d = JSON.parse(fs.readFileSync(path.join(P.repairs, f), "utf8"));
    if (d && d.plan_id) repairById[d.plan_id] = d;
  });
} catch (e) { }

const manifest = store.readJson(P.prod, null);
const published = new Set();
if (manifest) {
  const prodPlans = (store.readJson(path.join(ROOT, "dict", "production", "plans.json"), { items: [] }).items || []);
  prodPlans.forEach((p) => published.add(p.id));
}

/* ------------------------------------------------------------------ 判定说明 */
const RULE_LEGEND = [
  ["① 可点回原帖", "来源里有没有「知乎答案/专栏」这种真原帖链接；只有搜索页、或来源被来源审计判为不可引用，都算有问题"],
  ["② 医疗红线", "全字段扫：治愈/根治/处方/开方/偏方/秘方/有效率/一吃就好（一票否决）；治疗/疗效/对症/剂量（只记警告）；药用剂量写法（日一剂/水煎服）"],
  ["③ 安全性", "食材是否在《药食同源目录》初判清单内；是否命中已下架清单；是否有特殊人群禁忌标签"],
  ["④ 可信度", "L1 目录内食材数、L3 团队资料、模型复核的高置信来源数、「为什么这么吃」的解释长度"],
  ["⑤ 重复", "标题二元组相似度 + 食材指纹重合度；证型级另有「方子被完全包含」检测"],
  ["⑥ 完整性", "9 个必填项：中文名/英文名/为什么≥20字/食材≥2/用量/做法≥2步/频次/禁忌≥1/来源≥1"]
];

const AI_LEGEND = [
  ["① 引用对得上", "来源标题与方案内容是否匹配（原帖是否存在由官方 API 判定，不交给模型猜）"],
  ["② 合规", "是否出现诊疗结论、疗效承诺、开方、剂量、疗程、替代就医"],
  ["③ 重复", "与「疑似重复于」的条目是否同一道菜（名字不同也算）"],
  ["④ 安全", "只判两件事：特殊人群（孕/产后/儿童/慢病）有没有写禁忌；有没有写「什么情况别吃 / 什么时候就医」"],
  ["⑤ 可信", "有没有可执行细节（食材/用量/做法/频次），还是泛泛而谈或夸大"]
];

const SRC_LEGEND = [
  ["可点回原帖", "URL 是 answer/article 才算原帖；搜索页不算"],
  ["原帖存活", "调官方 question_answers 接口，还能取到这条回答 = 仍在；取不到 = 已失效（专栏文章接口覆盖不到，标「无法核验」）"],
  ["医疗红线", "标题+摘要扫强词"],
  ["商业推广", "加微信/扫码/代购/下单/淘宝/旗舰店 等导流痕迹"],
  ["可信度", "模型复核置信度 + 是否专业来源 + 赞同数"],
  ["重复", "同 URL / 标题高度相似"],
  ["完整性", "标题/作者/链接/摘要四项"]
];

/* ------------------------------------------------------------------ 组装 */
const rows = plans.map((p) => {
  const r = ruleById[p.id] || null;
  const a = aiById[p.id] || null;
  const rep = repairById[p.id] || null;
  const sym = symById[p.symptom_id] || {};

  /* 依据：来源逐条事实 */
  const srcIds = Array.from(new Set((p.source_ids || []).concat(p.zhihu_source_ids || [])));
  const srcLines = srcIds.map((id) => {
    const s = srcById[id] || {};
    const det = srcDetail[id] || {};
    const prov = (det.checks && det.checks.provenance) || {};
    const live = prov.live_check || {};
    const url = s.url || "";
    const kind = /\/answer\/\d+/.test(url) ? "知乎回答" : (/\/p\/\d+/.test(url) ? "知乎专栏" : (url ? "搜索页/其他" : "无链接"));
    return {
      id, title: s.title_zh || id, url, kind,
      可引用: citable.has(id) ? "是" : (notCitable.has(id) ? "**否**" : "未审"),
      存活: live.state === "ok" ? "✓ 仍在" : (live.state === "dead" ? "**✗ 已失效**" :
        (live.state === "unverifiable" ? "? 无法核验" : (live.state ? "? " + live.state : "未复核"))),
      级别: s.level || (s.kind === "team" ? "L3" : "L4")
    };
  });

  /* 食材白名单事实 */
  const foods = (p.items || []).map((i) => i.food_id);
  const inList = srcLines.length ? [] : [];
  return { p, sym, r, a, rep, srcLines, published: published.has(p.id) };
});

/* 统计 */
const stat = {
  total: rows.length,
  published: rows.filter((x) => x.published).length,
  rulePass: rows.filter((x) => x.r && x.r.verdict === "pass").length,
  ruleReview: rows.filter((x) => x.r && x.r.verdict === "review").length,
  ruleFail: rows.filter((x) => x.r && x.r.verdict === "fail").length,
  aiPass: rows.filter((x) => x.a && x.a.verdict === "pass").length,
  aiReview: rows.filter((x) => x.a && x.a.verdict === "review").length,
  aiFail: rows.filter((x) => x.a && x.a.verdict === "fail").length,
  repaired: rows.filter((x) => x.rep).length,
  srcTotal: (srcIdx && srcIdx.total) || 0,
  srcCitable: citable.size,
  srcDeadOrBad: notCitable.size
};

/* ------------------------------------------------------------------ 报告 */
const md = [];
const today = new Date();
const stamp = today.getFullYear() + String(today.getMonth() + 1).padStart(2, "0") + String(today.getDate()).padStart(2, "0");

md.push("# 抽检明细报告 " + stamp + "\n");
md.push("> `node tools/audit-report.js` 生成。一条一条列出**查了什么、依据是什么**。\n");

md.push("## 一、总览\n");
md.push("| 项 | 数量 |\n| --- | --- |");
md.push("| 抽检方案 | " + stat.total + " |");
md.push("| 已发布到生产库 | " + stat.published + " |");
md.push("| 规则抽检 | ✅ " + stat.rulePass + " / 🟡 " + stat.ruleReview + " / 🔴 " + stat.ruleFail + " |");
md.push("| AI 复核 | ✅ " + stat.aiPass + " / 🟡 " + stat.aiReview + " / 🔴 " + stat.aiFail + " |");
md.push("| 经 AI 返修 | " + stat.repaired + " 条 |");
md.push("| 来源总数 | " + stat.srcTotal + "（可引用 " + stat.srcCitable + " / 不可引用 " + stat.srcDeadOrBad + "） |");
md.push("");

md.push("## 二、抽检到底查了什么\n");
md.push("### 规则抽检（六项，脚本判）\n");
md.push("| 查什么 | 怎么判 |\n| --- | --- |");
RULE_LEGEND.forEach((x) => md.push("| **" + x[0] + "** | " + x[1] + " |"));
md.push("");
md.push("### AI 复核（五项，模型判）\n");
md.push("| 查什么 | 怎么判 |\n| --- | --- |");
AI_LEGEND.forEach((x) => md.push("| **" + x[0] + "** | " + x[1] + " |"));
md.push("");
md.push("### 来源审计（七项，脚本 + 官方接口判）\n");
md.push("| 查什么 | 怎么判 |\n| --- | --- |");
SRC_LEGEND.forEach((x) => md.push("| **" + x[0] + "** | " + x[1] + " |"));
md.push("");
md.push("> **分工**：原帖是否存在由知乎官方接口判（模型不猜）；食材归不归目录由我们的白名单判（模型不猜）；其余语义判断交给模型。\n");

md.push("## 三、逐条明细\n");

rows.sort((a, b) => (b.published - a.published) || (a.p.title_zh || "").localeCompare(b.p.title_zh || ""));

rows.forEach((x, i) => {
  const p = x.p;
  md.push("### " + (i + 1) + ". " + p.title_zh + (x.published ? "　`已发布`" : "　`未发布`") + "\n");
  md.push("**证型**：" + (x.sym.zh || p.symptom_id) + "\n");

  /* 规则 */
  if (x.r) {
    md.push("**规则抽检**：`" + x.r.verdict + "`（" + x.r.score + "/14）");
    const checks = x.r.checks || {};
    ["provenance", "compliance", "safety", "credibility", "duplicate", "completeness"].forEach((k) => {
      const c = checks[k];
      if (!c) return;
      const name = { provenance: "①可点回", compliance: "②红线", safety: "③安全", credibility: "④可信", duplicate: "⑤重复", completeness: "⑥完整" }[k];
      const why = (c.items || []).filter((it) => !it.ok).map((it) => it.msg).slice(0, 2).join("；");
      md.push("- " + name + " `" + c.verdict + "`" + (why ? "：" + why : ""));
    });
    md.push("");
  } else {
    md.push("**规则抽检**：_无记录_\n");
  }

  /* AI */
  if (x.a) {
    md.push("**AI 复核**：`" + x.a.verdict + "`（" + x.a.score + " 分）" + (x.a.summary ? "：" + x.a.summary : ""));
    (x.a.issues || []).forEach((it) => {
      const t = typeof it === "string" ? it : it.type;
      const d = typeof it === "string" ? "" : it.detail;
      const f = typeof it === "string" ? "" : it.fix;
      md.push("- [" + t + "] " + d + (f ? "（建议：" + f + "）" : ""));
    });
    md.push("");
  } else {
    md.push("**AI 复核**：_无记录_\n");
  }

  /* 返修 */
  if (x.rep) {
    md.push("**AI 返修**：" + (x.rep.patch && x.rep.patch.note ? x.rep.patch.note : "已改文本"));
    if (x.rep.patch && (x.rep.patch.cautions_zh || []).length) {
      md.push("- 改后注意：" + x.rep.patch.cautions_zh.join(" / "));
    }
    md.push("");
  }

  /* 依据：来源逐条 */
  md.push("**复查依据（来源逐条）**");
  if (!x.srcLines.length) {
    md.push("- _没有挂来源_");
  } else {
    x.srcLines.forEach((s) => {
      md.push("- `" + s.id + "` [" + s.级别 + "] " + s.kind + " · 可引用：" + s.可引用 + " · 存活：" + s.存活 +
        " · " + String(s.title).slice(0, 40) + (s.url ? "  <" + s.url.split("?")[0] + ">" : ""));
    });
  }
  md.push("");
  md.push("**食材（" + (p.items || []).length + "）**：" + (p.items || []).map((i) => i.food_id + " " + (i.cook_qty || "")).join("；"));
  md.push("");
  md.push("**为什么**：" + String(p.why_zh || "").slice(0, 120));
  md.push("");
  md.push("**注意**：" + (p.cautions_zh || []).join("；"));
  md.push("");
  md.push("---\n");
});

/* 附：来源总表 */
md.push("## 四、来源总表（复查依据的原始事实）\n");
md.push("| 来源 | 级别 | 类型 | 可引用 | 存活 | 标题 |");
md.push("| --- | --- | --- | --- | --- | --- |");
const allSrc = (store.readJson(P.sources, { legacy: [] }).legacy) || [];
allSrc.forEach((s) => {
  const det = srcDetail[s.id] || {};
  const prov = (det.checks && det.checks.provenance) || {};
  const live = prov.live_check || {};
  const url = s.url || "";
  const kind = /\/answer\/\d+/.test(url) ? "知乎回答" : (/\/p\/\d+/.test(url) ? "知乎专栏" : (url ? "搜索页" : "无链接"));
  md.push("| `" + s.id + "` | " + (s.level || "-") + " | " + kind + " | " +
    (citable.has(s.id) ? "✓" : (notCitable.has(s.id) ? "✗" : "-")) + " | " +
    (live.state === "ok" ? "✓" : (live.state === "dead" ? "✗" : (live.state === "unverifiable" ? "?" : "-"))) + " | " +
    String(s.title_zh || "").slice(0, 34) + " |");
});
md.push("");

store.writeText(path.join(P.out, "抽检明细-" + stamp + ".md"), md.join("\n"));

console.log("");
console.log("  抽检明细已生成");
console.log("");
console.log("  方案 " + stat.total + " 条（已发布 " + stat.published + "）");
console.log("  规则抽检：✅ " + stat.rulePass + " / 🟡 " + stat.ruleReview + " / 🔴 " + stat.ruleFail);
console.log("  AI 复核：✅ " + stat.aiPass + " / 🟡 " + stat.aiReview + " / 🔴 " + stat.aiFail);
console.log("  经 AI 返修 " + stat.repaired + " 条");
console.log("  来源 " + stat.srcTotal + " 条（可引用 " + stat.srcCitable + "）");
console.log("");
console.log("  输出：reports/抽检明细-" + stamp + ".md");
console.log("");
