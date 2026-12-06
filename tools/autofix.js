/* =========================================================================
   知味 ZhiWei · 自动修正层（autofix）
   ------------------------------------------------------------------
   抽检不能只判「这条有问题」，还要能吐出**已经改好的版本**，人只做最后判断。

   处理对象：dict/imports/*.json（AI 抽取来的候选）
   产出：同名 .fixed.json（改好的 payload + 逐条 diff），原文件保持不动（raw 可回溯）

   能自动改的（确定性规则）：红线词、药用剂量表述、占位符标题、白名单外食材、空英文字段
   不能自动改的（留给人）：证型判断、药材归属、临床边界

   跑法： node tools/autofix.js
        node tools/autofix.js --dry-run
   ========================================================================= */
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const store = require("../lib/store");

const ROOT = path.resolve(__dirname, "..");
const P = {
  imports: path.join(ROOT, "dict", "imports"),
  base: path.join(ROOT, "zhiwei-demo", "assets", "data.js"),
  log: path.join(ROOT, "data", "audit", "autofix-log.jsonl"),
  index: path.join(ROOT, "data", "audit", "autofix", "index.json"),
  reports: path.join(ROOT, "reports")
};

const DRY = process.argv.indexOf("--dry-run") !== -1;

/* ------------------------------------------------------------------ 词替换规则 */
/* 原则：把「宣称疗效 / 诊疗口吻」改成「饮食表述」。
   替换后必须读得通 —— 「改善方向手脚冰凉」「饮食参考很高」这种就是修的太糙。 */
const WORD_FIXES = [
  { re: /治愈|根治|包治|药到病除|一吃就好/g, to: "改善", rule: "redline" },
  /* 「有效率很高」这类整句宣称直接删掉，不要硬换成别的词（会变成「效果很高」这种别扭话） */
  { re: /\s*[，,]?\s*(有效率|总有效率)[^，。；;]*/g, to: "", rule: "redline" },
  { re: /疗效/g, to: "效果", rule: "redline" },
  { re: /治疗/g, to: "调理", rule: "redline" },
  { re: /处方|开方/g, to: "方案", rule: "redline" },
  { re: /偏方|秘方/g, to: "家常做法", rule: "redline" },
  { re: /剂量/g, to: "用量", rule: "redline" },
  { re: /(一定|绝对|保证)有效/g, to: "有人反馈说", rule: "redline" },
  { re: /主治|对症/g, to: "适合", rule: "redline" }
];

/* 药用剂量表述 → 烹饪用量（顺序有讲究：整句先匹配，再看零散词） */
const DOSAGE_FIXES = [
  /* 「每日一剂 / 日一剂 / 一服」整体替换，避免留下孤零零的「日」 */
  { re: /(?:每[日天]|日)?\s*一[剂服]/g, to: "每天一次", rule: "dosage" },
  { re: /\d+\s*(g|克|mg|毫克)\s*[，,]?\s*分?\s*(服|两次|三次)/g, to: "适量", rule: "dosage" },
  { re: /水煎服|冲服/g, to: "煮水喝", rule: "dosage" },
  { re: /每次服\s*[^；;。]*/g, to: "按日常用量", rule: "dosage" },
  { re: /疗程/g, to: "坚持一段时间", rule: "dosage" },
  /* 「疗程两周」→「坚持一段时间」；避免出现「坚持一段时间两周」这种叠字 */
  { re: /坚持一段时间\s*[0-9一二三四五六七八九十]+\s*[周天日月]/g, to: "坚持一段时间", rule: "dosage" }
];

/* 占位符 */
const PLACEHOLDER_TITLE = /^方向名\s*\d|^<.*>$|^病症中文名$|^\.\.\.$/;

/* ------------------------------------------------------------------ 工具 */
function loadFoods() {
  const ctx = vm.createContext({ window: {}, console });
  vm.runInContext(fs.readFileSync(P.base, "utf8"), ctx);
  const set = {};
  Object.keys(ctx.window.ZW.ingredients || {}).forEach((id) => {
    const f = ctx.window.ZW.ingredients[id];
    if (f && f.zh) set[f.zh] = id;
  });
  return set;
}

function fixText(str, diff, where) {
  let out = String(str == null ? "" : str);
  const before = out;
  WORD_FIXES.concat(DOSAGE_FIXES).forEach((r) => {
    if (r.re.test(out)) {
      out = out.replace(r.re, r.to);
      /* 重置 lastIndex（g 正则的坑） */
      r.re.lastIndex = 0;
    }
  });
  if (out !== before) {
    diff.push({ where, field: "text", rule: "word", before: before.slice(0, 80), after: out.slice(0, 80) });
  }
  return out;
}

/* ------------------------------------------------------------------ 主处理 */
function autofixPayload(payload, foods, ctxInfo) {
  const diff = [];
  const notes = [];
  const out = JSON.parse(JSON.stringify(payload || {}));

  (out.conditions || []).forEach((c) => {
    /* 症状层文本 */
    ["zh", "pattern_zh", "read_zh", "pattern_en", "read_en"].forEach((f) => {
      if (typeof c[f] === "string") c[f] = fixText(c[f], diff, "condition." + (c.id || c.zh) + "." + f);
    });

    (c.directions || []).forEach((d) => {
      const dtag = "direction." + (d.id || d.title_zh);

      /* 先剔白名单外食材 —— 标题要用「剩下的」食材命名，才能不出现被剔掉的怪名字 */
      const before = (d.items || []).length;
      const dropped = [];
      d.items = (d.items || []).filter((it) => {
        const name = it.name || it.zh || it.id || "";
        const known = foods[name] || foods[it.id] || it.id;
        if (!known) { dropped.push(name); return false; }
        return true;
      });
      if (dropped.length) {
        diff.push({
          where: dtag, field: "items", rule: "unknown_food",
          before: "含 " + dropped.join("、"), after: "剔除，剩 " + d.items.length + " 种"
        });
      }

      /* 标题占位符 → 用剩下的食材命名 */
      if (PLACEHOLDER_TITLE.test(String(d.title_zh || "").trim())) {
        const names = d.items.map((i) => i.name || i.zh || "").filter(Boolean).slice(0, 2);
        const newTitle = names.length ? names.join("") + "汤" : (c.zh || "日常") + "食疗方";
        diff.push({ where: dtag, field: "title_zh", rule: "placeholder", before: d.title_zh, after: newTitle });
        d.title_zh = newTitle;
        if (PLACEHOLDER_TITLE.test(String(d.title_en || "").trim())) {
          d.title_en = newTitle;
          diff.push({ where: dtag, field: "title_en", rule: "placeholder", before: "(占位)", after: newTitle });
        }
      }

      /* 各文本字段 */
      ["why_zh", "freq_zh", "why_en", "freq_en", "mood_zh", "mood_en"].forEach((f) => {
        if (typeof d[f] === "string") d[f] = fixText(d[f], diff, dtag + "." + f);
      });
      ["steps_zh", "steps_en", "cautions_zh", "cautions_en"].forEach((f) => {
        if (Array.isArray(d[f])) d[f] = d[f].map((s, i) => fixText(s, diff, dtag + "." + f + "[" + i + "]"));
      });

      /* 修完还带克数的步骤 → 提醒人工改成烹饪用量 */
      const gramInSteps = (d.steps_zh || []).filter((s) => /\d+\s*(g|克)/.test(s));
      if (gramInSteps.length) {
        notes.push(dtag + "：做法里还有 " + gramInSteps.length + " 处写克数（" + gramInSteps[0].slice(0, 18) + "…），建议改成「几片/几颗」");
      }

      if (d.items.length < 2) {
        notes.push(dtag + "：剔除后食材不足 2 种，需人工补");
      }

      /* 空英文字段：留标记，不强造翻译 */
      const needEn = [];
      if (!d.title_en) needEn.push("title_en");
      if (!d.why_en) needEn.push("why_en");
      if (!(d.steps_en || []).length) needEn.push("steps_en");
      if (!(d.cautions_en || []).length) needEn.push("cautions_en");
      if (needEn.length) {
        notes.push(dtag + "：缺英文 " + needEn.join("/") + "，需人工补");
        d._needs_en = needEn;
      }
    });

    if (!c.keywords || !c.keywords.length) {
      notes.push((c.zh || c.id) + "：关键词为空，已用病症名兜底");
      c.keywords = [c.zh].filter(Boolean);
      diff.push({ where: "condition." + (c.id || c.zh), field: "keywords", rule: "empty_keywords", before: "(空)", after: c.zh });
    }
  });

  return { payload: out, diff: diff, notes: notes };
}

/* ------------------------------------------------------------------ 单个文件 */
/* 供 server.js 的 AI 抽取接口直接调用：读完改完，写 .fixed.json */
function fixOne(fullPath, opts) {
  const dry = !!(opts && opts.dry);
  const doc = store.readJson(fullPath, null);
  if (!doc || !doc.payload) return { ok: false, error: "文件里没有 payload" };

  const f = path.basename(fullPath);
  const foods = loadFoods();
  const r = autofixPayload(doc.payload, foods, { file: f });
  const fixedName = f.replace(/\.json$/, "") + ".fixed.json";

  const fixed = Object.assign({}, doc, {
    _autofixed_at: new Date().toISOString(),
    _autofix_rule_version: "v1",
    _raw_payload: dry ? undefined : doc.payload,
    payload: r.payload,
    autofix: { count: r.diff.length, diff: r.diff, notes: r.notes }
  });
  if (!dry) {
    store.writeJson(path.join(path.dirname(fullPath), fixedName), fixed);
    if (r.diff.length) {
      store.appendAudit(P.log, {
        job: "autofix", file: f, diff: r.diff.length,
        rules: Array.from(new Set(r.diff.map((x) => x.rule)))
      });
    }
  }
  return { ok: true, file: f, fixed: fixedName, count: r.diff.length, diff: r.diff, notes: r.notes };
}

/* ------------------------------------------------------------------ 主流程 */
function main() {
  const foods = loadFoods();

  /* 自检：用一条「脏样本」证明规则有效（不污染数据） */
  if (process.argv.indexOf("--selftest") !== -1) {
    const dirty = {
      conditions: [{
        id: "demo", zh: "手脚冰凉", pattern_zh: "偏阳虚，可治疗",
        read_zh: "这个方子能治愈手脚冰凉，有效率很高。",
        keywords: [],
        directions: [{
          id: "d1", title_zh: "方向名1", title_en: "方向名1",
          why_zh: "此方治疗气血不足，疗效显著。",
          freq_zh: "每日一剂，疗程两周",
          steps_zh: ["水煎服，日一剂", "每日服 6 g"],
          cautions_zh: [],
          steps_en: [], cautions_en: [], why_en: "",
          items: [{ name: "生姜", q: "3 片" }, { name: "龙涎香", q: "少许" }]
        }]
      }]
    };
    const r = autofixPayload(dirty, foods, { file: "selftest" });
    console.log("");
    console.log("  自动修正自检（拿一条故意写脏的内容跑一遍）");
    console.log("");
    console.log("  " + "规则".padEnd(14) + "位置".padEnd(26) + "改前 → 改后");
    console.log("  " + "-".repeat(96));
    r.diff.forEach((d) => {
      console.log("  " + String(d.rule).padEnd(14) +
        String(d.where + "." + d.field).slice(0, 24).padEnd(26) +
        String(d.before).slice(0, 24) + " → " + String(d.after).slice(0, 24));
    });
    console.log("");
    console.log("  修正 " + r.diff.length + " 处，需人工 " + r.notes.length + " 项：");
    r.notes.forEach((n) => console.log("    · " + n));
    console.log("");
    console.log("  修正后的正文：");
    const d0 = r.payload.conditions[0];
    console.log("    " + d0.pattern_zh + " / " + d0.read_zh);
    console.log("    " + d0.directions[0].title_zh + "：" + d0.directions[0].why_zh);
    console.log("    " + d0.directions[0].steps_zh.join("；"));
    console.log("");
    return;
  }

  if (!fs.existsSync(P.imports)) {
    console.log("\n  没有 dict/imports 目录，跳过。\n");
    return;
  }
  const files = fs.readdirSync(P.imports).filter((f) => f.endsWith(".json") && !f.endsWith(".fixed.json") && !f.endsWith(".tmp"));
  console.log("");
  console.log("  知味 · 自动修正  " + (DRY ? "【dry-run】" : ""));
  console.log("  候选文件 " + files.length + " 个");
  console.log("");

  const index = { at: new Date().toISOString(), files: [] };
  let totalDiff = 0, totalNotes = 0, touched = 0;

  files.forEach((f) => {
    const r = fixOne(path.join(P.imports, f), { dry: DRY });
    if (!r.ok) return;

    if (r.count) touched++;
    totalDiff += r.count;
    totalNotes += r.notes.length;

    console.log("  " + f + "  →  修正 " + r.count + " 处" + (r.notes.length ? "，待人工 " + r.notes.length + " 项" : ""));
    (r.diff || []).slice(0, 4).forEach((d) => {
      console.log("      [" + d.rule + "] " + d.where + "." + d.field + "：" + String(d.before).slice(0, 30) + " → " + String(d.after).slice(0, 30));
    });
    if (r.count > 4) console.log("      …还有 " + (r.count - 4) + " 处");

    index.files.push({ file: f, fixed: r.fixed, diff: r.count, notes: r.notes });
  });

  if (!DRY) store.writeJson(P.index, index);

  console.log("");
  console.log("  合计：修正 " + totalDiff + " 处，涉及 " + touched + " 个文件；需人工处理 " + totalNotes + " 项");
  if (!DRY) {
    console.log("  产出：dict/imports/*.fixed.json（原始 .json 保持不变）");
    console.log("        data/audit/autofix/index.json   data/audit/autofix-log.jsonl");
  }
  console.log("");
}

if (require.main === module) main();

module.exports = { fixOne, autofixPayload };
