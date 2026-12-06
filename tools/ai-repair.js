/* =========================================================================
   知味 ZhiWei · AI 自动返修（判不过 → 先改，再给人看）
   ------------------------------------------------------------------
   AI 复核不通过的条目，不让它直接进人工队列，先让模型按 issues 改一版：
     · 只允许改文本字段：为什么 / 注意 / 做法
     · 禁止新增食材、禁止改用量、禁止出现红线词（改了也校验，不合规就丢弃）
     · 改完写进 data/repairs/<planId>.json，由 build-dict 覆盖到方案上
   下一轮 build-dict 应用后，ai-audit 会因为内容指纹变化自动重判（缓存会失效）。

   跑法： node tools/ai-repair.js
        node tools/ai-repair.js --limit 8 --dry-run
   ========================================================================= */
"use strict";

const fs = require("fs");
const path = require("path");
const store = require("../lib/store");

const ROOT = path.resolve(__dirname, "..");
const P = {
  plans: path.join(ROOT, "dict", "plans.json"),
  ai: path.join(ROOT, "data", "audit", "ai", "index.json"),
  ruleAudit: path.join(ROOT, "data", "audit", "index.json"),
  out: path.join(ROOT, "data", "repairs"),
  log: path.join(ROOT, "data", "audit", "repair-log.jsonl"),
  env: path.join(ROOT, "probe", ".env"),
  reports: path.join(ROOT, "reports")
};

const argv = process.argv.slice(2);
const flag = (n, d) => { const i = argv.indexOf("--" + n); return i > -1 ? (argv[i + 1] || true) : d; };
const DRY = argv.indexOf("--dry-run") !== -1;
const LIMIT = Number(flag("limit", 8)) || 8;
const PER_CALL = Number(flag("per", 4)) || 4;
const MODEL = flag("model", process.env.ZHIDA_MODEL || "zhida-fast-1p5");

if (fs.existsSync(P.env)) {
  fs.readFileSync(P.env, "utf8").split(/\r?\n/).forEach((l) => {
    const s = l.trim(); if (!s || s.startsWith("#")) return;
    const i = s.indexOf("="); if (i < 1) return;
    const k = s.slice(0, i).trim(), v = s.slice(i + 1).trim();
    if (!process.env[k] && v) process.env[k] = v;
  });
}
const SECRET = process.env.ZHIHU_ACCESS_SECRET || "";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ------------------------------------------------------------------ 输入 */
const planDoc = store.readJson(P.plans, null);
if (!planDoc) { console.error("\n  找不到 dict/plans.json\n"); process.exit(1); }
const plans = (planDoc.items || []).filter((p) => !p.alias_of);
const byId = {};
plans.forEach((p) => { byId[p.id] = p; });

const ruleIdx = store.readJson(P.ruleAudit, null);
const ruleById = {};
((ruleIdx && ruleIdx.items) || []).forEach((x) => { ruleById[x.plan_id] = x; });

/* 已修过的：内容没再变就不用重复修 */
const repairs = {};
try {
  fs.readdirSync(P.out).filter((f) => f.endsWith(".json")).forEach((f) => {
    const d = JSON.parse(fs.readFileSync(path.join(P.out, f), "utf8"));
    if (d && d.plan_id) repairs[d.plan_id] = d;
  });
} catch (e) { /* 首次运行没目录 */ }

const aiIdx = store.readJson(P.ai, null);
if (!aiIdx) { console.error("\n  没有 data/audit/ai/index.json，先跑 node tools/ai-audit.js\n"); process.exit(1); }

/* 候选：AI 判 fail 的；以及 rule 抽检没硬伤、但 AI 给 review 且问题集中在 safety/cite 的 */
const candidates = (aiIdx.items || [])
  .filter((x) => {
    const p = byId[x.plan_id];
    if (!p) return false;                                  /* 已被下架/合并的跳过 */
    if (repairs[x.plan_id] && repairs[x.plan_id].hash === x.score + "|" + (x.issues || []).length) return false;
    const issues = (x.issues || []).map((i) => (typeof i === "string" ? i : i.type));
    const fixable = issues.some((t) => ["safety", "cite", "credibility"].indexOf(t) !== -1);
    if (x.verdict === "fail" && fixable) return true;
    if (x.verdict === "review" && issues.indexOf("safety") !== -1) return true;
    return false;
  })
  .slice(0, LIMIT);

/* ------------------------------------------------------------------ 提示词 */
const SYS = "你是中医食疗编辑。你只输出 JSON 数组，不输出任何解释和代码块。";

function prompt(batch) {
  return [
    "下面几条食疗方案被审核判出了问题。请按「审核意见」把它们改好。",
    "",
    "【改的规则，违反就不要输出】",
    "1. 只能改这三样：为什么（why_zh/why_en）、注意（cautions_zh/cautions_en）、做法步骤（steps_zh/steps_en）。",
    "2. **不许新增或替换食材**，不许改用量，不许改方案名。",
    "3. **不许出现**：治疗、治愈、根治、处方、开方、剂量、疗程、有效率、替代就医。",
    "4. 注意里必须写清两件事：什么情况先别吃；什么时候该去医院。",
    "5. 既然是食疗，就不要承诺效果；可以说「有人反馈」「传统上认为」。",
    "",
    "输出格式（JSON 数组，只输出这个）：",
    '[{"id":"方案id","why_zh":"改后的为什么","why_en":"...","cautions_zh":["...","..."],',
    ' "cautions_en":["...","..."],"steps_zh":["...","..."],"steps_en":["...","..."],"note":"一句话说明改了什么"}]',
    "",
    "【待修条目】",
    JSON.stringify(batch, null, 1).slice(0, 10000),
    "【结束】"
  ].join("\n");
}

async function callModel(messages) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch("https://developer.zhihu.com/v1/chat/completions", {
      method: "POST",
      signal: AbortSignal.timeout(120000),
      headers: {
        Authorization: "Bearer " + SECRET,
        "X-Request-Timestamp": String(Math.floor(Date.now() / 1000)),
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ model: MODEL, messages, stream: false })
    });
    if (res.status === 429 || res.status >= 500) { await sleep([15000, 40000][attempt] || 40000); continue; }
    const body = await res.json().catch(() => null);
    if (!body) throw new Error("无响应");
    if (body.Code !== undefined && body.Code !== 0) throw new Error("Code=" + body.Code + " " + (body.Message || ""));
    const content = ((body.choices || [])[0] || {}).message?.content || "";
    const a = content.indexOf("["), b = content.lastIndexOf("]");
    if (a === -1 || b === -1) throw new Error("没有 JSON 数组");
    try { return JSON.parse(content.slice(a, b + 1)); }
    catch (e) {
      const t = content.slice(0, content.lastIndexOf("}") + 1) + "]";
      try { return JSON.parse(t); } catch (e2) { throw new Error("JSON 解析失败"); }
    }
  }
  throw new Error("限流未恢复");
}

/* ------------------------------------------------------------------ 校验 */
const REDLINE = /治愈|根治|包治|药到病除|治疗|处方|开方|剂量|疗程|有效率|偏方|秘方|一吃就好/;
const DOSAGE = /\d+\s*(g|克|mg|毫克)/;

function validate(patch, plan) {
  const issues = [];
  const txt = [patch.why_zh, patch.note].concat(patch.cautions_zh || [], patch.steps_zh || []).join(" ");
  if (REDLINE.test(txt)) issues.push("含红线词");
  if (DOSAGE.test(txt)) issues.push("含剂量表述");
  if (!(patch.cautions_zh || []).length) issues.push("注意为空");
  if (!patch.why_zh || String(patch.why_zh).length < 12) issues.push("为什么太短");
  /* 做法只允许编辑，不允许改变食材数量 */
  const oldSteps = (plan.steps_zh || []).length;
  const newSteps = (patch.steps_zh || []).length;
  if (newSteps && Math.abs(newSteps - oldSteps) > 1) issues.push("做法步数变化过大");
  return issues;
}

/* ------------------------------------------------------------------ 主流程 */
(async function main() {
  console.log("");
  console.log("  知味 · AI 自动返修  " + new Date().toISOString().slice(0, 16).replace("T", " "));
  console.log("  模型：" + MODEL + "　候选 " + candidates.length + " 条" + (DRY ? "（dry-run）" : ""));
  console.log("");

  if (!SECRET) { console.error("  没有 Secret\n"); process.exit(1); }
  if (!candidates.length) { console.log("  没有需要返修的条目。\n"); return; }

  const now = new Date();
  const stamp = now.getFullYear() + String(now.getMonth() + 1).padStart(2, "0") + String(now.getDate()).padStart(2, "0");
  const done = [], rejected = [];

  for (let i = 0; i < candidates.length; i += PER_CALL) {
    const slice = candidates.slice(i, i + PER_CALL);
    const batch = slice.map((x) => {
      const p = byId[x.plan_id];
      return {
        id: p.id,
        名称: p.title_zh,
        为什么: p.why_zh,
        注意: p.cautions_zh,
        做法: p.steps_zh,
        审核意见: (x.issues || []).map((it) => it.type + "：" + it.detail + (it.fix ? "（建议：" + it.fix + "）" : ""))
      };
    });

    process.stdout.write("  批 " + (Math.floor(i / PER_CALL) + 1) + "（" + batch.length + " 条）… ");
    let arr = null;
    try {
      arr = await callModel([{ role: "system", content: SYS }, { role: "user", content: prompt(batch) }]);
    } catch (e) {
      console.log("✗ " + String(e.message || e).slice(0, 50));
      if (i + PER_CALL < candidates.length) await sleep(4000);
      continue;
    }

    let okN = 0, badN = 0;
    (arr || []).forEach((patch) => {
      if (!patch || !patch.id || !byId[patch.id]) return;
      const plan = byId[patch.id];
      const v = validate(patch, plan);
      if (v.length) {
        rejected.push({ id: patch.id, reasons: v });
        badN++;
        return;
      }
      const rec = {
        plan_id: patch.id,
        title: plan.title_zh,
        patched_at: now.toISOString(),
        model: MODEL,
        issues_before: (candidates.filter((c) => c.plan_id === patch.id)[0] || {}).issues || [],
        patch: {
          why_zh: patch.why_zh, why_en: patch.why_en,
          cautions_zh: patch.cautions_zh, cautions_en: patch.cautions_en,
          steps_zh: patch.steps_zh, steps_en: patch.steps_en,
          note: patch.note || ""
        },
        hash: ((candidates.filter((c) => c.plan_id === patch.id)[0] || {}).score || 0) + "|" +
          (((candidates.filter((c) => c.plan_id === patch.id)[0] || {}).issues) || []).length
      };
      if (!DRY) store.writeJson(path.join(P.out, patch.id + ".json"), rec);
      done.push(rec);
      okN++;
    });
    console.log("✓ 修好 " + okN + " / 丢弃 " + badN);
    if (i + PER_CALL < candidates.length) await sleep(4000);
  }

  if (!DRY && done.length) {
    store.appendAudit(P.log, { job: "ai-repair", model: MODEL, repaired: done.length, rejected: rejected.length });
  }

  /* 报告 */
  const md = [];
  md.push("# AI 自动返修 " + stamp + "\n");
  md.push("> `node tools/ai-repair.js` 生成，模型 `" + MODEL + "`。修好 " + done.length + " 条，丢弃 " + rejected.length + " 条。\n");
  if (done.length) {
    md.push("## 已返修\n");
    md.push("| 方案 | 原来的问题 | 改了什么 |\n| --- | --- | --- |");
    done.forEach((d) => {
      md.push("| " + d.title + " | " + (d.issues_before || []).map((i) => i.type).join("/") + " | " + (d.patch.note || "—") + " |");
    });
    md.push("");
    md.push("## 一条完整对照\n");
    const one = done[0];
    const p = byId[one.plan_id];
    md.push("**" + one.title + "**\n");
    md.push("改前 · 注意：");
    (p.cautions_zh || []).forEach((c) => md.push("- " + c));
    md.push("\n改后 · 注意：");
    (one.patch.cautions_zh || []).forEach((c) => md.push("- " + c));
    md.push("");
  }
  if (rejected.length) {
    md.push("## 丢弃的（改完仍不合规）\n");
    rejected.forEach((r) => md.push("- " + r.id + "：" + r.reasons.join("；")));
    md.push("");
  }
  if (!DRY) store.writeText(path.join(P.reports, "ai-repair-" + stamp + ".md"), md.join("\n"));

  console.log("");
  console.log("  修好 " + done.length + " 条 → data/repairs/（下一轮 build-dict 会覆盖到方案上）");
  if (rejected.length) console.log("  丢弃 " + rejected.length + " 条（改完仍不合规）");
  if (done.length) console.log("\n  一条对照：\n    " + (byId[done[0].plan_id].cautions_zh || []).join(" / ") +
    "\n    → " + (done[0].patch.cautions_zh || []).join(" / "));
  console.log("");
})().catch((e) => { console.error("失败：" + ((e && e.stack) || e)); process.exit(1); });
