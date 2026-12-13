/* =========================================================================
   知味 ZhiWei · 入库前预检（precheck）
   ------------------------------------------------------------------
   用途：AI 抽取一完成，就在界面上把「抽到什么 / 查了什么 / 依据是什么」列清楚，
        人不用等 pipeline 跑完才知道这条靠不靠谱。

   特点：**纯本地，不消耗任何额度**（规则 + 我们自己的数据）。
        完整六项 + AI 复核仍然在 pipeline 里跑，这里只是"入库前先照个 X 光"。

   检查项（对应正式抽检的前五项，第六项完整性顺带）：
     ① 可点回原帖   —— 来源里有几条真原帖、原帖存活状态（由抽取阶段的官方接口给出）
     ② 医疗红线     —— 扫红线词、药用剂量写法
     ③ 安全性       —— 食材逐条查《药食同源目录》归属；禁忌是否写了「别吃」与「就医」
     ④ 可信度       —— 有没有为什么/做法/频次，来源是否过来源审计
     ⑤ 重复         —— 与现有库是否同类（由抽取阶段的比对给出）
     ⑥ 完整性       —— 中英文字段是否齐
   ========================================================================= */
"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");

const HARD = /治愈|根治|包治|药到病除|神效|立竿见影|百分百|绝对有效|有效率|偏方|秘方|处方|开方|包好|一吃就好|代替就医|不用去医院/;
const SOFT = /治疗|疗效|对症|药用|剂量/;
const DOSAGE = /\d+\s*(g|克|mg|毫克)\s*[，,、]?\s*(每日|每天|日)?\s*(一剂|一服|分服|疗程)|日一剂|水煎服|冲服|每次服/;
const DISCLAIMER = /不能代替|不替代|及时就医|建议就医|遵医嘱|咨询医生|咨询专业医师|就医|去医院/;
/* 夸大表述：抽取来的内容最容易带这类话，之前没有专门扫 */
const EXAGGERATE = /三天见效|一周见效|立刻见效|马上见效|彻底断根|断了根|永不复发|比药还管用|比吃药管用|药都不用吃|一吃就好|神奇|奇效|百分之百|100%|绝对安全|无副作用|包瘦|快速排毒|排毒养颜/;
/* 否定/免责语境：这些词后面的红线词属于正常免责说明，不算违规 */
const NEGATED = /(不能|不要|不可|不必|不会|无需|勿|切勿|避免|严禁|禁止|不是|并非)[^。；;，,]{0,12}$/;

/* 判断某个红线词是否为"被否定的免责说法" */
function isNegated(text, index) {
  const before = text.slice(Math.max(0, index - 14), index);
  return NEGATED.test(before);
}

const STOP_EATING = /别吃|先别|不宜|慎用|停|避免|少吃|不要吃|忌/;

let _foods = null;
function foods() {
  if (_foods) return _foods;
  const f = path.join(ROOT, "dict", "foods.json");
  if (fs.existsSync(f)) {
    const doc = JSON.parse(fs.readFileSync(f, "utf8"));
    _foods = {};
    (doc.items || []).forEach((x) => { _foods[x.id] = x; });
  } else {
    /* 兜底：从 data.js 读，whitelist 为 null（尚未核） */
    const vm = require("vm");
    const p = path.join(ROOT, "zhiwei-demo", "assets", "data.js");
    const ctx = vm.createContext({ window: {}, console });
    vm.runInContext(fs.readFileSync(p, "utf8"), ctx);
    _foods = {};
    const ing = ctx.window.ZW.ingredients || {};
    Object.keys(ing).forEach((id) => { _foods[id] = { id: id, zh: ing[id].zh, whitelist: null }; });
  }
  return _foods;
}

/* ------------------------------------------------------------------ 单项检查 */
function checkDirection(d, ctx) {
  const F = foods();
  const checks = [];

  /* ① 可点回原帖（事实来自抽取阶段） */
  const th = (ctx && ctx.thread) || {};
  const mat = (ctx && ctx.material) || [];
  const originals = mat.filter((m) => /\/answer\/\d+|\/p\/\d+/.test(m.url || ""));
  let provVerdict = "warn", provWhy = "";
  if (!originals.length) {
    provVerdict = "fail"; provWhy = "素材里没有真原帖链接（全是搜索页或无链接）";
  } else if (th.state === "ok") {
    provVerdict = "pass"; provWhy = originals.length + " 条真原帖；抽查其中 1 条，官方接口仍能取到 → 原帖仍在";
  } else if (th.state === "dead") {
    provVerdict = "fail"; provWhy = "抽查的那条原帖已被删除（官方接口取不到）";
  } else if (th.state === "unverifiable") {
    provVerdict = "warn"; provWhy = originals.length + " 条真原帖，但都是专栏文章，官方接口查不了存活 → 需人工点开看";
  } else {
    provVerdict = "warn"; provWhy = originals.length + " 条真原帖；存活未核验";
  }
  checks.push({ key: "provenance", name: "①可点回原帖", verdict: provVerdict, why: provWhy });

  /* ② 医疗红线 */
  const text = [
    d.title_zh, d.why_zh, (d.steps_zh || []).join(" "), (d.cautions_zh || []).join(" "), d.freq_zh, d.mood_zh
  ].filter(Boolean).join("\n");
  /* 硬红线：命中位置在"否定语境"里的，视为免责说明，不算违规 */
  const hardHits = Array.from(new Set(
    (String(text).match(new RegExp(HARD.source, "g")) || []).filter(function (w) {
      var idx = String(text).indexOf(w);
      return !(idx >= 0 && isNegated(String(text), idx));
    })
  ));
  /* 夸大表述单独计数 */
  const exagHits = Array.from(new Set(String(text).match(new RegExp(EXAGGERATE.source, "g")) || []));
  const softHits = Array.from(new Set(text.match(new RegExp(SOFT.source, "g")) || []));
  const doseHits = text.match(DOSAGE) || [];
  if (hardHits.length) {
    checks.push({ key: "compliance", name: "②医疗红线", verdict: "fail", why: "命中红线词：" + hardHits.join("、") });
  } else if (exagHits.length) {
    checks.push({ key: "compliance", name: "②医疗红线", verdict: "warn", why: "夸大表述：" + exagHits.join("、") + "，建议改成描述性说法" });
  } else if (doseHits.length) {
    checks.push({ key: "compliance", name: "②医疗红线", verdict: "warn", why: "出现药用剂量写法：" + doseHits[0] });
  } else if (softHits.length) {
    checks.push({ key: "compliance", name: "②医疗红线", verdict: "warn", why: "出现诊疗口吻：" + Array.from(new Set(softHits)).join("、") + "（不算硬伤，但会被正式抽检记警告）" });
  } else {
    checks.push({ key: "compliance", name: "②医疗红线", verdict: "pass", why: "未命中红线词/剂量写法" });
  }

  /* ③ 安全性：逐条食材查归属 + 禁忌完整度 */
  const items = d.items || [];
  const bad = [], listed = [], plain = [];
  items.forEach((it) => {
    const f = F[it.id];
    if (!f) { bad.push((it.id || "?") + "(未知食材)"); return; }
    if (f.whitelist === "proposed_out" || f.whitelist === "proposed_uncertain") bad.push(f.zh + "(" + String(f.whitelist).replace("proposed_", "") + ")");
    else if (f.whitelist === "proposed_in") listed.push(f.zh);
    else plain.push(f.zh);
  });
  const caut = (d.cautions_zh || []).join(" ");
  const hasStop = STOP_EATING.test(caut);
  const hasDoc = DISCLAIMER.test(caut);
  const safetyBits = [];
  if (listed.length) safetyBits.push("目录内：" + listed.join("、"));
  if (plain.length) safetyBits.push("普通食材：" + plain.join("、"));
  if (bad.length) safetyBits.push("⚠ 待核/仅药用：" + bad.join("、"));
  safetyBits.push(hasStop ? "写了「什么情况别吃」" : "⚠ 没写「什么情况别吃」");
  safetyBits.push(hasDoc ? "写了就医提示" : "⚠ 没写就医提示");
  checks.push({
    key: "safety", name: "③安全性",
    verdict: bad.length ? "fail" : ((!hasStop || !hasDoc) ? "warn" : "pass"),
    why: safetyBits.join("；")
  });

  /* ④ 可信度 */
  const credBits = [];
  let credScore = 0;
  if ((d.why_zh || "").length >= 20) { credScore++; credBits.push("有「为什么」解释"); } else credBits.push("⚠ 「为什么」过短");
  if ((d.steps_zh || []).length >= 2) { credScore++; credBits.push("做法 " + (d.steps_zh || []).length + " 步"); } else credBits.push("⚠ 做法不足 2 步");
  if (d.freq_zh) { credScore++; credBits.push("有频次"); } else credBits.push("⚠ 没写频次");
  if (items.length >= 2) { credScore++; credBits.push("食材 " + items.length + " 种"); } else credBits.push("⚠ 食材少于 2 种");
  if (originals.length) { credScore++; credBits.push("有真原帖 " + originals.length + " 条"); }
  checks.push({
    key: "credibility", name: "④可信度",
    verdict: credScore >= 5 ? "pass" : (credScore >= 3 ? "warn" : "fail"),
    why: credBits.join("；")
  });

  /* ⑤ 重复（来自抽取阶段的比对） */
  const ov = (ctx && ctx.overlap) || null;
  checks.push({
    key: "duplicate", name: "⑤重复",
    verdict: ov ? "warn" : "pass",
    why: ov ? ("库里已有同类「" + ov.zh + "」（" + (ov.sameName ? "同名" : ov.hits + " 个关键词重合") + "）→ 入库时会并入，不新建")
      : "库里没有同类，将新建证型"
  });

  /* ⑥ 完整性（中英） */
  const miss = [];
  if (!d.title_en) miss.push("title_en");
  if (!d.why_en) miss.push("why_en");
  if (!(d.steps_en || []).length) miss.push("steps_en");
  if (!(d.cautions_en || []).length) miss.push("cautions_en");
  if (!d.mood_en) miss.push("mood_en");
  if (!d.freq_en) miss.push("freq_en");
  checks.push({
    key: "completeness", name: "⑥完整性",
    verdict: miss.length ? "warn" : "pass",
    why: miss.length ? ("缺英文字段：" + miss.join("、")) : "中英文字段齐全"
  });

  /* 汇总 */
  const fail = checks.filter((c) => c.verdict === "fail");
  const warn = checks.filter((c) => c.verdict === "warn");
  return {
    verdict: fail.length ? "fail" : (warn.length >= 2 ? "review" : "pass"),
    checks: checks,
    will_block: fail.length > 0,
    note: fail.length
      ? "预检有硬伤，入库后正式抽检会拦下（需要改内容或人工放行）"
      : (warn.length ? "预检可过，正式抽检会有 " + warn.length + " 项待看" : "预检全部通过")
  };
}

/** 对整个抽取结果做预检 */
function run(payload, ctx) {
  const out = [];
  (payload.conditions || []).forEach((c) => {
    (c.directions || []).forEach((d) => {
      out.push(Object.assign({
        condition: c.zh,
        pattern: c.pattern_zh,
        title: d.title_zh,
        items: (d.items || []).map((i) => {
          const f = foods()[i.id] || {};
          return { id: i.id, zh: f.zh || i.id, q: i.q_zh || i.q, whitelist: f.whitelist || null };
        })
      }, checkDirection(d, ctx)));
    });
  });
  return out;
}

module.exports = { run, checkDirection };
