/* =========================================================================
   知味 ZhiWei · 每日巡检任务（默认每天 08:00 跑）
   做四件事：
     1) 查重复：同一个方是否被复制成多条
     2) 查链接：溯源链接还能不能打开、是不是原帖
     3) 出队列：把需要人看的条目放进 data/review-queue.json
     4) 写报告：reports/daily-YYYYMMDD.md（人看的）+ audit.jsonl（可追溯）

   跑法：
     node jobs/daily.js                    # 默认抽 12 条（一周轮完一轮）
     node jobs/daily.js --sample 30        # 多查一批
     node jobs/daily.js --all              # 全查（首次建基线用，慢）
     node jobs/daily.js --no-check         # 只去重，不打网络
     node jobs/daily.js --dry-run          # 只打印，不写任何文件
   ========================================================================= */
"use strict";

const fs = require("fs");
const path = require("path");
const store = require("../lib/store");
const dedupe = require("../lib/dedupe");
const linkcheck = require("../lib/linkcheck");

const ROOT = path.resolve(__dirname, "..");
const P = {
  plans: path.join(ROOT, "dict", "plans.json"),
  sources: path.join(ROOT, "dict", "sources.json"),
  history: path.join(ROOT, "data", "link-history.json"),
  status: path.join(ROOT, "data", "status.json"),
  queue: path.join(ROOT, "data", "review-queue.json"),
  reports: path.join(ROOT, "reports"),
  audit: path.join(ROOT, "data", "audit.jsonl"),
  snapshots: path.join(ROOT, "data", "snapshots")
};

/* ------------------------------------------------------------------ 参数 */
const argv = process.argv.slice(2);
const DRY = argv.indexOf("--dry-run") !== -1;
const NOCHECK = argv.indexOf("--no-check") !== -1;
const ALL = argv.indexOf("--all") !== -1;
const sampleArg = argv.indexOf("--sample");
const SAMPLE = ALL ? Infinity : (sampleArg > -1 ? Number(argv[sampleArg + 1]) || 12 : 12);

/* 连续失效多少次才建议下架（不自动删） */
const DEAD_STREAK_TO_FLAG = 3;

/* ------------------------------------------------------------------ 载入 */
const plansDoc = store.readJson(P.plans, null);
if (!plansDoc) {
  console.error("找不到 dict/plans.json，先跑 node tools/build-dict.js");
  process.exit(1);
}
const plans = plansDoc.items;
const srcDoc = store.readJson(P.sources, {});
const legacy = (srcDoc && srcDoc.legacy) || [];
const history = store.readJson(P.history, {});
const prevStatus = store.readJson(P.status, {});

console.log("");
console.log("  知味 · 每日巡检  " + new Date().toISOString().slice(0, 16).replace("T", " "));
console.log("  " + (DRY ? "【dry-run】只报告不落盘" : "写入 data/ 与 reports/"));
console.log("");

/* ------------------------------------------------------------------ 1. 去重 */
/* 别名方案（合并后指向主记录的副本）不参与去重，否则「合并过的两条」会一直被报成重复 */
const dedupeable = plans.filter((p) => !p.alias_of);
const dups = dedupe.findDuplicates(dedupeable);
const dupHigh = dups.filter((d) => d.level === "high");
console.log("  ① 去重：" + plans.length + " 个方案，发现 " + dups.length + " 组疑似重复（高置信 " + dupHigh.length + " 组）");

/* ------------------------------------------------------------------ 2. 链接巡检 */
let checks = [];
const srcById = {};
legacy.forEach((s) => { srcById[s.id] = s; });

/* 需要巡检的：被方案引用、且有 url 的来源 */
const usedSrcIds = new Set();
plans.forEach((p) => {
  (p.source_ids || []).forEach((id) => usedSrcIds.add(id));
  (p.zhihu_source_ids || []).forEach((id) => usedSrcIds.add(id));
});
const targets = legacy
  .filter((s) => s.url && usedSrcIds.has(s.id))
  .map((s) => ({ id: s.id, url: s.url }));

console.log("  ② 链接：被引用来源 " + targets.length + " 条" + (NOCHECK ? "（跳过巡检）" : "，本次查 " + Math.min(SAMPLE, targets.length) + " 条"));

const hist = {};
Object.keys(history).forEach((u) => { hist[u] = history[u].checked_at || ""; });
const batch = NOCHECK ? [] : linkcheck.pickSample(targets, hist, SAMPLE);

(async function main() {
  checks = NOCHECK ? [] : await checkAll(batch);

async function checkAll(batch) {
  return linkcheck.checkAll(batch, {
    gapMs: 1200,
    timeoutMs: 8000,
    onEach: (row, i, total) => {
      const icon = { ok: "✓", dead: "✗", not_original: "!", blocked: "?", missing: "-", error: "×" }[row.state] || "·";
      console.log("     [" + (i + 1) + "/" + total + "] " + icon + " " + row.id + "  " + row.state + "  " + row.note);
    }
  });
}

/* 更新历史（含连续失效计数） */
const newHistory = Object.assign({}, history);
checks.forEach((c) => {
  const old = history[c.url] || { dead_streak: 0 };
  const isDead = c.state === "dead";
  newHistory[c.url] = {
    url: c.url,
    state: c.state,
    http: c.http,
    note: c.note,
    checked_at: c.checked_at,
    dead_streak: isDead ? (old.dead_streak || 0) + 1 : 0,
    prev_state: old.state || null
  };
});

/* ------------------------------------------------------------------ 3. 计算每个方案的动作建议 */
const status = {};
plans.forEach((p) => {
  const srcStates = (p.source_ids || []).concat(p.zhihu_source_ids || []).map((id) => {
    const s = srcById[id];
    const h = s && s.url ? newHistory[s.url] : null;
    return {
      id,
      kind: s ? linkcheck.classify(s.url) : "none",
      state: h ? h.state : (s && s.url ? "unchecked" : "missing"),
      dead_streak: h ? h.dead_streak : 0
    };
  });

  const real = srcStates.filter((x) => x.kind === "answer" || x.kind === "article");
  const dead = srcStates.filter((x) => x.state === "dead");
  const notOriginal = srcStates.filter((x) => x.state === "not_original" || x.kind === "search");

  let action = "keep";
  let reason = [];

  if (dead.length) {
    const streak = Math.max.apply(null, dead.map((d) => d.dead_streak));
    if (streak >= DEAD_STREAK_TO_FLAG) {
      action = "unlist_suggest";
      reason.push("来源连续 " + streak + " 次失效，建议人工确认后下架");
    } else {
      action = "warn";
      reason.push("来源失效 " + dead.length + " 条（第 " + streak + " 次），先标注不改内容");
    }
  }
  if (!real.length && srcStates.length) {
    action = action === "keep" ? "needs_real_link" : action;
    reason.push("没有原帖链接（只有搜索页/团队资料），不能作为对外溯源依据");
  }

  status[p.id] = {
    title: p.title_zh,
    sources: srcStates,
    action,
    reason,
    has_real_link: real.length > 0,
    updated_at: new Date().toISOString()
  };
});

const actCount = status ? Object.keys(status).reduce((a, k) => {
  const v = status[k].action; a[v] = (a[v] || 0) + 1; return a;
}, {}) : {};

/* ------------------------------------------------------------------ 4. 审查队列 */
const queue = [];

/* (a) 重复 */
dups.forEach((d, i) => {
  queue.push({
    qid: "dup-" + (i + 1),
    type: "duplicate",
    level: d.level,
    title: d.a.title + " ⟷ " + d.b.title,
    detail: d.reason + "（标题相似 " + d.title_sim + "，食材重合 " + d.food_sim + "）",
    refs: [d.a, d.b],
    action_suggest: d.level === "high" ? "合并为一条（保留较完整的那个，另一条改成引用）" : "人工判断是否同一个方",
    status: "pending",
    created_at: new Date().toISOString()
  });
});

/* (a2) 证型级重复：两个证型共用 ≥50% 的方子 → 极可能是同一件事 */
const symDoc = store.readJson(path.join(ROOT, "dict", "symptoms.json"), { items: [] });
const condPairs = (() => {
  const bySym = {};
  plans.forEach((p) => { (bySym[p.symptom_id] = bySym[p.symptom_id] || []).push(p.title_zh); });
  const ids = Object.keys(bySym).filter((k) => bySym[k].length);
  const out = [];
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const A = new Set(bySym[ids[i]]), B = new Set(bySym[ids[j]]);
      let inter = 0;
      A.forEach((t) => { if (B.has(t)) inter++; });
      const jac = inter / (A.size + B.size - inter);
      const smaller = Math.min(A.size, B.size);
      /* 两种情况都算疑似重复：
         ① 方子重合度高（Jaccard ≥ 0.5）
         ② 小的那个证型，它的方子全都在大的那个里（完全被包含） */
      const contained = inter > 0 && inter === smaller && A.size !== B.size;
      if (inter >= 1 && (jac >= 0.5 || contained)) {
        out.push({
          a: ids[i], b: ids[j],
          za: (symDoc.items.filter((x) => x.id === ids[i])[0] || {}).zh || ids[i],
          zb: (symDoc.items.filter((x) => x.id === ids[j])[0] || {}).zh || ids[j],
          shared: Array.from(A).filter((t) => B.has(t)),
          jac: Number(jac.toFixed(2)),
          contained: contained
        });
      }
    }
  }
  return out;
})();

condPairs.forEach((d, i) => {
  queue.push({
    qid: "conddup-" + (i + 1),
    type: "duplicate",
    level: "mid",
    title: "证型疑似重复：" + d.za + " ⟷ " + d.zb,
    detail: "两个证型共用 " + d.shared.length + " 个方子（" + d.shared.join("、") + "），方子重合度 " + d.jac +
      "。很可能指向同一件事，建议合并成一个证型、方向取并集。",
    refs: [{ id: d.a, title: d.za }, { id: d.b, title: d.zb }],
    action_suggest: "人工判断是否同一类；合并时把方向并到保留的那一类，另一类删除",
    status: "pending",
    created_at: new Date().toISOString()
  });
});


const bySource = {};
Object.keys(status).forEach((pid) => {
  const s = status[pid];
  if (s.action === "keep") return;
  const bad = s.sources.filter((x) => x.state === "not_original" || x.state === "dead" || x.kind === "search" || x.kind === "none");
  const key = bad.length ? bad[0].id : "unknown";
  if (!bySource[key]) bySource[key] = { kind: bad.length ? bad[0].kind : "none", plans: [], actions: {} };
  bySource[key].plans.push({ id: pid, title: s.title, action: s.action });
  bySource[key].actions[s.action] = (bySource[key].actions[s.action] || 0) + 1;
});

Object.keys(bySource).forEach((sid) => {
  const g = bySource[sid];
  const n = g.plans.length;
  const names = g.plans.slice(0, 5).map((p) => p.title).join("、") + (n > 5 ? " 等 " + n + " 个" : "");
  const isSearch = g.kind === "search";
  queue.push({
    qid: "src-" + sid,
    type: "source",
    level: isSearch ? "high" : "mid",
    title: "来源 " + sid + (isSearch ? "（搜索页，非原帖）" : "（" + g.kind + "）") + " → " + n + " 个方案",
    detail: isSearch
      ? "该来源是 zhihu.com/search 搜索页，不是某条回答。用户点开看到的是结果列表，「可溯源」打折。涉及：" + names
      : "来源状态异常，涉及：" + names,
    refs: g.plans,
    action_suggest: isSearch
      ? "接真检索（zhihu_search）拿到 answer/article 原帖链接后替换；替换前对这些方案统一标注「团队资料，非知乎原帖」"
      : "确认来源可用性；不可用则替换或下架",
    status: "pending",
    created_at: new Date().toISOString()
  });
});

/* (b2) 根因单独一条：如果「完全没有一条真原帖」，这不是 10 个问题，是一个系统性问题 */
const anyRealLink = Object.keys(status).some((pid) => status[pid].has_real_link);
if (!anyRealLink && Object.keys(status).length) {
  queue.unshift({
    qid: "src-root",
    type: "root_cause",
    level: "high",
    title: "根因：当前 " + Object.keys(status).length + " 个方案没有任何一条「真原帖」链接",
    detail: "全部来源都是搜索页或团队资料。定时巡检也因此没有真实对象可巡——先把真检索接上，巡检才有意义。",
    refs: [],
    action_suggest: "优先级最高：接 zhihu_search → 用 answer/article 链接替换 s1–s10 → 再开每日巡检",
    status: "pending",
    created_at: new Date().toISOString()
  });
}

/* (c) 药食同源待核（来自编译阶段的初判） */
const foodsDoc = store.readJson(path.join(ROOT, "dict", "foods.json"), { items: [] });
const risky = (foodsDoc.items || []).filter((f) => f.whitelist === "proposed_out" || f.whitelist === "proposed_uncertain");
risky.forEach((f, i) => {
  const used = plans.filter((p) => (p.items || []).some((it) => it.food_id === f.id));
  queue.push({
    qid: "wl-" + (i + 1),
    type: "whitelist",
    level: f.whitelist === "proposed_out" ? "high" : "mid",
    title: f.zh + "（" + (f.whitelist === "proposed_out" ? "疑似仅药用" : "目录归属不确定") + "）",
    detail: "涉及方案：" + (used.map((p) => p.title_zh).join("、") || "未使用"),
    refs: used.map((p) => ({ id: p.id, title: p.title_zh, symptom: p.symptom_id })),
    action_suggest: "对照《既是食品又是中药材的物质目录》确认；确认前按「仅药用」处理",
    status: "pending",
    created_at: new Date().toISOString()
  });
});

/* (e) 逐条抽检不达标：规则 + AI 两层结论合并成一条队列项
   规则：
     · 任一层 fail → 高风险，必须处理
     · 只有 review、且存在可修问题 → 中风险
     · 全 pass 的不进队列（避免队列被稀释到没人看） */
const aiDetail = {};
try {
  const aiDir = path.join(ROOT, "data", "audit", "ai");
  fs.readdirSync(aiDir).filter((f) => f.endsWith(".json") && ["index.json", "cache.json"].indexOf(f) === -1).forEach((f) => {
    const d = JSON.parse(fs.readFileSync(path.join(aiDir, f), "utf8"));
    if (d && d.id) aiDetail[d.id] = d;
  });
} catch (e) { }

const ruleById2 = {};
((store.readJson(path.join(ROOT, "data", "audit", "index.json"), null) || {}).items || []).forEach((x) => {
  ruleById2[x.plan_id] = x;
});

const alreadyQued = new Set(queue.map((q) => q.qid));

plans.filter((p) => !p.alias_of).forEach((p) => {
  const r = ruleById2[p.id];
  const a = aiDetail[p.id];
  const rv = r ? r.verdict : null;
  const av = a ? a.verdict : null;

  const isFail = rv === "fail" || av === "fail";
  const isReview = rv === "review" || av === "review";
  if (!isFail && !isReview) return;

  const aiTypes = ((a && a.issues) || []).map((i) => (typeof i === "string" ? i : i.type));
  const rulePoints = (r && r.review_points) || [];
  const hasActionable = aiTypes.length > 0 || rulePoints.length > 0;
  if (!isFail && !hasActionable) return;

  const qid = "chk-" + p.id;
  if (alreadyQued.has(qid)) return;

  const bits = [];
  if (rv) bits.push("规则：" + rv + " " + r.score + "/14" + (rulePoints.length ? "（" + rulePoints.join("、") + "）" : ""));
  if (av) bits.push("AI：" + av + " " + a.score + " 分" + (aiTypes.length ? "（" + Array.from(new Set(aiTypes)).join("、") + "）" : ""));
  if (a && a.summary) bits.push("AI 结论：" + a.summary);
  const fixes = ((a && a.issues) || []).map((i) => (typeof i === "object" ? i.fix : "")).filter(Boolean).slice(0, 3);
  if (fixes.length) bits.push("建议：" + fixes.join("；"));

  queue.push({
    qid: qid,
    type: "check",
    level: isFail ? "high" : "mid",
    title: (isFail ? "抽检不通过：" : "抽检待看：") + p.title_zh,
    detail: bits.join("　|　"),
    refs: [{ id: p.id, title: p.title_zh, symptom: p.symptom_id }],
    action_suggest: isFail
      ? "要么改内容（按建议补禁忌/换来源/去重），要么明确放行并署名"
      : "看一眼是否可接受；可接受就通过，否则驳回改内容",
    status: "pending",
    created_at: new Date().toISOString()
  });
});

/* (f) 互动回流：前台有人用过（点赞/分享/评论）但还没复核的，排到队列前面
   数据来自分发包的 zhiwei-demo/data/social.json
   热度 = 点赞 + 分享×2 + 评论×3；≥3 且（未上刊 / AI fail / 规则 fail）才入队 */
const SOCIAL_FILE = path.join(ROOT, "zhiwei-demo", "data", "social.json");
const social = store.readJson(SOCIAL_FILE, null);
if (social) {
  const likes = social.likes || {}, shares = social.shares || {}, cmts = social.comments || {};
  const ids = new Set();
  Object.keys(likes).forEach((k) => ids.add(k));
  Object.keys(shares).forEach((k) => ids.add(k));
  Object.keys(cmts).forEach((k) => { if ((cmts[k] || []).length) ids.add(k); });

  const aiMap = {};
  ((store.readJson(path.join(ROOT, "data", "audit", "ai", "index.json"), null) || {}).items || []).forEach((x) => { aiMap[x.plan_id] = x.verdict; });
  const ruleMap = {};
  Object.keys(ruleById2).forEach((id) => { ruleMap[id] = ruleById2[id].verdict; });
  const pubSet = new Set(((store.readJson(path.join(ROOT, "dict", "production", "plans.json"), { items: [] }).items) || []).map((x) => x.id));
  const qued = new Set(queue.map((q) => q.qid));

  Array.from(ids).forEach((id) => {
    const heat = (likes[id] || 0) + (shares[id] || 0) * 2 + (cmts[id] || []).length * 3;
    if (heat < 3) return;
    const p = plans.filter((x) => x.id === id)[0];
    if (!p) return;
    const needReview = !pubSet.has(id) || aiMap[id] === "fail" || ruleMap[id] === "fail";
    if (!needReview) return;
    const qid = "engage-" + id;
    if (qued.has(qid)) return;
    queue.push({
      qid: qid,
      type: "engage",
      level: heat >= 8 ? "high" : "mid",
      title: "有人用过但没复核：" + p.title_zh,
      detail: "点赞 " + (likes[id] || 0) + " · 分享 " + (shares[id] || 0) + " · 评论 " + (cmts[id] || []).length +
        "（热度 " + heat + "）。用户已经在用，先审一遍。",
      refs: [{ id: id, title: p.title_zh, symptom: p.symptom_id }],
      action_suggest: "优先复查：内容站不站得住、禁忌够不够、来源对不对得上；确认后通过即上刊",
      status: "pending",
      created_at: new Date().toISOString()
    });
    qued.add(qid);
  });
}

/* 保留上一轮已处理的状态，避免人工审过的又变回 pending */
const prevQueue = store.readJson(P.queue, { items: [] });
const prevByQid = {};
(prevQueue.items || []).forEach((q) => { prevByQid[q.qid] = q; });
queue.forEach((q) => {
  const old = prevByQid[q.qid];
  if (old && old.status && old.status !== "pending") {
    q.status = old.status;
    q.decided_by = old.decided_by;
    q.decided_at = old.decided_at;
    q.note = old.note;
  }
});
const pending = queue.filter((q) => q.status === "pending").length;

/* ------------------------------------------------------------------ 5. 落盘 */
const today = new Date();
const stamp = today.getFullYear() + String(today.getMonth() + 1).padStart(2, "0") + String(today.getDate()).padStart(2, "0");

/* ---------------------------------------------------------------------------
   出口前按 qid 去重。
   为什么必须做：qid 是「这一类问题」的唯一键（chk-<方案id> 等）。历史轮次里
   同一 qid 被写过两次，界面上就会出现「点一条，两条一起展开」——因为选中状态
   是按 qid 匹配的。这里保证同一个 qid 只留一条。
   保留规则：已裁决的（approved/rejected/deferred）优先于 pending，否则留最新。
   --------------------------------------------------------------------------- */
const dedupById = new Map();
queue.forEach((q) => {
  const prev = dedupById.get(q.qid);
  if (!prev) { dedupById.set(q.qid, q); return; }
  const decided = (x) => x.status && x.status !== "pending";
  if (decided(prev) && !decided(q)) return;              /* 旧的已裁决 → 留旧的 */
  if (!decided(prev) && decided(q)) { dedupById.set(q.qid, q); return; }  /* 新的已裁决 → 换新的 */
  dedupById.set(q.qid, q);                               /* 都 pending → 留最新 */
});
const queueDeduped = Array.from(dedupById.values());
const dedupRemoved = queue.length - queueDeduped.length;
const pendingDeduped = queueDeduped.filter((x) => x.status === "pending").length;

if (!DRY) {
  store.snapshot(P.snapshots, "status", prevStatus);
  store.writeJson(P.history, newHistory);
  store.writeJson(P.status, status);
  store.writeJson(P.queue, {
    generated_at: new Date().toISOString(),
    counts: { total: queueDeduped.length, pending: pendingDeduped, by_type: queueDeduped.reduce((a, q) => { a[q.type] = (a[q.type] || 0) + 1; return a; }, {}) },
    items: queueDeduped
  });
  store.appendAudit(P.audit, {
    job: "daily",
    sample: ALL ? "all" : SAMPLE,
    checked: checks.length,
    duplicates: dups.length,
    queue_pending: pending,
    actions: actCount
  });
}

/* ------------------------------------------------------------------ 6. 报告 */
function stateIcon(s) {
  return { ok: "✓", dead: "✗", not_original: "!", blocked: "?", missing: "-", error: "×", unchecked: "·", rate_limited: "~" }[s] || "·";
}

const md = [];
md.push("# 每日巡检报告 " + today.toISOString().slice(0, 10) + "\n");
md.push(DRY ? "> dry-run：以下结果未写入磁盘\n" : "> 由 `node jobs/daily.js` 自动生成\n");

md.push("## 摘要\n");
md.push("| 项 | 数量 |\n| --- | --- |");
md.push("| 方案总数 | " + plans.length + " |");
md.push("| 本次巡检链接 | " + checks.length + (ALL ? "（全量）" : "（抽样，一周轮完一轮）") + " |");
md.push("| 疑似重复 | " + dups.length + " 组（高置信 " + dupHigh.length + "） |");
md.push("| 动作建议 | " + Object.keys(actCount).map((k) => k + " " + actCount[k]).join("，") + " |");
md.push("| 待审条目 | " + pending + " |");
md.push("");

if (checks.length) {
  md.push("## 链接巡检明细\n");
  md.push("| 来源 | 类型 | HTTP | 状态 | 说明 |\n| --- | --- | --- | --- | --- |");
  checks.forEach((c) => {
    md.push("| " + c.id + " | " + c.kind + " | " + (c.http || "-") + " | " +
      stateIcon(c.state) + " " + c.state + " | " + c.note + " |");
  });
  md.push("");
  const notOrig = checks.filter((c) => c.state === "not_original").length;
  if (notOrig) {
    md.push("> **" + notOrig + " 条是搜索页而不是原帖**。这意味着用户点开看到的是搜索结果列表，" +
      "不是某条回答——「可溯源」这个卖点在这一版是打折的。要接真检索拿到 answer/article 链接才算数。\n");
  }
}

if (dups.length) {
  md.push("## 疑似重复\n");
  md.push("| 级别 | A | B | 标题相似 | 食材重合 | 原因 |\n| --- | --- | --- | --- | --- | --- |");
  dups.forEach((d) => {
    md.push("| " + d.level + " | " + d.a.title + "（" + d.a.symptom + "） | " + d.b.title + "（" + d.b.symptom + "） | " +
      d.title_sim + " | " + d.food_sim + " | " + d.reason + " |");
  });
  md.push("");
}

md.push("## 动作建议分布\n");
md.push("| 建议 | 含义 | 数量 |\n| --- | --- | --- |");
const ACTION_TEXT = {
  keep: "无需处理",
  warn: "来源失效，先标注不改内容",
  needs_real_link: "缺原帖链接，需换成真检索结果",
  unlist_suggest: "连续失效，建议人工确认后下架"
};
Object.keys(actCount).forEach((k) => md.push("| `" + k + "` | " + (ACTION_TEXT[k] || "-") + " | " + actCount[k] + " |"));
md.push("");
md.push("> 注意：**任务不自动删除任何方案**。删内容是不可逆动作，必须走 `data/review-queue.json` 的人工裁决。\n");

if (!DRY) {
  store.writeText(path.join(P.reports, "daily-" + stamp + ".md"), md.join("\n"));
}

/* ------------------------------------------------------------------ 控制台汇总 */
console.log("");
console.log("  ③ 审查队列：" + queue.length + " 条，其中待审 " + pending + " 条");
Object.keys(queue.reduce((a, q) => { a[q.type] = (a[q.type] || 0) + 1; return a; }, {})).forEach((t) => {
  console.log("       " + t + "：" + queue.filter((q) => q.type === t).length);
});
console.log("");
console.log("  ④ 动作建议：" + (Object.keys(actCount).length ? Object.keys(actCount).map((k) => k + "=" + actCount[k]).join("  ") : "无"));
console.log("");
if (!DRY) {
  console.log("  输出：");
  console.log("    data/link-history.json   链接历史 + 连续失效计数");
  console.log("    data/status.json         每个方案的来源状态与建议动作");
  console.log("    data/review-queue.json   人工审查队列（" + pendingDeduped + " 条待审）" + (dedupRemoved ? "　（去掉 " + dedupRemoved + " 条重复 qid）" : ""));
  console.log("    reports/daily-" + stamp + ".md");
  console.log("    data/audit.jsonl         审计日志（追加）");
} else {
  console.log("  dry-run：未写文件。");
}
console.log("");
console.log("  下一步： node tools/review.js list   查看待审项");
console.log("");

})().catch((e) => {
  console.error("巡检任务失败：" + ((e && e.stack) || e));
  process.exit(1);
});
