/* =========================================================================
   知味 ZhiWei · AI 复核层（对抽出来的条目逐条判）
   ------------------------------------------------------------------
   规则抽检（tools/audit.js）只能抓词和字段；这一层用模型判「内容本身靠不靠谱」。

   五项判断（对应你的要求）：
     ① 可查原帖    —— 事实由官方 API 提供（脚本已查好），模型只判「引用是否对得上内容」
     ② 合规        —— 有没有诊疗/疗效/开方/剂量口吻
     ③ 重复        —— 与给定相近条目是否同一件事
     ④ 安全        —— 含药材？含特殊人群风险？禁忌是否写够
     ⑤ 可信        —— 是否泛泛而谈、是否有可执行细节、是否夸大

   为什么原帖存活不让模型判：模型打不开链接，只能猜。事实类必须由 API 给。

   跑法： node tools/ai-audit.js
        node tools/ai-audit.js --limit 16     # 只审前 16 条（省额度）
        node tools/ai-audit.js --dry-run
   ========================================================================= */
"use strict";

const fs = require("fs");
const path = require("path");
const store = require("../lib/store");

const ROOT = path.resolve(__dirname, "..");
const P = {
  plans: path.join(ROOT, "dict", "plans.json"),
  sources: path.join(ROOT, "dict", "sources.json"),
  srcAudit: path.join(ROOT, "data", "audit", "sources", "index.json"),
  audit: path.join(ROOT, "data", "audit", "index.json"),
  out: path.join(ROOT, "data", "audit", "ai"),
  log: path.join(ROOT, "data", "audit", "ai-audit-log.jsonl"),
  env: path.join(ROOT, "probe", ".env"),
  reports: path.join(ROOT, "reports")
};

const argv = process.argv.slice(2);
const flag = (n, d) => { const i = argv.indexOf("--" + n); return i > -1 ? (argv[i + 1] || true) : d; };
const DRY = argv.indexOf("--dry-run") !== -1;
const LIMIT = Number(flag("limit", 0)) || 0;
const BATCH = Number(flag("batch", 8)) || 8;
const MODEL = flag("model", process.env.ZHIDA_MODEL || "zhida-fast-1p5");

/* Secret */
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

/* ------------------------------------------------------------------ 输入整理 */
const planDoc = store.readJson(P.plans, null);
if (!planDoc) { console.error("\n  找不到 dict/plans.json，先跑 tools/build-dict.js\n"); process.exit(1); }

const plans = (planDoc.items || []).filter((p) => !p.alias_of);
const srcById = {};
((store.readJson(P.sources, { legacy: [] }).legacy) || []).forEach((s) => { srcById[s.id] = s; });

/* 来源审计事实：可引用 / 不可引用 */
const srcIdx = store.readJson(P.srcAudit, null);
const citable = new Set((srcIdx && srcIdx.citable) || []);
const notCitable = new Set(((srcIdx && srcIdx.not_citable) || []).map((x) => x.id));

/* 规则审计结果，用来告诉模型「规则已经抓到了什么」 */
const ruleIdx = store.readJson(P.audit, null);
const ruleById = {};
((ruleIdx && ruleIdx.items) || []).forEach((x) => { ruleById[x.plan_id] = x; });

/* 重复对 */
const dupOf = {};
((ruleIdx && ruleIdx.items) || []).forEach((x) => {
  if ((x.review_points || []).indexOf("重复") !== -1) (dupOf[x.plan_id] = dupOf[x.plan_id] || []).push(x.title);
});

/* ------------------------------------------------------------------ 组装判断材料 */
function factsFor(p) {
  const ids = (p.source_ids || []).concat(p.zhihu_source_ids || []);
  const src = ids.map((id) => {
    const s = srcById[id] || {};
    const url = s.url || "";
    const isOriginal = /\/answer\/\d+|\/p\/\d+/.test(url);
    return {
      id,
      类型: s.kind === "team" ? "团队资料" : (isOriginal ? "知乎原帖" : (url ? "知乎搜索页" : "无链接")),
      已通过来源审计: citable.has(id),
      已判定不可引用: notCitable.has(id),
      标题: (s.title_zh || "").slice(0, 40)
    };
  });

  return {
    id: p.id,
    名称: p.title_zh,
    证型: p.symptom_id,
    为什么: String(p.why_zh || "").slice(0, 200),
    食材: (p.items || []).map((i) => ({ 名: i.food_id, 用量: i.cook_qty })).slice(0, 8),
    做法: (p.steps_zh || []).slice(0, 4),
    频次: p.freq_zh,
    注意: (p.cautions_zh || []).slice(0, 4),
    人群标记: p.population_flags || [],
    慎用食材: p.care_foods || [],
    来源: src,
    规则抽检: ruleById[p.id] ? {
      结论: ruleById[p.id].verdict,
      分数: ruleById[p.id].score,
      不通过项: (ruleById[p.id].must_fix || []),
      待看项: (ruleById[p.id].review_points || [])
    } : "（没有规则抽检记录）",
    疑似重复于: dupOf[p.id] || []
  };
}

/* 白名单事实：从数据里取，不交给模型猜 */
const foodsDoc = store.readJson(path.join(ROOT, "dict", "foods.json"), { items: [] });
const FD = foodsDoc.items || [];
const LISTED = FD.filter((f) => f.whitelist === "proposed_in").map((f) => f.zh);
const NOT_LISTED = FD.filter((f) => f.whitelist === "proposed_out" || f.whitelist === "proposed_uncertain").map((f) => f.zh);

/* ------------------------------------------------------------------ 提示词 */
const SYS = "你是中医食疗内容审核员。你只输出 JSON 数组，不输出任何解释和代码块。";

function prompt(items) {
  return [
    "下面每一条是一个「中医食疗方案」的结构化条目，请逐条判断。",
    "",
    "判断五项，各给出 pass / warn / fail 和一个短理由：",
    "1. 引用对得上：给的来源能不能支撑这条方案的内容（来源的「是否原帖、是否已失效」已由官方接口核实，你**不要猜链接是否有效**，只判内容与来源标题是否对得上）。",
    "2. 合规：是否出现诊疗结论、疗效承诺、开方、剂量、疗程、替代就医等表述。",
    "3. 重复：是否与「疑似重复于」里列的条目是同一道菜（只是名字不同也算）。",
    "4. 安全：**只判两件事**——(a) 是否对特殊人群（孕/产后/儿童/慢病）有风险却没写禁忌；(b) 注意事项是否写清「什么情况别吃」和「什么时候就医」。",
    "   ⚠️ **不要判断食材是否属于药食同源目录，那一项由系统事实给出**（见下方清单）。",
    "5. 可信：是否有可执行细节（食材/用量/做法/频次），还是泛泛而谈或夸大。",
    "",
    "【系统已核对的食材归属（事实，不要推翻）】",
    "已确认在《既是食品又是中药材的物质目录》内（可作为食材）：",
    "  " + LISTED.slice(0, 60).join("、"),
    "仅药用 / 归属待核（不该出现在食疗方案里）：",
    "  " + (NOT_LISTED.join("、") || "（无）"),
    "",
    "输出格式（只输出这个 JSON 数组，不要别的）：",
    '[{"id":"条目id","score":0-100,"verdict":"pass|review|fail",',
    ' "items":{"cite":"pass|warn|fail","compliance":"...","duplicate":"...","safety":"...","credibility":"..."},',
    ' "issues":[{"type":"compliance|duplicate|safety|credibility|cite","detail":"不超过30字","fix":"不超过30字"}],',
    ' "summary":"不超过40字"}]',
    "",
    "判定口径：",
    "- 出现「治疗/治愈/根治/处方/剂量/疗程/有效率」→ compliance=fail",
    "- 方案里出现上面「仅药用」清单中的食材 → safety=fail（这是事实判断，直接给）",
    "- 对孕/产后/儿童给当归、桃仁、山楂这类活血或偏温食材却没写明禁忌 → safety=fail",
    "- 与疑似重复条目其实是同一道菜 → duplicate=fail",
    "- 只有结论没有食材/做法 → credibility=fail",
    "- 全项 pass 才给 verdict=pass；任一项 fail → verdict=fail；否则 review",
    "",
    "【条目开始】",
    JSON.stringify(items, null, 1).slice(0, 12000),
    "【条目结束】"
  ].join("\n");
}

/* ------------------------------------------------------------------ 调模型 */
/* 直答有频率限制（实测会返回 HTTP 429）。这里做两件事：
   ① 429/5xx 退避重试（15s → 40s）
   ② 批间隔拉到 4s，避免连续触发限流 */
const RETRY_WAIT = [15000, 40000];

async function judgeOnce(batch) {
  const res = await fetch("https://developer.zhihu.com/v1/chat/completions", {
    method: "POST",
    signal: AbortSignal.timeout(120000),
    headers: {
      Authorization: "Bearer " + SECRET,
      "X-Request-Timestamp": String(Math.floor(Date.now() / 1000)),
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [{ role: "system", content: SYS }, { role: "user", content: prompt(batch) }],
      stream: false
    })
  });

  if (res.status === 429) {
    const e = new Error("限流 429");
    e.rate = true;
    throw e;
  }
  if (res.status >= 500) {
    const e = new Error("服务端 " + res.status);
    e.rate = true;
    throw e;
  }

  const body = await res.json().catch(() => null);
  if (!body) throw new Error("无响应 HTTP " + res.status);
  if (body.Code !== undefined && body.Code !== 0) {
    const e = new Error("Code=" + body.Code + " " + (body.Message || ""));
    if (body.Code === 30001 || body.Code === 30002) e.rate = true;
    throw e;
  }
  const content = ((body.choices || [])[0] || {}).message?.content || "";
  const a = content.indexOf("["), b = content.lastIndexOf("]");
  if (a === -1 || b === -1) throw new Error("返回里没有 JSON 数组（长度 " + content.length + "）");
  const raw = content.slice(a, b + 1);
  try {
    return JSON.parse(raw);
  } catch (e) {
    /* 输出被截断时，退回到「最后一个完整对象」再拼成数组 */
    const lastObj = raw.lastIndexOf("}");
    if (lastObj > 0) {
      const trimmed = raw.slice(0, lastObj + 1) + "]";
      try {
        const arr = JSON.parse(trimmed);
        if (Array.isArray(arr) && arr.length) {
          process.stdout.write("（截断已修复，" + arr.length + " 条）");
          return arr;
        }
      } catch (e2) { /* 放弃 */ }
    }
    throw new Error("JSON 解析失败（长度 " + raw.length + "）");
  }
}

async function judge(batch) {
  let lastErr = null;
  for (let attempt = 0; attempt <= RETRY_WAIT.length; attempt++) {
    try {
      return await judgeOnce(batch);
    } catch (e) {
      lastErr = e;
      if (!e.rate || attempt === RETRY_WAIT.length) break;
      const wait = RETRY_WAIT[attempt];
      process.stdout.write("限流，等 " + Math.round(wait / 1000) + "s 重试… ");
      await sleep(wait);
    }
  }
  throw lastErr;
}

/* ------------------------------------------------------------------ 主流程 */
(async function main() {
  console.log("");
  console.log("  知味 · AI 复核  " + new Date().toISOString().slice(0, 16).replace("T", " "));
  console.log("  模型：" + MODEL + "（知乎直答）");
  console.log("");

  if (!SECRET) { console.error("  没有 Access Secret，先配 probe/.env\n"); process.exit(1); }

  /* 额度优化：只判「新增或内容变了」的条目，没变的复用上次结论 */
  const crypto = require("crypto");
  const CACHE = path.join(ROOT, "data", "audit", "ai", "cache.json");
  const FORCE = argv.indexOf("--force") !== -1;

  function planHash(p) {
    const core = {
      t: p.title_zh, w: p.why_zh,
      i: (p.items || []).map((x) => x.food_id + "|" + (x.cook_qty || "")),
      s: p.steps_zh || [], c: p.cautions_zh || [], f: p.freq_zh,
      src: (p.source_ids || []).concat(p.zhihu_source_ids || []).sort()
    };
    return crypto.createHash("sha1").update(JSON.stringify(core)).digest("hex").slice(0, 16);
  }

  const cache = store.readJson(CACHE, { items: {} });
  const cacheItems = cache.items || {};

  let list = plans;
  if (LIMIT) list = list.slice(0, LIMIT);

  const reused = [];
  const todo = [];
  list.forEach((p) => {
    const h = planHash(p);
    const c = cacheItems[p.id];
    if (!FORCE && c && c.hash === h && c.result) reused.push(c.result);
    else todo.push({ plan: p, hash: h });
  });

  console.log("  共 " + list.length + " 条：" + reused.length + " 条走缓存，**" + todo.length + " 条需送模型**");
  console.log("");

  const results = reused.slice();
  const totalBatches = Math.ceil(todo.length / BATCH);

  for (let i = 0; i < todo.length; i += BATCH) {
    const slice = todo.slice(i, i + BATCH);
    const batch = slice.map((x) => factsFor(x.plan));
    const n = Math.floor(i / BATCH) + 1;
    process.stdout.write("  批 " + n + "/" + totalBatches + "（" + batch.length + " 条）… ");
    try {
      const arr = await judge(batch);
      arr.forEach((x) => {
        if (!x || !x.id) return;
        results.push(x);
        const one = slice.filter((s) => s.plan.id === x.id)[0];
        if (one && !DRY) cacheItems[x.id] = { hash: one.hash, result: x, at: new Date().toISOString() };
      });
      const c = arr.reduce((a, x) => { a[x.verdict] = (a[x.verdict] || 0) + 1; return a; }, {});
      console.log("✓ pass " + (c.pass || 0) + " / review " + (c.review || 0) + " / fail " + (c.fail || 0));
    } catch (e) {
      console.log("✗ " + String(e.message || e).slice(0, 60));
    }
    if (i + BATCH < todo.length) await sleep(4000);
  }

  if (!DRY) store.writeJson(CACHE, { _note: "AI 复核缓存：内容没变就不再重判", items: cacheItems });

  /* 落盘 */
  const now = new Date();
  const stamp = now.getFullYear() + String(now.getMonth() + 1).padStart(2, "0") + String(now.getDate()).padStart(2, "0");
  const counts = results.reduce((a, x) => { a[x.verdict] = (a[x.verdict] || 0) + 1; return a; }, {});
  const byType = {};
  results.forEach((x) => (x.issues || []).forEach((it) => { byType[it.type] = (byType[it.type] || 0) + 1; }));

  if (!DRY) {
    results.forEach((x) => store.writeJson(path.join(P.out, x.id + ".json"), Object.assign({ ai_audited_at: now.toISOString(), model: MODEL }, x)));
    store.writeJson(path.join(P.out, "index.json"), {
      generated_at: now.toISOString(),
      model: MODEL,
      judged: results.length,
      counts,
      issue_types: byType,
      items: results.map((x) => ({
        plan_id: x.id, verdict: x.verdict, score: x.score,
        summary: x.summary, issues: (x.issues || []).map((i) => i.type)
      }))
    });
    store.appendAudit(P.log, { job: "ai-audit", model: MODEL, judged: results.length, counts, issue_types: byType });
  }

  /* 报告 */
  const md = [];
  md.push("# AI 复核报告 " + stamp + "\n");
  md.push("> `node tools/ai-audit.js` 生成，模型 `" + MODEL + "`。判定 " + results.length + " 条。\n");
  md.push("## 总览\n");
  md.push("| 结论 | 数量 |\n| --- | --- |");
  md.push("| ✅ pass | " + (counts.pass || 0) + " |");
  md.push("| 🟡 review | " + (counts.review || 0) + " |");
  md.push("| 🔴 fail | " + (counts.fail || 0) + " |");
  md.push("");
  md.push("## 问题类型分布\n");
  md.push("| 类型 | 条数 |\n| --- | --- |");
  Object.keys(byType).forEach((k) => md.push("| " + k + " | " + byType[k] + " |"));
  md.push("");
  const bad = results.filter((x) => x.verdict !== "pass");
  if (bad.length) {
    md.push("## 需要处理的（" + bad.length + " 条）\n");
    md.push("| 方案 | 分 | 结论 | 问题 |\n| --- | --- | --- | --- |");
    bad.slice(0, 40).forEach((x) => {
      md.push("| " + x.id + " | " + x.score + " | " + x.verdict + " | " +
        (x.issues || []).map((i) => i.type + "：" + i.detail).join("；") + " |");
    });
    md.push("");
  }
  if (!DRY) store.writeText(path.join(P.reports, "ai-audit-" + stamp + ".md"), md.join("\n"));

  console.log("");
  console.log("  结论：✅ " + (counts.pass || 0) + " / 🟡 " + (counts.review || 0) + " / 🔴 " + (counts.fail || 0));
  console.log("  问题类型：" + (Object.keys(byType).length ? Object.keys(byType).map((k) => k + " " + byType[k]).join("  ") : "无"));
  if (!DRY) {
    console.log("");
    console.log("  输出：data/audit/ai/*.json  reports/ai-audit-" + stamp + ".md");
  }
  console.log("");
})().catch((e) => { console.error("失败：" + ((e && e.stack) || e)); process.exit(1); });
