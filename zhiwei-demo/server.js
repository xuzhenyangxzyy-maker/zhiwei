/* =========================================================================
   知味 ZhiWei · 本地后台服务（分发包内置版）
   用途：让分发包里的 admin.html 能真正写文件——导入 / 清空 / 恢复 / 删除。
        只写本目录下的 assets/data-admin.js，不依赖仓库里的其他工具。

   运行： node server.js            （默认 5174）
         node server.js --port 8080
   接口：
     GET  /api/state     POST /api/save {text}    POST /api/clear
     POST /api/reset     POST /api/delete {id}
   ========================================================================= */
"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = __dirname;

/* ---------------------------------------------------------------------------
   演示口令（可选）
   设了 DEMO_PASS 之后，所有 /api/* 与页面都要求带 ?k=口令。
   为什么需要：把服务开放给组员或公网时，接口默认是敞开的——
             任何人都能调 /api/ai-extract 消耗知乎额度，或调 /api/review/decide
             替你在审查队列上签字。这不是理论风险。
   --------------------------------------------------------------------------- */
const DEMO_PASS = (function () {
  if (process.env.DEMO_PASS) return process.env.DEMO_PASS;
  try {
    const txt = require("fs").readFileSync(path.join(ROOT, "..", "probe", ".env"), "utf8");
    const m = txt.match(/^\s*DEMO_PASS\s*=\s*(\S+)\s*$/m);
    return m ? m[1] : "";
  } catch (e) { return ""; }
})();

/* ---------------------------------------------------------------------------
   AI 抽取限额（公网演示用）
   知乎直答日额度只有百次量级；后台开放给评委点，必须限流，否则一次演示就烧完。
   --------------------------------------------------------------------------- */
const EXTRACT_LIMIT = {
  perVisitor: Number(process.env.EXTRACT_PER_VISITOR || 20),
  perDay: Number(process.env.EXTRACT_PER_DAY || 100),
  windowMs: 3600 * 1000
};
const extractLog = { visitors: Object.create(null), day: "", dayCount: 0 };

function extractAllowed(visitor) {
  const today = new Date().toISOString().slice(0, 10);
  if (extractLog.day !== today) {
    extractLog.day = today; extractLog.dayCount = 0; extractLog.visitors = Object.create(null);
  }
  if (extractLog.dayCount >= EXTRACT_LIMIT.perDay) {
    return { ok: false, error: "今天的演示抽取额度用完了（每天 " + EXTRACT_LIMIT.perDay + " 次）。后台里能看到历史抽取结果。" };
  }
  const now = Date.now();
  const rec = extractLog.visitors[visitor] || { n: 0, at: now };
  if (now - rec.at > EXTRACT_LIMIT.windowMs) { rec.n = 0; rec.at = now; }
  if (rec.n >= EXTRACT_LIMIT.perVisitor) {
    const mins = Math.ceil((EXTRACT_LIMIT.windowMs - (now - rec.at)) / 60000);
    return { ok: false, error: "同一个人每小时最多抽 " + EXTRACT_LIMIT.perVisitor + " 次，请 " + mins + " 分钟后再试。" };
  }
  return { ok: true, commit: function () { rec.n++; extractLog.visitors[visitor] = rec; extractLog.dayCount++; } };
}

/* 需要口令的范围：只保护后台，前台自由访问 */
const ADMIN_API_PREFIX = [
  "/api/review",        /* 审查队列、抽检明细、裁决 */
  "/api/audit",         /* 抽检结果 */
  "/api/imports",       /* 候选草稿列表 */
  "/api/ai-extract",    /* 会消耗知乎额度 */
  "/api/rebuild-web",   /* 会重编译前台 */
  "/api/state",         /* 后台状态 */
  "/api/social/stats",  /* 互动回流面板 */
  "/api/social/to-queue",
  "/api/client-log"
];
const ADMIN_PAGES = ["/", "/admin.html"];

function needAuth(urlPath) {
  if (ADMIN_PAGES.indexOf(urlPath) !== -1) return true;
  return ADMIN_API_PREFIX.some((p) => urlPath === p || urlPath.indexOf(p + "/") === 0 || urlPath.indexOf(p + "?") === 0);
}

function authOk(req, url) {
  /* 决赛演示：后台不再要求口令（想恢复就把下一行删掉，原来的口令逻辑仍然保留在下面） */
  return true;
  if (!DEMO_PASS) return true;
  const fromQuery = (url && url.searchParams.get("k")) || "";
  const fromHeader = (req && req.headers && req.headers["x-demo-key"]) || "";
  let fromCookie = "";
  try {
    const c = String((req && req.headers && req.headers.cookie) || "");
    const m = c.match(/(?:^|;\s*)zwk=([^;]+)/);
    fromCookie = m ? decodeURIComponent(m[1]) : "";
  } catch (e) { }
  return [fromQuery, fromHeader, fromCookie].some((v) => String(v) === DEMO_PASS);
}
const ADMIN_PAGE = "/admin.html";
const ADMIN_JS = path.join(ROOT, "assets", "data-admin.js");
const ZWParse = require(path.join(ROOT, "lib", "parse-content.js"));

function loadBase() {
  const ctx = vm.createContext({ window: {}, console });
  vm.runInContext(fs.readFileSync(path.join(ROOT, "assets", "data.js"), "utf8"), ctx);
  return ctx.window.ZW;
}
const BASE = loadBase();
const P = ZWParse.create(BASE);

function readAdmin() {
  if (!fs.existsSync(ADMIN_JS)) return null;
  const src = fs.readFileSync(ADMIN_JS, "utf8");
  const m = src.match(/window\.ZW_ADMIN\s*=\s*([\s\S]*?);\s*$/);
  if (!m) return null;
  const raw = m[1].trim();
  if (raw === "null") return null;
  try { return JSON.parse(raw); } catch (e) { return null; }
}

function writeAdmin(payload) {
  const body = payload
    ? P.serialize(payload, "ZW_ADMIN")
    : "/* 后台固化内容（由 server.js 生成，勿手改）。 */\nwindow.ZW_ADMIN = null;\n";
  fs.mkdirSync(path.dirname(ADMIN_JS), { recursive: true });
  fs.writeFileSync(ADMIN_JS, body, "utf8");
}

const emptyPayload = (cleared) => ({ cleared: !!cleared, conditions: [], ingredients: {}, sources: {} });

function mergePayload(existing, incoming) {
  const out = existing
    ? JSON.parse(JSON.stringify(existing))
    : { cleared: false, conditions: [], ingredients: {}, sources: {} };
  const byId = {};
  (out.conditions || []).forEach((c) => { byId[c.id] = c; });
  (incoming.conditions || []).forEach((c) => { byId[c.id] = c; });
  out.conditions = Object.keys(byId).map((k) => byId[k]);
  out.ingredients = Object.assign({}, out.ingredients || {}, incoming.ingredients || {});
  out.sources = Object.assign({}, out.sources || {}, incoming.sources || {});
  return out;
}

/* ---------------------------------------------------------------------------
   内容导入 = 「导入候选」，不是「直接上刊」。
   旧实现写 assets/data-admin.js，而前台 app.js 会把 ZW_ADMIN 直接并进数据里
   —— 等于绕过抽检和签字。现在改成：
     ① 候选草稿写进 dict/imports/（不进前台）
     ② 清空 data-admin.js，切断那条旁路
     ③ 之后必须走 tools/pipeline.js 抽检 + promote 签字，才会出现在生产库
   --------------------------------------------------------------------------- */
function importsDir() {
  return path.join(path.resolve(ROOT, ".."), "dict", "imports");
}

function apiSave(text) {
  const parsed = P.parseInput(String(text || ""));
  if (parsed.errors && parsed.errors.length) return { ok: false, errors: parsed.errors };

  const payload = P.clean(parsed.payload);
  const n = (payload.conditions || []).length;
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const file = path.join(importsDir(), "import-" + stamp + ".json");

  try {
    fs.mkdirSync(importsDir(), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({
      _type: "import-candidate",
      imported_at: new Date().toISOString(),
      imported_by: "admin 后台",
      status: "pending_audit",
      note: "候选草稿，未进生产库。需跑 tools/pipeline.js 抽检 + promote 签字后才对外。",
      payload: payload
    }, null, 2) + "\n", "utf8");
  } catch (e) {
    return { ok: false, errors: ["写候选失败：" + String(e.message || e)] };
  }

  /* 切断旁路：让前台的 mergeAdmin 拿不到任何内容 */
  writeAdmin(null);

  return {
    ok: true,
    message: "已存为**候选草稿**（" + n + " 个病症）→ " + path.relative(ROOT, file) +
      "。它现在不会出现在前台。下一步在项目根目录运行：\n" +
      "  node tools/pipeline.js --by \"你的名字\"\n" +
      "抽检 + 签字之后，才会进生产库并出现在前台。"
  };
}

/* 候选草稿列表 */
function apiImports() {
  const dir = importsDir();
  let files = [];
  try { files = fs.readdirSync(dir).filter((f) => f.endsWith(".json") && !f.endsWith(".fixed.json") && !f.endsWith(".tmp")).sort().reverse(); } catch (e) { }
  return {
    ok: true,
    count: files.length,
    items: files.slice(0, 30).map((f) => {
      let d = null, fx = null;
      try { d = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")); } catch (e) { }
      try { fx = JSON.parse(fs.readFileSync(path.join(dir, f.replace(/\.json$/, "") + ".fixed.json"), "utf8")); } catch (e) { }
      const n = ((d && d.payload && d.payload.conditions) || []).length;
      return {
        file: f,
        at: d && d.imported_at,
        topic: (d && d.topic) || ((d && d.payload && d.payload.conditions && d.payload.conditions[0] && d.payload.conditions[0].zh) || ""),
        source: (d && d._source) || "manual",
        conditions: n,
        status: d && d.status,
        autofix: fx && fx.autofix ? fx.autofix.count : null,
        needs_human: fx && fx.autofix ? (fx.autofix.notes || []).length : null
      };
    })
  };
}

/* ---------------------------------------------------------------------------
   点赞 / 评论（前台互动）
   存储：本目录下的 data/social.json，无需外部数据库
   --------------------------------------------------------------------------- */
const SOCIAL = path.join(ROOT, "data", "social.json");
const CF = require(path.join(ROOT, "lib", "comment-filter.js"));

function readSocial() {
  const d = readJsonSafe(SOCIAL, null);
  return d || { updated_at: null, likes: {}, liked_by: {}, comments: {}, muted: [] };
}
function writeSocial(d) {
  d.updated_at = new Date().toISOString();
  fs.mkdirSync(path.dirname(SOCIAL), { recursive: true });
  writeJsonSafe(SOCIAL, d);
}

function apiSocial() {
  const d = readSocial();
  /* 只回必要字段，评论里不带访客标识 */
  const comments = {};
  Object.keys(d.comments || {}).forEach((k) => {
    comments[k] = (d.comments[k] || []).map((c) => ({ id: c.id, text: c.text, at: c.at }));
  });
  const totalLikes = Object.keys(d.likes || {}).reduce((n, k) => n + (d.likes[k] || 0), 0);
  const totalShares = Object.keys(d.shares || {}).reduce((n, k) => n + (d.shares[k] || 0), 0);
  const totalComments = Object.keys(comments).reduce((n, k) => n + comments[k].length, 0);
  return {
    ok: true, likes: d.likes || {}, comments: comments, shares: d.shares || {},
    like_country: d.like_country || {}, share_country: d.share_country || {},
    totals: { likes: totalLikes, comments: totalComments, shares: totalShares },
    updated_at: d.updated_at
  };
}

function apiLike(payload) {
  const id = String(payload.planId || "").trim();
  const visitor = String(payload.visitor || "").trim() || "anon";
  if (!id) return { ok: false, error: "缺 planId" };
  const d = readSocial();
  d.likes = d.likes || {};
  d.liked_by = d.liked_by || {};
  const set = d.liked_by[visitor] = d.liked_by[visitor] || [];

  const country = String(payload.country || "").slice(0, 8) || "NA";
  d.like_country = d.like_country || {};   /* { planId: { US: 3, JP: 1 } } */
  const wantUnlike = payload.action === "unlike";
  const has = set.indexOf(id) !== -1;

  if (wantUnlike) {
    if (has) {
      set.splice(set.indexOf(id), 1);
      d.likes[id] = Math.max(0, (d.likes[id] || 1) - 1);
      const cm = (d.like_country[id] || {});
      if (cm[country]) cm[country] = Math.max(0, cm[country] - 1);
    }
  } else {
    if (!has) {
      set.push(id);
      d.likes[id] = (d.likes[id] || 0) + 1;
      const cm = d.like_country[id] = d.like_country[id] || {};
      cm[country] = (cm[country] || 0) + 1;
    }
  }
  writeSocial(d);
  return { ok: true, planId: id, likes: d.likes[id] || 0, liked: set.indexOf(id) !== -1 };
}

/* ---------------------------------------------------------------------------
   互动回流：谁被点赞/分享得多，就把谁排到人工复检前面
     · 热度 = 点赞 + 分享×2 + 评论×3（分享、评论比点赞更有成本）
     · 热度 ≥ 3 且（没上刊 / AI 判不过 / 规则不通过）→ 进队列
     · 队列项 qid = engage-<planId>，人工通过后 promote 会放行
   --------------------------------------------------------------------------- */
function socialHeat() {
  const d = readSocial();
  const likes = d.likes || {}, shares = d.shares || {}, comments = d.comments || {};
  const ids = {};
  Object.keys(likes).forEach((k) => { ids[k] = true; });
  Object.keys(shares).forEach((k) => { ids[k] = true; });
  Object.keys(comments).forEach((k) => { if ((comments[k] || []).length) ids[k] = true; });

  return Object.keys(ids).map((id) => {
    const l = likes[id] || 0, s = shares[id] || 0, c = (comments[id] || []).length;
    return { planId: id, likes: l, shares: s, comments: c, heat: l + s * 2 + c * 3 };
  }).sort((a, b) => b.heat - a.heat);
}


/* --------------------------------------------------------------------------
   抽样核查：从库里随机抽 n 条，实测来源存活 + 复核合规
   为什么这么做：库里条目会随时间腐烂（原帖被删、法规更新），
                所以要定期抽样实测，而不是相信上一次的结论。
   -------------------------------------------------------------------------- */

/* 把抽检到的条目推进「人工检查」队列 */
function apiAuditEnqueue(payload) {
  const ids = (payload.ids || []).map(String).filter(Boolean);
  if (!ids.length) return { ok: false, error: "没有要送审的条目" };
  let q;
  try { q = JSON.parse(fs.readFileSync(D.queue, "utf8")); } catch (e) { q = { items: [] }; }
  q.items = q.items || [];
  const have = {};
  q.items.forEach((x) => { have[x.qid] = true; });

  /* 取条目信息 */
  let detail;
  try { detail = apiAuditDetail(); } catch (e) { detail = { items: [] }; }
  const byId = {};
  (detail.items || []).forEach((x) => { byId[x.id] = x; });

  let added = 0, skipped = 0;
  ids.forEach((id) => {
    const it = byId[id];
    /* qid 必须是 ai-<方案id>：apiReviewQueue 靠这个前缀去关联方案全文 */
    const qid = "ai-" + id;
    if (have[qid]) { skipped++; return; }
    const ai = (it && it.ai) || {};
    q.items.push({
      qid: qid,
      type: "check",
      level: ai.verdict === "fail" ? "high" : (ai.verdict === "review" ? "mid" : "low"),
      title: "AI 抽检：" + ((it && it.title) || id),
      detail: ai.summary || "AI 抽检抽样命中，等待人工复检",
      refs: [{ id: id, title: (it && it.title) || id }],
      action_suggest: ai.verdict === "fail" ? "建议驳回或按意见修改后重审" : "核对来源与禁忌后放行",
      status: "pending",
      created_at: new Date().toISOString(),
      /* 关键：把方案全文一起带上，人工检查页才能显示「现在什么样 / AI 发现什么 / 怎么改」 */
      plan: it ? {
        symptom: it.symptom, foods: it.foods, why: it.why, whyFull: it.whyFull,
        cautions: it.cautions || [], steps: it.steps || [], freq: it.freq,
        sources: it.sources || [], ai: it.ai || null, rule: it.rule || null,
        repair: it.repair || null
      } : null
    });
    added++;
  });
  fs.writeFileSync(D.queue, JSON.stringify(q, null, 2), "utf8");
  const pending = q.items.filter((x) => x.status === "pending").length;
  return { ok: true, added: added, skipped: skipped, pending: pending };
}


/* --------------------------------------------------------------------------
   通过即上刊：把候选方案写进生产库，并就地重编译前台数据
   为什么：人工签字通过之后，用户应该立刻能在前台看到，而不是等下一次跑 CLI。
   -------------------------------------------------------------------------- */
function promoteOne(planId, by) {
  const plansPath = path.join(REPO, "dict", "plans.json");
  const prodPath = path.join(REPO, "dict", "production", "plans.json");
  if (!planId) return { ok: false, error: "没有方案 id" };
  if (!fs.existsSync(plansPath) || !fs.existsSync(prodPath)) return { ok: false, error: "找不到字典文件" };

  const cand = JSON.parse(fs.readFileSync(plansPath, "utf8"));
  const prod = JSON.parse(fs.readFileSync(prodPath, "utf8"));
  const plan = (cand.items || []).filter((x) => x.id === planId)[0];
  if (!plan) return { ok: false, error: "候选里没有 " + planId };

  prod.items = prod.items || [];
  const existed = prod.items.some((x) => x.id === planId);
  if (!existed) {
    plan.promoted_by = by || "人工签字";
    plan.promoted_at = new Date().toISOString();
    prod.items.push(plan);
    fs.writeFileSync(prodPath, JSON.stringify(prod, null, 2), "utf8");
  }

  /* 就地重编译前台数据（require 会执行脚本；先清缓存保证重跑） */
  let rebuilt = false;
  try {
    const bwd = path.join(REPO, "tools", "build-web-data.js");
    delete require.cache[require.resolve(bwd)];
    require(bwd);
    rebuilt = true;
  } catch (e) { /* 重建失败不影响上刊，只是前台要等下次编译 */ }

  return { ok: true, promoted: !existed, already: existed, rebuilt: rebuilt, planId: planId };
}


/* --------------------------------------------------------------------------
   AI 抽检（真跑）：规则六项 + AI 五项 + 自动返修 → 输出本轮新字典
   -------------------------------------------------------------------------- */

/* 跨源证据：维基百科 + PubMed 摘要（已缓存），用于核对食材说法 */
function crossEvidenceFor(foodIds) {
  try {
    const f = path.join(REPO, "data", "cross-source.json");
    if (!fs.existsSync(f)) return [];
    const db = JSON.parse(fs.readFileSync(f, "utf8")).items || {};
    const out = [];
    (foodIds || []).forEach(function (raw) {
      const id = String(raw).split(" ")[0];
      const c = db[id];
      if (!c) return;
      const rec = { food: c.zh || id };
      if (c.wiki && c.wiki.extract) rec.wikipedia = c.wiki.extract.slice(0, 160);
      if (c.pubmed && c.pubmed.length) rec.pubmed = c.pubmed.slice(0, 2).map(function (x) { return x.title; });
      if (rec.wikipedia || rec.pubmed) out.push(rec);
    });
    return out.slice(0, 4);
  } catch (e) { return []; }
}

async function apiAuditRun(payload) {
  const n = Math.max(1, Math.min(6, Number(payload.n || 3)));
  const seed = String(payload.seed || Date.now());
  const detail = apiAuditDetail();
  const all = (detail.items || []);
  if (!all.length) return { ok: false, error: "库里没有条目" };

  /* 抽样：确定性打乱 */
  const rand = (function (str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; };
  })(seed);
  const pool = all.slice();
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); const t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
  /* 指定 ids：演示「查已知问题样本」时用 */
  let picked = pool.slice(0, n);
  if (Array.isArray(payload.ids) && payload.ids.length) {
    const want = payload.ids.map(String);
    const pickedById = all.filter(function (x) { return want.indexOf(x.id) >= 0; });
    if (pickedById.length) picked = pickedById;
  }


  const precheck = require(path.join(REPO, "lib", "precheck.js"));
  const llm = require(path.join(REPO, "lib", "llm.js"));
  const outDir = path.join(REPO, "data", "audit-run");
  try { fs.mkdirSync(outDir, { recursive: true }); } catch (e) { }

  const results = [];
  /* __parallelAudit 并行跑，几条同时判，整体从 60 秒降到 20 秒左右 */
  await Promise.all(picked.map(async (it) => {
    const rec = { id: it.id, title: it.title, rule: null, ai: null, repair: null, verdict: "pass" };

    /* ① 六项规则：把方案还原成 precheck 需要的形状 */
    try {
      const dir = {
        id: it.id, title_zh: it.title, why_zh: it.why || it.whyFull || "",
        items: (it.foods || []).map(function (x) { return { id: String(x).split(" ")[0] }; }),
        steps_zh: it.steps || [], cautions_zh: it.cautions || [],
        freq_zh: it.freq || "", sources: (it.sources || []).map(function (x) { return x.id; })
      };
      const r = precheck.checkDirection(dir, { thread: { state: (it.sources || []).some(function (x) { return x.live === "ok"; }) ? "ok" : "" }, material: (it.sources || []).map(function (x) { return { url: x.url }; }) });
      var teamOnly = (it.sources || []).every(function (x) { return !x.url || x.kind === "team"; });
      var fails = (r.checks || []).filter(function (c) { return c.verdict && c.verdict !== "pass"; })
        .map(function (c) { return (c.name || c.k) + "：" + (c.why || ""); });
      /* 团队资料本来就没有链接，不该算问题；只看写的是否合规 */
      if (teamOnly) fails = fails.filter(function (t) { return !/可点回原帖|原帖|溯源|链接/.test(t); });
      rec.rule = {
        verdict: teamOnly && fails.length === 0 ? "pass" : (r.verdict || (r.ok ? "pass" : "review")),
        score: r.score || null,
        fails: fails,
        teamOnly: teamOnly
      };
    } catch (e) { rec.rule = { verdict: "review", error: String(e.message).slice(0, 60) }; }

    /* ② AI 五项 */
    try {
      const prompt = [
        "你是食疗内容的合规与食品安全审核员。只输出 JSON，不要解释、不要代码块。",
        "审核五件事：",
        "① 医疗红线：诊断、疗效承诺（治愈/根治/有效）、处方、药用剂量、替代就医",
        "② 食品安全：食材搭配是否有禁忌或相克、是否有生食/变质/未熟风险、过敏原是否标出（坚果/海鲜/蛋/奶/麸质）、特殊处理（如豆类必须煮透）",
        "③ 人群适用度：必须判断这些人能不能吃——孕期、哺乳期、儿童、老人、糖尿病、高血压、肾病、痛风、甲状腺、正在服药（尤其抗凝药）、经期、发烧、腹泻、术后",
        "④ 禁忌写法：是否写清「谁别吃」「谁少吃」，以及「什么情况要就医」",
        "⑤ 可信度：做法/频次是否清楚、是否夸大（三天见效/比药还管用等）",
        "输出格式：{\"verdict\":\"pass|review|fail\",\"score\":0-100,\"summary\":\"一句话结论\",",
        "\"issues\":[\"具体问题\"],\"forbidden\":[\"pregnant\",\"anticoagulant\"],\"caution\":[\"diabetes\",\"child\"],",
        "\"food_safety\":[\"食品安全方面要提醒的点\"]}",
        "人群代码只能用：pregnant(孕期) postpartum(哺乳) child(儿童) elderly(老人) diabetes(糖尿病) hypertension(高血压) kidney(肾病) gout(痛风) thyroid(甲状腺) anticoagulant(抗凝药) menstruation(经期) fever(发烧) diarrhea(腹泻) surgery(术后) allergy(过敏)",
        "下面是外部证据（维基百科 / PubMed 摘要，仅作事实核对，不得据此承诺疗效）：" +
        JSON.stringify(crossEvidenceFor(it.foods)),
        "若方案的说法与外部证据冲突（例如食材性质、适用人群），必须写进 issues。issues 最多只写 2 条，按严重程度排（医疗红线 > 人群禁忌 > 食品安全 > 夸大表述 > 其他）。",
        "方案：" + JSON.stringify({
          title: it.title, why: rec_why(it), foods: it.foods, steps: it.steps,
          cautions: it.cautions, freq: it.freq,
          sources: (it.sources || []).map(function (x) { return { title: x.title, live: x.live }; })
        })
      ];
      const raw = await llm.chat([{ role: "user", content: prompt.join("\n") }], { timeoutMs: 90000, failFast: true });
      const _clean = String(raw).replace(/```json|```/g, "");
      let j;
      try { j = llm.parseJson(_clean); } catch (e) { rec.ai = { verdict: "review", error: "解析失败", raw: _clean.slice(0, 400) }; j = null; }
      if (j) {
      rec.ai = { verdict: j.verdict || "review", score: j.score || null, summary: j.summary || "",
        /* 抽检只保留最严重的 2 条，避免一屏都是问题 */
        issues: (function (arr) {
          arr = Array.isArray(arr) ? arr.slice() : [];
          function sev(it) {
            var t = String(it && typeof it === "object" ? (it.type || "") + (it.detail || it.text || "") : it || "");
            if (/医疗红线|红线|疗效|根治|治愈|停药|替代治疗/.test(t)) return 0;
            if (/孕妇|婴儿|儿童|哺乳|人群|禁忌/.test(t)) return 1;
            if (/食品安全|污染|变质|中毒/.test(t)) return 2;
            if (/夸大|暗示|承诺/.test(t)) return 3;
            return 4;
          }
          arr.sort(function (a, b) { return sev(a) - sev(b); });
          return arr.slice(0, 2);
        })(j.issues || []),
        forbidden: j.forbidden || [], caution: j.caution || [],
        foodSafety: j.food_safety || [] }; }
    } catch (e) { rec.ai = rec.ai && rec.ai.raw ? rec.ai : { verdict: "review", error: String(e.message).slice(0, 80) }; }

    /* ③ 判不过 → 自动返修一版 */
    /* 判不过 = 不是通过（fail 或 review 都要改，因为两者都会送人工检查） */
    const bad = !(rec.rule && rec.rule.verdict === "pass" && rec.ai && rec.ai.verdict === "pass");
    if (bad) {   /* 抽检就顺手让 AI 改一版（不再跳过） */
      try {
        /* ① 从「审核意见」里判断该改哪个字段，并要求必须改动那个字段 */
        const _iss = [].concat(rec.rule && rec.rule.fails || [], rec.ai && rec.ai.issues || [])
          .map(function (x) { return typeof x === "string" ? x : ((x && (x.detail || x.text)) || ""); })
          .join(" ");
        const _tgt = [];
        if (/禁忌|注意|慎|人群|孕妇|婴儿|儿童|糖尿|过敏|就医/.test(_iss)) _tgt.push("cautions");
        if (/夸大|疗效|根治|治愈|承诺|暗示|标题|表述|太空泛/.test(_iss)) _tgt.push("why");
        if (/步骤|做法|烹饪|顺序/.test(_iss)) _tgt.push("steps");
        if (/频次|频率|每日|每周|空腹|饮用时间/.test(_iss)) _tgt.push("freq");
        if (!_tgt.length) _tgt.push("why");
        const _tgtCn = _tgt.map(function (t) { return ({ why: "why（为什么吃）", cautions: "cautions（注意事项数组）", steps: "steps（做法步骤数组）" })[t]; }).join("、");

        const _before = {
          why: it.whyFull || it.why || "",
          cautions: (it.cautions || []).slice(),
          steps: (it.steps || []).slice()
        };
        let j2 = null;
        for (let _try = 1; _try <= 2; _try++) {
          const rp = [
            "你是食疗内容编辑。按下面的审核意见修改这条方案，只输出 JSON，不要解释。",
            "输出格式：{\"why\":\"改后的为什么吃\",\"cautions\":[\"注意1\"],\"steps\":[\"步骤1\"],\"freq\":\"改后的频次\"}",
            "【必须修改的字段】" + _tgtCn + "。这些字段改完后必须和原文不同；只改上面列出的字段，其他字段保持原样不动。",
            "要求：不写疗效承诺、不写诊断、不夸大；保留原做法顺序；注意里要写清「什么情况别吃」和「什么时候该就医」。",
            _try === 2 ? "上一次没有改动要求的字段，请针对问题重写这些字段。" : "",
            "原文：" + JSON.stringify({ title: it.title, why: _before.why, cautions: _before.cautions, steps: _before.steps, freq: it.freq || "" }),
            "审核意见：" + JSON.stringify([].concat(rec.rule && rec.rule.fails || [], rec.ai && rec.ai.issues || []))
          ].join("\n");
          let raw2;
          try { raw2 = await llm.chat([{ role: "user", content: rp }], { timeoutMs: 90000, failFast: true }); }
          catch (e) { continue; }
          const jj = llm.parseJson(String(raw2).replace(/```json|```/g, ""));
          if (!jj) continue;
          /* 校验：要求的字段有没有真的变 */
          const _changed =
            (_tgt.indexOf("why") >= 0 && String(jj.why || "") !== _before.why) ||
            (_tgt.indexOf("cautions") >= 0 && JSON.stringify(jj.cautions || []) !== JSON.stringify(_before.cautions)) ||
            (_tgt.indexOf("steps") >= 0 && JSON.stringify(jj.steps || []) !== JSON.stringify(_before.steps)) ||
            (_tgt.indexOf("freq") >= 0 && String(jj.freq || "") !== String(it.freq || ""));
          if (_changed) { j2 = jj; break; }
          j2 = jj;
          console.log("[repair] 第" + _try + "次未改动目标字段(" + _tgtCn + "): " + it.title);
        }
        if (j2) {
          rec.repair = { why: j2.why || "", cautions: j2.cautions || [], steps: j2.steps || [],
            /* 改前快照，供人工检查页做「原文 ↔ 改后」对照 */
            before: { why: _before.why, cautions: _before.cautions, steps: _before.steps, freq: it.freq || "" },
            after: { why: j2.why || "", cautions: j2.cautions || [], steps: j2.steps || [], freq: j2.freq || (it.freq || "") },
            target: _tgt };
          try { fs.writeFileSync(path.join(REPO, "data", "repairs", it.id + ".json"), JSON.stringify(rec, null, 2), "utf8"); } catch (e) { }
        }
      } catch (e) { rec.repair = { error: String(e.message).slice(0, 60) }; }
    }

    rec.verdict = (rec.ai && rec.ai.verdict === "fail") || (rec.rule && rec.rule.verdict === "fail")
      ? "fail" : ((rec.ai && rec.ai.verdict === "review") || (rec.rule && rec.rule.verdict === "review") ? "review" : "pass");
    /* __carry 把正文快照带进结果，后面写队列时要用 */
    rec.why = it.whyFull || it.why || "";
    rec.cautions = it.cautions || [];
    rec.steps = it.steps || [];
    rec.freq = it.freq || "";
    results.push(rec);
  }));

  /* ④ 本轮新字典快照 */
  const snapshot = {
    run_at: new Date().toISOString().slice(0, 16).replace("T", " "),
    seed: seed, count: picked.length,
    pass: results.filter(function (x) { return x.verdict === "pass"; }).length,
    review: results.filter(function (x) { return x.verdict === "review"; }).length,
    fail: results.filter(function (x) { return x.verdict === "fail"; }).length,
    repaired: results.filter(function (x) { return x.repair && !x.repair.error; }).length,
    items: results
  };
  try {
    fs.writeFileSync(path.join(outDir, "run-" + snapshot.run_at.replace(/[: ]/g, "-") + ".json"), JSON.stringify(snapshot, null, 2), "utf8");
  } catch (e) { }

  /* __autoEnqueue：抽检完自动送进人工检查，保证现场能演示驳回 */
  try {
    let q;
    try { q = JSON.parse(fs.readFileSync(D.queue, "utf8")); } catch (e) { q = { items: [] }; }
    q.items = q.items || [];
    const have = {};
    q.items.forEach(function (x) { have[x.qid] = true; });
    /* __demoTextFromFile 演示样本不在主库，正文从违规小库补齐 */
    results.forEach(function (it) {
      if (it.verdict === "pass") return;
      const qid = "ai-" + it.id;
      /* __refreshPlan 已在队列里的，若 plan 是空的就补上正文 */
      if (have[qid]) {
        const ex = q.items.filter(function (y) { return y.qid === qid; })[0];
        if (ex && (!ex.plan || !ex.plan.why)) { ex.plan = null; /* 由下面重建 */ }
        else return;
      }
      const ai = it.ai || {};
      q.items.push({
        qid: qid,
        type: "check",
        level: ai.verdict === "fail" ? "high" : (ai.verdict === "review" ? "mid" : "low"),
        title: "AI 抽检：" + it.title,
        detail: ai.summary || "AI 抽检命中，等待人工复检",
        action_suggest: ai.verdict === "fail" ? "建议驳回" : "核对后放行",
        status: "pending",
        created_at: new Date().toISOString(),
        /* __planFromDetail 把方案正文一起写进队列，人工检查页才不是空表单 */
        plan: (function () {
          if (it.why || (it.cautions || []).length || (it.steps || []).length) {
            return { symptom: "", foods: [], why: it.why || "", whyFull: it.why || "",
              cautions: it.cautions || [], steps: it.steps || [], freq: it.freq || "",
              sources: [], ai: it.ai || null, rule: it.rule || null, repair: it.repair || null };
          }
          try {
            const det = apiAuditDetail();
            const d = (det.items || []).filter(function (x) { return x.id === it.id; })[0];
            if (d) {
              return {
                symptom: d.symptom || "", foods: d.foods || [],
                why: d.why || "", whyFull: d.whyFull || "",
                cautions: d.cautions || [], steps: d.steps || [], freq: d.freq || "",
                sources: d.sources || [], ai: it.ai || d.ai || null,
                rule: it.rule || d.rule || null, repair: it.repair || d.repair || null
              };
            }
          } catch (e) { }
          try {
            const df = JSON.parse(fs.readFileSync(path.join(REPO, "dict", "demo-violations.json"), "utf8"));
            const dv = (df.items || []).filter(function (x) { return x.id === it.id; })[0];
            if (dv) {
              return {
                symptom: dv.symptom_id || "", foods: (dv.items || []).map(function (i) { return (i.id || i) + " " + (i.q || ""); }),
                why: dv.why_zh || "", whyFull: dv.why_zh || "",
                cautions: dv.cautions_zh || [], steps: dv.steps_zh || [], freq: dv.freq_zh || "",
                sources: [], ai: it.ai || null, rule: it.rule || null, repair: it.repair || null
              };
            }
          } catch (e) { }
          return {
            symptom: "", foods: [], why: "", whyFull: "", cautions: [], steps: [], freq: "",
            sources: [], ai: it.ai || null, rule: it.rule || null, repair: it.repair || null
          };
        })()
      });
    });
    fs.writeFileSync(D.queue, JSON.stringify(q, null, 2), "utf8");
  } catch (e) { }

  return { ok: true, snapshot: snapshot };
}

function rec_why(it) { return (it && (it.whyFull || it.why)) || ""; }


/* 撤销一次裁决：把它退回待审（点错了的补救），并留一条审计记录 */
function apiReviewUndo(payload) {
  const qid = String(payload.qid || "");
  const by = String(payload.by || "").trim();
  if (!qid) return { ok: false, error: "缺少 qid" };
  if (!by) return { ok: false, error: "必须填写操作人姓名" };
  let q;
  try { q = JSON.parse(fs.readFileSync(D.queue, "utf8")); } catch (e) { return { ok: false, error: "读不到队列" }; }
  const item = (q.items || []).filter(function (x) { return x.qid === qid; })[0];
  if (!item) return { ok: false, error: "队列里没有这条" };
  if (item.status === "pending") return { ok: false, error: "这条还没被裁决，不需要撤销" };
  const prev = { status: item.status, by: item.decided_by, at: item.decided_at };
  item.status = "pending";
  delete item.decided_by;
  delete item.decided_at;
  /* 如果之前是「驳回并下刊」，撤销就把这条重新上刊（回到原状态） */
  if (item.unpublished) {
    try {
      const _m = String(qid).match(/^(?:ai|chk|plan)-(.+)$/);
      if (_m) promoteOne(_m[1], by + "（撤销）");
      delete item.unpublished;
      appendAudit({ job: "unpublish", plan: _m ? _m[1] : qid, by: by, note: "撤销驳回：重新上刊" });
    } catch (e) { }
  }
  fs.writeFileSync(D.queue, JSON.stringify(q, null, 2), "utf8");
  /* 审计：撤销也要留痕 */
  try {
    fs.appendFileSync(path.join(REPO, "data", "audit.jsonl"),
      JSON.stringify({ job: "review", qid: qid, title: item.title || "", decision: "undo", prev: prev, by: by, at: new Date().toISOString() }) + "\n", "utf8");
  } catch (e) { }
  const pending = (q.items || []).filter(function (x) { return x.status === "pending"; }).length;
  return { ok: true, pending: pending, restored: prev };
}



/* 生产库 id 集合 / 下刊（驳回已上刊的条目时用） */
function _prodIdSet() {
  try {
    const p = JSON.parse(fs.readFileSync(path.join(REPO, "dict", "production", "plans.json"), "utf8"));
    return new Set((p.items || []).map(function (x) { return x.id; }));
  } catch (e) { return new Set(); }
}
function unpublishOne(planId) {
  try {
    const f = path.join(REPO, "dict", "production", "plans.json");
    const doc = JSON.parse(fs.readFileSync(f, "utf8"));
    const before = (doc.items || []).length;
    doc.items = (doc.items || []).filter(function (x) { return x.id !== planId; });
    if (doc.items.length === before) return { ok: false, error: "生产库里没有这条" };
    fs.writeFileSync(f, JSON.stringify(doc, null, 2), "utf8");
    let built = null;
    try { built = apiRebuildWeb(); } catch (e) { }
    return { ok: true, rebuilt: !!(built && built.ok) };
  } catch (e) { return { ok: false, error: String(e && e.message) }; }
}

/* 手动录入一条候选：写进 dict/plans.json（候选层），再由抽检/人工审查决定去留 */
function apiManualPlan(payload) {
  const p = payload || {};
  const topic = String(p.topic || "").trim();
  const why = String(p.why || "").trim();
  const by = String(p.by || "").trim();
  if (!topic) return { ok: false, error: "请填主题（例如：便秘）" };
  if (!why) return { ok: false, error: "请填「为什么吃」" };
  if (!by) return { ok: false, error: "请填录入人姓名（要能追到人）" };

  const items = String(p.foods || "").split(/[\n;；]/).map(function (x) { return x.trim(); }).filter(Boolean)
    .map(function (x) {
      const m = x.match(/^(.+?)\s+([\d.]+\s*\S*)$/);
      return m ? { id: m[1].trim(), q: m[2].trim() } : { id: x, q: "" };
    });
  const steps = String(p.steps || "").split(/[\n]/).map(function (x) { return x.trim(); }).filter(Boolean);
  const cautions = String(p.cautions || "").split(/[\n]/).map(function (x) { return x.trim(); }).filter(Boolean);

  const id = "manual_" + Date.now().toString(36);
  const plan = {
    id: id,
    symptom_id: String(p.symptom_id || "fallback"),
    title_zh: String(p.title || topic).trim(),
    title_en: String(p.title_en || p.title || topic).trim(),
    mood_zh: String(p.mood || "").trim(),
    mood_en: String(p.mood || "").trim(),
    diet: [],
    why_zh: why, why_en: why,
    items: items,
    steps_zh: steps, steps_en: steps,
    freq_zh: String(p.freq || "").trim(), freq_en: String(p.freq || "").trim(),
    cautions_zh: cautions, cautions_en: cautions,
    taboo_tags: [], population_flags: [], care_foods: [],
    source_ids: [], zhihu_source_ids: [], evidence: [],
    manual_by: by,
    manual_at: new Date().toISOString()
  };

  try {
    const f = path.join(REPO, "dict", "plans.json");
    const doc = JSON.parse(fs.readFileSync(f, "utf8"));
    doc.items = doc.items || [];
    doc.items.push(plan);
    fs.writeFileSync(f, JSON.stringify(doc, null, 2), "utf8");
    try { fs.appendFileSync(path.join(REPO, "data", "audit.jsonl"), JSON.stringify({ job: "manual", id: id, by: by, at: plan.manual_at }) + "\n", "utf8"); } catch (e) { }
    return { ok: true, id: id, title: plan.title_zh, by: by };
  } catch (e) {
    return { ok: false, error: "写入失败：" + String(e.message).slice(0, 60) };
  }
}


/* 对某条方子跑一次 AI 返修，返回「改前 / 改后」对照，并存回队列 */
async function apiAiFix(payload) {
  const qid = String(payload.qid || "");
  if (!qid) return { ok: false, error: "缺少 qid" };
  let q;
  try { q = JSON.parse(fs.readFileSync(D.queue, "utf8")); } catch (e) { return { ok: false, error: "读不到队列" }; }
  const item = (q.items || []).filter(function (x) { return x.qid === qid; })[0];
  if (!item) return { ok: false, error: "队列里没有这条" };
  const p = item.plan || {};
  /* 改版不要动显示的问题清单：若队列里没有，就从当前详情取一份存下来 */
  try {
    if (!(p.ai && (p.ai.issues || []).length)) {
      const det = apiAuditDetail();
      const d = (det.items || []).filter(function (x) { return x.id === (item.id || ""); })[0];
      if (d) {
        item.plan = item.plan || {};
        if (d.ai) item.plan.ai = d.ai;
        if (d.rule) item.plan.rule = d.rule;
        if (d.symptom && !item.plan.symptom) item.plan.symptom = d.symptom;
        if ((d.foods || []).length && !(item.plan.foods || []).length) item.plan.foods = d.foods;
      }
    }
  } catch (e) { }
  /* 原文固定为最初的版本：已经改过的话沿用上次存下的 before */
  const _pb = (p.repair && p.repair.before) ? p.repair.before : null;
  const before = _pb ? {
    why: _pb.why || "", cautions: _pb.cautions || [], steps: _pb.steps || [], freq: _pb.freq || ""
  } : { why: p.why || p.whyFull || "", cautions: p.cautions || [], steps: p.steps || [], freq: p.freq || "" };
  if (!before.why && !before.steps.length) return { ok: false, error: "这条没有可改的正文" };

  const llm = require(path.join(REPO, "lib", "llm.js"));
  const issues = []
    .concat((p.ai && p.ai.issues) || [])
    .concat((p.rule && p.rule.checks || []).filter(function (c) { return c.verdict && c.verdict !== "pass"; }).map(function (c) { return (c.name || "") + "：" + (c.why || ""); }));
  const prompt = [
    "你是食疗内容编辑。按下面的审核意见修改这条方案，只输出 JSON，不要解释。",
    "输出格式：{\"why\":\"改后的为什么吃\",\"cautions\":[\"注意1\"],\"steps\":[\"步骤1\"]}",
    "要求：不写疗效承诺，不写诊断，不禁忌夸大；保留原有做法顺序。",
    "原文：" + JSON.stringify({ title: p.title || item.title, why: before.why, cautions: before.cautions, steps: before.steps }),
    "审核意见：" + JSON.stringify(issues).slice(0, 1200)
  ].join("\n");

  /* 没额度就立刻报，不干等 */
  let raw = null;
  try { raw = await llm.chat([{ role: "user", content: prompt }], { timeoutMs: 90000, failFast: true }); }
  catch (e) { return { ok: false, error: "模型调用失败：" + String(e && e.message || "").slice(0, 60) }; }
  const j = llm.parseJson(String(raw).replace(/\`\`\`json|\`\`\`/g, ""));
  if (!j) return { ok: false, error: "模型返回格式不对" };

  const after = { why: j.why || before.why, cautions: j.cautions || before.cautions, steps: j.steps || before.steps, freq: before.freq };
  item.plan = item.plan || {};
  item.plan.repair = { why: after.why, cautions: after.cautions, steps: after.steps, before: before, after: after, note: "人工点「让 AI 改一版」生成" };
  item.plan.why = after.why;
  item.plan.cautions = after.cautions;
  item.plan.steps = after.steps;
  try { fs.writeFileSync(D.queue, JSON.stringify(q, null, 2), "utf8"); } catch (e) { }
  try {
    fs.writeFileSync(path.join(REPO, "data", "repairs", item.id || "tmp.json"), JSON.stringify({ qid: qid, before: before, after: after }, null, 2), "utf8");
  } catch (e) { }
  return { ok: true, before: before, after: after };
}

function apiAuditSample(payload) {
  const n = Math.max(1, Math.min(10, Number(payload.n || 5)));
  const seed = String(payload.seed || "");

  /* 取库里已上刊的方案 */
  let detail;
  try { detail = apiAuditDetail(); } catch (e) { return { ok: false, error: "读不到库" }; }
  /* 抽样范围 = 整个字典（已上刊 + 候选）。候选被抽中并通过后，会真的回流进大库 */
  const items = (detail.items || []);
  if (!items.length) return { ok: false, error: "库里没有已上刊条目" };

  /* 确定性打乱（同一个 seed 抽同一批，方便复现） */
  const rand = (function (str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; };
  })(seed || String(Date.now()));
  const pool = items.slice();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const t = pool[i]; pool[i] = pool[j]; pool[j] = t;
  }
  const picked = pool.slice(0, n);
  return { ok: true, picked: picked.length, total: items.length, seed: seed || "(时间)", items: picked };
}


/* 实测某条方案的所有来源是否还活着 */
/* 专栏文章核验：知乎反爬导致直接抓页面 403，改用官方搜索按标题反查。
   能搜回同一篇 → 说明它还在；搜不到 → 标记待人工确认。 */
async function verifyColumnBySearch(url, title, secret, fallbackQuery) {
  const m = String(url).match(/\/p\/(\d+)/);
  if (!m || !secret) return null;
  const pid = m[1];
  const queries = [];
  const t = String(title || "").replace(/\s*-\s*知乎\s*$/, "").trim();
  if (t && t.length >= 6 && !/检索素材|AI 抽取依据/.test(t)) queries.push(t);
  if (fallbackQuery) queries.push(fallbackQuery);
  for (const q of queries) {
    try {
      const u = "https://developer.zhihu.com/api/v1/content/zhihu_search?Query=" +
        encodeURIComponent(q) + "&Count=10";
      const res = await fetch(u, { signal: AbortSignal.timeout(20000),
        headers: { Authorization: "Bearer " + secret, "X-Request-Timestamp": String(Math.floor(Date.now() / 1000)) } });
      const body = await res.json().catch(() => null);
      if (!body || (body.Code !== undefined && body.Code !== 0)) continue;
      const items = ((body.Data || {}).Items || []);
      const hit = items.some((x) => String(x.Url || x.URL || "").indexOf("/p/" + pid) >= 0);
      if (hit) return { state: "ok", note: "官方搜索仍能搜到这篇（文章还在）" };
    } catch (e) { }
  }
  return { state: "unverified", note: "搜索结果里没找到这篇（可能已删或被降权，建议人工点开确认）" };
}

async function apiAuditLive(payload) {
  const id = String(payload.id || "");
  let detail;
  try { detail = apiAuditDetail(); } catch (e) { return { ok: false, error: "读不到库" }; }
  const item = (detail.items || []).filter((x) => x.id === id)[0];
  if (!item) return { ok: false, error: "没有这条" };

  const secret = loadSecret();
  const lc = require(path.join(REPO, "lib", "linkcheck.js"));
  const out = [];
  for (const src of (item.sources || [])) {
    const url = String(src.url || "");
    if (!url) { out.push({ title: src.title, url: "", state: "no-url", note: "没有链接（团队资料）" }); continue; }
    if (!/zhihu\.com/.test(url)) { out.push({ title: src.title, url, state: "external", note: "外部链接，未核验" }); continue; }
    if (!secret) { out.push({ title: src.title, url, state: "no-secret", note: "没有密钥，无法核验" }); continue; }
    try {
      /* 知乎链接优先走官方接口（能判断"原帖是否还在"）；其余只做可达性探测 */
      let r;
      if (/zhihu\.com/.test(url)) {
        r = await lc.apiCheck(url, { secret: secret });
        /* 专栏文章：知乎反爬（直接抓页面 403），改用官方搜索按标题反查同一篇 */
        if (r && (r.state === "unverified" || r.state === "missing")) {
          try {
            const vr = await verifyColumnBySearch(url, src.title, secret, item.title);
            if (vr) r = vr;
            else {
              const pr = await lc.probe(url);
              r = { state: pr && pr.ok ? "reachable" : "unverified",
                    note: "页面请求 HTTP " + (pr ? pr.status : "?") };
            }
          } catch (e) { }
        }
      } else {
        const pr = await lc.probe(url);
        r = { state: pr && pr.ok ? "ok" : (pr && pr.status === 404 ? "dead" : "unverified"),
              note: pr ? ("HTTP " + pr.status) : "" };
      }
      out.push({ title: src.title, url, state: (r && r.state) || "unverified", note: (r && r.note) || "" });
    } catch (e) {
      out.push({ title: src.title, url, state: "error", note: String((e && e.message) || e).slice(0, 80) });
    }
  }
  const dead = out.filter((x) => x.state === "dead").length;
  const okCount = out.filter((x) => x.state === "ok").length;
  return {
    ok: true, id, title: item.title,
    sources: out,
    alive: okCount, dead: dead,
    verdict: dead > 0 ? "dead-source" : (okCount > 0 ? "alive" : "unverifiable"),
    checkedAt: new Date().toISOString().slice(0, 16).replace("T", " ")
  };
}

function apiSocialStats() {
  const heat = socialHeat();
  const detail = (() => { try { return apiAuditDetail(); } catch (e) { return { items: [] }; } })();
  const byId = {};
  (detail.items || []).forEach((x) => { byId[x.id] = x; });

  const items = heat.map((h) => {
    const p = byId[h.planId] || null;
    return Object.assign({}, h, {
      title: p ? p.title : "（候选库里找不到，可能已下架）",
      symptom: p ? p.symptom : "",
      published: p ? p.published : false,
      rule: p && p.rule ? p.rule.verdict : null,
      ai: p && p.ai ? p.ai.verdict : null,
      repaired: p ? !!p.repair : false,
      /* 只有已上刊的才可能被用户看到/互动；该复核 = 有人用 且 AI或规则判了不通过 */
      needReview: !p ? false : (
        (p.ai && p.ai.verdict === "fail") ||
        (p.rule && p.rule.verdict === "fail"))
    });
  });

  const totals = heat.reduce((a, x) => {
    a.likes += x.likes; a.shares += x.shares; a.comments += x.comments; return a;
  }, { likes: 0, shares: 0, comments: 0 });

  return {
    ok: true, totals: totals, items: items,
    hot: items.filter((x) => x.heat >= 3).length,
    need_queue: items.filter((x) => x.needReview && x.heat >= 3).length
  };
}

function apiSocialToQueue(payload) {
  const onlyId = payload && payload.planId ? String(payload.planId) : "";
  const stats = apiSocialStats();
  const queueFile = path.join(REPO, "data", "review-queue.json");
  const q = readJsonSafe(queueFile, { generated_at: new Date().toISOString(), counts: {}, items: [] });
  q.items = q.items || [];
  const have = {};
  q.items.forEach((x) => { have[x.qid] = true; });

  const added = [];
  stats.items.forEach((x) => {
    if (x.heat < 3 || !x.needReview) return;
    if (onlyId && String(x.planId || x.id) !== onlyId) return;
    const qid = "engage-" + x.planId;
    if (have[qid]) return;
    q.items.push({
      qid: qid,
      type: "engage",
      level: x.heat >= 8 ? "high" : "mid",
      title: "有人用过但没复核：" + x.title,
      detail: "点赞 " + x.likes + " · 分享 " + x.shares + " · 评论 " + x.comments +
        "（热度 " + x.heat + "）。" + (x.published ? "已上刊，但 AI 判 " + (x.ai || "未判") + "。" : "还没上刊。") +
        "用户已经在用，先把它审一遍。",
      refs: [{ id: x.planId, title: x.title, symptom: x.symptom }],
      action_suggest: "优先复查：内容站不站得住、禁忌够不够、来源对不对得上；确认后通过即上刊",
      status: "pending",
      created_at: new Date().toISOString()
    });
    have[qid] = true;
    added.push(x.title);
  });

  if (added.length) {
    q.counts = {
      total: q.items.length,
      pending: q.items.filter((x) => x.status === "pending").length,
      by_type: q.items.reduce((a, x) => { a[x.type] = (a[x.type] || 0) + 1; return a; }, {})
    };
    q.generated_at = new Date().toISOString();
    writeJsonSafe(queueFile, q);
    appendAudit({ job: "engage-queue", added: added.length, titles: added.slice(0, 10) });
  }
  return { ok: true, added: added.length, titles: added };
}

/* ---------------------------------------------------------------------------
   前端诊断：把浏览器里的报错和点击事件回传到服务端，方便在没有控制台时排查
   落盘：data/client-log.jsonl（最多保留最近 200 条）
   --------------------------------------------------------------------------- */
function apiClientLog(payload) {
  const file = path.join(ROOT, "data", "client-log.jsonl");
  const rec = {
    at: new Date().toISOString(),
    kind: String(payload.kind || "log").slice(0, 24),
    msg: String(payload.msg || "").slice(0, 600),
    stack: String(payload.stack || "").slice(0, 900),
    detail: payload.detail || null
  };
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.appendFileSync(file, JSON.stringify(rec) + "\n", "utf8");
  } catch (e) { return { ok: false, error: String(e && e.message) }; }
  return { ok: true };
}
/* 分享计数
   说明：只能统计「点了分享按钮」这个动作，无法确认对方真的发出去了
        （系统分享面板可能被取消，复制也可能没粘出去）。
        所以这里叫「分享动作数」，界面上也这么写，不假装是传播量。 */
function apiShare(payload) {
  const id = String(payload.planId || "").trim();
  const visitor = String(payload.visitor || "").trim() || "anon";
  const method = String(payload.method || "unknown").slice(0, 12);
  const country = String(payload.country || "").slice(0, 8) || "NA";
  if (!id) return { ok: false, error: "缺 planId" };

  const d = readSocial();
  d.shares = d.shares || {};
  d.share_by = d.share_by || {};
  d.share_log = d.share_log || [];

  /* 同一个人反复点分享，只记一次（避免自己刷数） */
  const set = d.share_by[visitor] = d.share_by[visitor] || [];
  const already = set.indexOf(id) !== -1;
  if (!already) {
    set.push(id);
    d.shares[id] = (d.shares[id] || 0) + 1;
  }
  if (!already) {
    d.share_country = d.share_country || {};
    const scm = d.share_country[id] = d.share_country[id] || {};
    scm[country] = (scm[country] || 0) + 1;
  }
  if (d.share_log.length < 500) {
    d.share_log.push({ planId: id, at: new Date().toISOString(), method: method, repeat: already });
  }
  writeSocial(d);
  return { ok: true, planId: id, shares: d.shares[id] || 0, counted: !already };
}

function apiComment(payload) {
  const id = String(payload.planId || "").trim();
  const visitor = String(payload.visitor || "").trim() || "anon";
  if (!id) return { ok: false, error: "缺 planId" };

  const r = CF.check(payload.text);
  if (!r.ok) {
    const pick = String(payload.lang || "zh") === "en" ? (r.reason_en || r.reason) : r.reason;
    return { ok: false, filtered: true, rule: r.rule || null, reason: pick, reason_zh: r.reason, reason_en: r.reason_en || null, error: pick };
  }

  const d = readSocial();
  d.comments = d.comments || {};
  const list = d.comments[id] = d.comments[id] || [];
  if (list.length >= 50) return { ok: false, error: "这一条的评论已经很多了，先看看别人的吧。" };

  const rec = { id: "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), text: r.text, at: new Date().toISOString(), visitor: visitor.slice(0, 24) };
  list.push(rec);
  writeSocial(d);
  return { ok: true, planId: id, comment: { id: rec.id, text: rec.text, at: rec.at }, count: list.length };
}

/* ---------------------------------------------------------------------------
   人工修改：不同意 AI 的改法时，人直接改
   写入 data/repairs/<planId>.json（source=human），并同步到 staging 与生产库；
   之后可以一键重编前台，让改动立刻出现在产品里。
   --------------------------------------------------------------------------- */
function apiReviewEdit(payload) {
  const planId = String(payload.planId || "").trim();
  const by = String(payload.by || "").trim();
  if (!planId) return { ok: false, error: "缺 planId" };
  if (!by) return { ok: false, error: "必须填「谁改的」。人工修改也要能追到人。" };

  const why = payload.why_zh != null ? String(payload.why_zh).trim() : null;
  const cautions = Array.isArray(payload.cautions_zh) ? payload.cautions_zh.map((s) => String(s).trim()).filter(Boolean) : null;
  const steps = Array.isArray(payload.steps_zh) ? payload.steps_zh.map((s) => String(s).trim()).filter(Boolean) : null;
  const freq = payload.freq_zh != null ? String(payload.freq_zh).trim() : null;
  const note = String(payload.note || "").trim();

  /* 兜底校验：人工也不能写违规内容 */
  const REDLINE = /治愈|根治|包治|药到病除|治疗|处方|开方|剂量|疗程|有效率|偏方|秘方/;
  const all = [why, freq, note].concat(cautions || [], steps || []).filter(Boolean).join(" ");
  if (REDLINE.test(all)) {
    return { ok: false, error: "改动里含红线词（治疗/处方/剂量/疗程等），不能保存。" };
  }
  const wantSources = !!payload.source_ids || !!(payload.add_sources && payload.add_sources.length);
  if (!why && !cautions && !steps && !freq && !wantSources) return { ok: false, error: "什么都没改" };

  const patch = {};
  if (why) patch.why_zh = why;
  if (cautions && cautions.length) patch.cautions_zh = cautions;
  if (steps && steps.length) patch.steps_zh = steps;
  if (freq) patch.freq_zh = freq;

  /* ---------------- 来源编辑（人工换来源 / 补来源） ---------------- */
  const addedSources = [];
  if (wantSources) {
    const keepIds = Array.isArray(payload.source_ids) ? payload.source_ids.map(String) : null;
    const addList = (Array.isArray(payload.add_sources) ? payload.add_sources : [])
      .map((x) => ({ url: String((x && x.url) || "").trim(), title: String((x && x.title) || "").trim() }))
      .filter((x) => x.url);

    const badUrl = addList.filter((x) => !/\/answer\/\d+|\/p\/\d+|\/question\/\d+/.test(x.url));
    if (badUrl.length) {
      return { ok: false, error: "新来源必须是知乎原帖/专栏链接（含 /answer/数字 或 /p/数字）。这条不合格：" + badUrl[0].url.slice(0, 60) };
    }

    const newIds = [];
    const SRC = [path.join(REPO, "dict", "sources.json"), path.join(REPO, "dict", "production", "sources.json")];
    addList.forEach((x) => {
      const id = "man-" + require("crypto").createHash("sha1").update(x.url).digest("hex").slice(0, 8);
      newIds.push(id);
      const rec = {
        id: id, kind: "zhihu", level: "L4",
        title_zh: x.title || "人工补充的知乎来源",
        author: "人工补充", url: x.url,
        added_by: by, added_at: new Date().toISOString()
      };
      addedSources.push(rec);
      SRC.forEach((f) => {
        const doc = readJsonSafe(f, { legacy: [] });
        doc.legacy = doc.legacy || [];
        if (!doc.legacy.some((s) => s.id === id || (s.url && s.url === x.url))) doc.legacy.push(rec);
        writeJsonSafe(f, doc);
      });
    });

    const finalIds = Array.from(new Set((keepIds || []).concat(newIds)));
    if (!finalIds.length) return { ok: false, error: "来源不能全删，至少留一条" };
    patch.source_ids = finalIds;
  }

  const now = new Date().toISOString();
  const repairDir = path.join(REPO, "data", "repairs");
  fs.mkdirSync(repairDir, { recursive: true });
  const file = path.join(repairDir, planId + ".json");

  /* 保留上一次（AI 的或更早人工的）改动，方便对比/回退 */
  const prev = readJsonSafe(file, null);
  const rec = {
    plan_id: planId,
    patched_at: now,
    source: "human",
    patched_by: by,
    model: "人工：" + by,
    note: note || "人工修改",
    patch: patch,
    prev: prev ? { source: prev.source || "ai", patched_at: prev.patched_at, patch: prev.patch, note: prev.note } : null
  };
  writeJsonSafe(file, rec);

  /* 同步到 staging 与生产库（如果这条已发布） */
  const applied = [];
  [
    { name: "staging", f: path.join(REPO, "dict", "plans.json") },
    { name: "production", f: path.join(REPO, "dict", "production", "plans.json") }
  ].forEach((t) => {
    const doc = readJsonSafe(t.f, null);
    if (!doc || !doc.items) return;
    const p = doc.items.filter((x) => x.id === planId)[0];
    if (!p) return;
    Object.keys(patch).forEach((k) => { p[k] = patch[k]; });
    p.human_edited_at = now;
    p.human_edited_by = by;
    writeJsonSafe(t.f, doc);
    applied.push(t.name);
  });

  appendAudit({ job: "human-edit", plan: planId, by, note: note || "人工修改", fields: Object.keys(patch), applied });

  /* 人工修改保存后自动重编前台（不再需要手动点「重编前台」） */
  let built = null;
  if (applied.indexOf("production") !== -1) {
    try { built = apiRebuildWeb(); } catch (e) { }
  }
  return {
    ok: true,
    applied,
    fields: Object.keys(patch),
    added_sources: addedSources.map((x) => ({ id: x.id, title: x.title_zh, url: x.url })),
    rebuilt: built ? !!built.ok : false,
    hint: applied.indexOf("production") !== -1
      ? (built && built.ok ? "已写入生产库并重编前台，产品里已生效" : "已写入生产库；重编前台失败，请稍后重试")
      : "已写入候选区；这条还没发布，通过后才会生效"
  };
}

/* 重编前台（把生产库编译成 data-prod.js） */
function apiRebuildWeb() {
  const { execFileSync } = require("child_process");
  try {
    execFileSync(process.execPath, [path.join(REPO, "tools", "build-web-data.js")], {
      cwd: REPO, stdio: "ignore", timeout: 120000
    });
    const st = fs.statSync(path.join(ROOT, "assets", "data-prod.js"));
    return { ok: true, at: st.mtime.toISOString(), kb: Math.round(st.size / 1024) };
  } catch (e) {
    return { ok: false, error: "重编失败：" + String((e && e.message) || e) };
  }
}

/* ---------------------------------------------------------------------------
   抽检明细：把「查了什么 + 依据是什么」直接给到界面
   数据来源：dict/*.json（候选） + data/audit/**（规则/AI/来源） + data/repairs + 生产库
   --------------------------------------------------------------------------- */
function apiAuditDetail() {
  const REPO = path.resolve(ROOT, "..");
  const readJ = (p, fb) => readJsonSafe(p, fb);
  const dirList = (d, filter) => { try { return fs.readdirSync(d).filter(filter); } catch (e) { return []; } };

  const plans = (readJ(path.join(REPO, "dict", "plans.json"), { items: [] }).items || []).filter((p) => !p.alias_of);
  const syms = readJ(path.join(REPO, "dict", "symptoms.json"), { items: [] }).items || [];
  const symById = {}; syms.forEach((s) => { symById[s.id] = s; });

  const srcById = {};
  (readJ(path.join(REPO, "dict", "sources.json"), { legacy: [] }).legacy || []).forEach((s) => { srcById[s.id] = s; });

  const srcIdx = readJ(path.join(REPO, "data", "audit", "sources", "index.json"), null);
  const citable = new Set((srcIdx && srcIdx.citable) || []);
  const notCitable = new Set(((srcIdx && srcIdx.not_citable) || []).map((x) => x.id));

  const srcDetail = {};
  dirList(path.join(REPO, "data", "audit", "sources"), (f) => f.endsWith(".json") && f !== "index.json").forEach((f) => {
    const d = readJ(path.join(REPO, "data", "audit", "sources", f), null);
    if (d && d.source_id) srcDetail[d.source_id] = d;
  });

  const ruleById = {};
  dirList(path.join(REPO, "data", "audit", "plans"), (f) => f.endsWith(".json")).forEach((f) => {
    const d = readJ(path.join(REPO, "data", "audit", "plans", f), null);
    if (d && d.plan_id) ruleById[d.plan_id] = d;
  });

  const aiById = {};
  dirList(path.join(REPO, "data", "audit", "ai"), (f) => f.endsWith(".json") && ["index.json", "cache.json"].indexOf(f) === -1).forEach((f) => {
    const d = readJ(path.join(REPO, "data", "audit", "ai", f), null);
    if (d && d.id) aiById[d.id] = d;
  });

  const repairById = {};
  dirList(path.join(REPO, "data", "repairs"), (f) => f.endsWith(".json")).forEach((f) => {
    const d = readJ(path.join(REPO, "data", "repairs", f), null);
    if (d && d.plan_id) repairById[d.plan_id] = d;
  });

  const published = new Set();
  (readJ(path.join(REPO, "dict", "production", "plans.json"), { items: [] }).items || []).forEach((p) => published.add(p.id));

  const CHECK_NAME = { provenance: "①可点回", compliance: "②红线", safety: "③安全", credibility: "④可信", duplicate: "⑤重复", completeness: "⑥完整" };

  const items = plans.map((p) => {
    const r = ruleById[p.id] || null;
    const a = aiById[p.id] || null;
    const rep = repairById[p.id] || null;
    const srcIds = Array.from(new Set((p.source_ids || []).concat(p.zhihu_source_ids || [])));

    return {
      id: p.id,
      title: p.title_zh,
      symptom: (symById[p.symptom_id] || {}).zh || p.symptom_id,
      published: published.has(p.id),
      rule: r ? {
        verdict: r.verdict, score: r.score,
        checks: ["provenance", "compliance", "safety", "credibility", "duplicate", "completeness"].map((k) => {
          const c = (r.checks || {})[k];
          if (!c) return null;
          return {
            key: k, name: CHECK_NAME[k], verdict: c.verdict,
            why: (c.items || []).filter((it) => !it.ok).map((it) => it.msg).slice(0, 3)
          };
        }).filter(Boolean)
      } : null,
      ai: a ? {
        verdict: a.verdict, score: a.score, summary: a.summary || "",
        issues: (a.issues || []).map((it) => (typeof it === "string" ? { type: it, detail: "", fix: "" } : { type: it.type, detail: it.detail, fix: it.fix }))
      } : null,
      repair: rep ? { note: (rep.patch || {}).note || "", cautions: (rep.patch || {}).cautions_zh || [], at: rep.patched_at } : null,
      why: String(p.why_zh || "").slice(0, 300),
      whyFull: p.why_zh || "",
      cautions: p.cautions_zh || [],
      steps: p.steps_zh || [],
      freq: p.freq_zh || "",
      foods: (p.items || []).map((i) => i.food_id + " " + (i.cook_qty || "")),
      sources: srcIds.map((id) => {
        const s = srcById[id] || {};
        const det = srcDetail[id] || {};
        const prov = (det.checks && det.checks.provenance) || {};
        const live = prov.live_check || {};
        const url = s.url || "";
        const kind = /\/answer\/\d+/.test(url) ? "知乎回答" : (/\/p\/\d+/.test(url) ? "知乎专栏" : (url ? "搜索页" : "无链接"));
        return {
          id, title: s.title_zh || id, url, kind,
          level: s.level || (s.kind === "team" ? "L3" : "L4"),
          citable: citable.has(id) ? "yes" : (notCitable.has(id) ? "no" : "unknown"),
          live: live.state || ""
        };
      })
    };
  });

  /* 已上刊数一律以生产库文件为准，避免和前台/接口对不上 */
  let _prodCount = null;
  try {
    const _p = JSON.parse(fs.readFileSync(path.join(REPO, "dict", "production", "plans.json"), "utf8"));
    _prodCount = (_p.items || []).filter((x) => !x.alias_of).length;
  } catch (e) { }
  const counts = {
    total: items.length,
    published: (_prodCount != null ? _prodCount : items.filter((x) => x.published).length),
    rule: items.reduce((a, x) => { if (x.rule) a[x.rule.verdict] = (a[x.rule.verdict] || 0) + 1; return a; }, {}),
    ai: items.reduce((a, x) => { if (x.ai) a[x.ai.verdict] = (a[x.ai.verdict] || 0) + 1; return a; }, {}),
    repaired: items.filter((x) => x.repair).length,
    /* 已抽检：抽检运行记录里出现过的条数（清掉 audit-run 即从 0 开始） */
    audited: (function () {
      try {
        const dir = path.join(REPO, "data", "audit-run");
        const ids = new Set();
        fs.readdirSync(dir).filter(function (f) { return /\.json$/.test(f); }).forEach(function (f) {
          try {
            const j = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
            (j.items || []).forEach(function (x) { if (x && x.id) ids.add(x.id); });
          } catch (e) { }
        });
        return ids.size;
      } catch (e) { return 0; }
    })(),
    sources: { total: (srcIdx && srcIdx.total) || 0, citable: citable.size, blocked: notCitable.size }
  };

  const _idxFile = path.join(REPO, "data", "audit", "index.json");
  let _checkedAt = "";
  try { _checkedAt = new Date(fs.statSync(_idxFile).mtimeMs).toISOString().slice(0, 16).replace("T", " "); } catch (e) { }
  return {
    checked_at: _checkedAt,
    ok: true,
    counts,
    legend: {
      rules: [
        ["①可点回原帖", "来源里有没有知乎答案/专栏这种真原帖；只有搜索页、或来源被判不可引用，都算问题"],
        ["②医疗红线", "扫治愈/根治/处方/开方/偏方/秘方/有效率（一票否决）；治疗/疗效/剂量只记警告；日一剂/水煎服算剂量写法"],
        ["③安全性", "食材是否在《药食同源目录》初判清单；是否命中已下架清单；有无特殊人群禁忌标签"],
        ["④可信度", "L1 目录内食材数 + L3 团队资料 + 模型复核高置信来源数 + 「为什么」的解释长度"],
        ["⑤重复", "标题相似度 + 食材指纹重合；证型级还查「方子被完全包含」"],
        ["⑥完整性", "9 个必填项：中英文名/为什么≥20字/食材≥2/用量/做法≥2步/频次/禁忌/来源"]
      ],
      ai: [
        ["①引用对得上", "来源标题与方案内容是否匹配（原帖是否存在由官方 API 判，不给模型猜）"],
        ["②合规", "有无诊疗结论、疗效承诺、开方、剂量、疗程、替代就医"],
        ["③重复", "与疑似重复条目是否同一道菜"],
        ["④安全", "只判两件：特殊人群有没有写禁忌；有没有写「什么情况别吃/什么时候就医」。食材归属由白名单给，不让模型猜"],
        ["⑤可信", "有无可执行细节（食材/用量/做法/频次），还是泛泛而谈"]
      ],
      sources: [
        ["可点回原帖", "URL 是 answer/article 才算原帖"],
        ["原帖存活", "官方 question_answers 还能取到=仍在；取不到=已失效；专栏文章接口覆盖不到，标「无法核验」"],
        ["红线 / 商业推广", "扫强词 + 加微信/扫码/代购/下单等导流痕迹"],
        ["可信度 / 重复 / 完整性", "模型置信 + 专业来源 + 赞同；同 URL/近似标题；标题作者链接摘要四项"]
      ]
    },
    items: items.sort((a, b) => (b.published ? 1 : 0) - (a.published ? 1 : 0) || String(a.title).localeCompare(String(b.title)))
  };
}
function loadSecret() {
  const env = path.join(REPO, "probe", ".env");
  if (!fs.existsSync(env)) return process.env.ZHIHU_ACCESS_SECRET || "";
  fs.readFileSync(env, "utf8").split(/\r?\n/).forEach((l) => {
    const s = l.trim(); if (!s || s.startsWith("#")) return;
    const i = s.indexOf("="); if (i < 1) return;
    const k = s.slice(0, i).trim(), v = s.slice(i + 1).trim();
    if (!process.env[k] && v) process.env[k] = v;
  });
  return process.env.ZHIHU_ACCESS_SECRET || "";
}

async function apiAiExtract(payload) {
  const topic = String(payload.topic || "").trim();
  const query = String(payload.query || "").trim();
  if (!topic) return { ok: false, error: "请填写要抽取的主题，例如「便秘」" };

  const secret = loadSecret();
  if (!secret) return { ok: false, error: "没有猜到的 Access Secret。请先在 probe/.env 配好 ZHIHU_ACCESS_SECRET。" };

  const extract = require(path.join(REPO, "lib", "extract.js"));
  let r;
  try {
    r = await extract.extract({ topic, query: query || undefined, secret, count: 5 });
  } catch (e) {
    return { ok: false, error: "抽取失败：" + String((e && e.message) || e) };
  }
  if (!r.ok) {
    return { ok: false, error: "模型两次都没通过格式校验", errors: (r.errors || []).slice(0, 10) };
  }

  /* 自动修正 */
  const autofix = require(path.join(REPO, "tools", "autofix.js"));

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const file = path.join(importsDir(), "ai-import-" + stamp + ".json");
  fs.mkdirSync(importsDir(), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({
    _type: "import-candidate",
    _source: "ai-extract",
    imported_at: new Date().toISOString(),
    imported_by: "AI 导入台（web）",
    topic,
    status: "pending_audit",
    note: "AI 从知乎素材抽取的候选草稿。必须跑 tools/pipeline.js 抽检 + 人签字，才会进生产库。",
    material: (r.material || []).map((m) => ({ title: m.title, url: m.url, author: m.author, upvotes: m.upvotes })),
    thread: r.thread || null,
    overlap: r.overlap || null,
    payload: r.payload
  }, null, 2) + "\n", "utf8");

  /* 触发一次自动修正，产出 .fixed.json */
  let fixedInfo = null;
  try {
    fixedInfo = autofix.fixOne(file);
  } catch (e) { /* 修正失败不影响候选落盘 */ }

  /* 入库前预检：抽完立刻给「查了什么 / 依据是什么」，纯本地不耗额度 */
  let precheck = null;
  try {
    const pc = require(path.join(REPO, "lib", "precheck.js"));
    const fx = fixedInfo && fixedInfo.ok ? null : null;
    precheck = pc.run(r.payload, { thread: r.thread, overlap: r.overlap, material: r.material });
  } catch (e) { precheck = null; }

  return {
    ok: true,
    file: path.basename(file),
    material: (r.material || []).length,
    originals: (r.material || []).filter((m) => /\/answer\/|\/p\/\d+/.test(m.url)).length,
    attempts: r.attempts,
    thread: r.thread || null,
    overlap: r.overlap || null,
    precheck: precheck,
    conditions: (r.payload.conditions || []).map((c) => ({
      zh: c.zh, pattern: c.pattern_zh,
      directions: (c.directions || []).map((d) => ({
        title: d.title_zh,
        items: (d.items || []).length,
        食材: (d.items || []).map((i) => i.id),
        why: d.why_zh,
        steps: d.steps_zh,
        cautions: d.cautions_zh,
        freq: d.freq_zh
      }))
    })),
    autofix: fixedInfo,
    next: 'node tools/pipeline.js --by "你的名字"'
  };
}

/* 旧的「清空 / 恢复 / 删除」只影响 data-admin.js（已不再作为上刊通道），保留兼容 */
function apiClear() {
  writeAdmin(null);
  return { ok: true, message: "已清空后台旧内容（data-admin.js）。生产库不受影响，用 tools/pipeline.js 管理。" };
}

function apiReset() {
  writeAdmin(null);
  return { ok: true, message: "已重置后台旧内容。" };
}

function apiDelete(id) {
  return { ok: false, errors: ["内容导入已改为候选模式，不再直接删除线上内容。请到「人工抽检」tab 或命令行处理。"] };
}

function apiState() {
  const cur = readAdmin();
  return {
    ok: true,
    cleared: !!(cur && cur.cleared),
    conditions: (cur && cur.conditions) || [],
    baseCount: BASE.conditions.length
  };
}

/* ==========================================================================
   人工抽检通道（第二 tab）
   数据在仓库根目录的 data/ 下（和 tools/promote.js、jobs/daily.js 共用）
   ========================================================================== */
const REPO = path.resolve(ROOT, "..");
const D = {
  queue: path.join(REPO, "data", "review-queue.json"),
  audit: path.join(REPO, "data", "audit.jsonl"),
  snapshots: path.join(REPO, "data", "snapshots"),
  heartbeat: path.join(REPO, "data", "daily-heartbeat.json"),
  prodManifest: path.join(REPO, "dict", "production", "_manifest.json")
};

function readJsonSafe(f, fb) {
  try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch (e) { return fb; }
}
function writeJsonSafe(f, obj) {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const tmp = f + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 2) + "\n", "utf8");
  fs.renameSync(tmp, f);
}
function appendAudit(entry) {
  try {
    fs.mkdirSync(path.dirname(D.audit), { recursive: true });
    fs.appendFileSync(D.audit, JSON.stringify(Object.assign({ at: new Date().toISOString() }, entry)) + "\n", "utf8");
  } catch (e) { /* 忽略 */ }
}

const TYPE_MAP = { source: "溯源", duplicate: "重复", whitelist: "药食同源", root_cause: "根因", plan: "方案" };

function apiReviewQueue() {
  const q = readJsonSafe(D.queue, null);
  if (!q) return { ok: false, error: "还没有审查队列。先在项目根目录跑： node jobs/daily.js" };
  const items = (q.items || []);
  const pending = items.filter((x) => x.status === "pending");
  const manifest = readJsonSafe(D.prodManifest, null);
  const hb = readJsonSafe(D.heartbeat, null);

  /* 给每条附上方案全文 + 来源链接，让人不用切 tab 就能判断 */
  const byId = {};
  try {
    const det = apiAuditDetail();
    (det.items || []).forEach((x) => { byId[x.id] = x; });
  } catch (e) { /* 明细不可用就只给队列本身 */ }

  const TYPE_NAME = { source: "溯源", duplicate: "重复", whitelist: "药食同源", root_cause: "根因", check: "逐条复检", ai_review: "AI 抽查" };
  const enriched = pending.slice(0, 60).map((x) => {
    const m = String(x.qid || "").match(/^(?:chk|ai|plan)-(.+)$/);
    /* 主库里查不到时，用写队列时保存的正文（演示样本走这条） */
    /* 队列里存过「让 AI 改一版」的结果时，优先保留（否则会被主库数据覆盖掉） */
    /* 详情里的 plan 留着做兜底：合并返修记录时不要把 AI 判定一起丢掉 */
    var basePlan = (m && byId[m[1]]) ? byId[m[1]] : null;
    var plan = basePlan;
    if (x.plan && (!plan || (x.plan.repair && x.plan.repair.before) || (!plan.repair && x.plan.repair))) {
      plan = Object.assign({}, plan || {}, x.plan);
    }
    if (basePlan) {
      if ((!plan.ai || !(plan.ai.issues || []).length) && basePlan.ai) plan.ai = basePlan.ai;
      if (!plan.rule && basePlan.rule) plan.rule = basePlan.rule;
      if (!plan.symptom && basePlan.symptom) plan.symptom = basePlan.symptom;
      if ((!plan.foods || !plan.foods.length) && basePlan.foods) plan.foods = basePlan.foods;
      /* 来源链接也补回：队列里存的是空数组，字典里其实有 source_ids/zhihu_source_ids */
      if ((!plan.sources || !plan.sources.length) && basePlan.sources && basePlan.sources.length) plan.sources = basePlan.sources;
    }
    if (!plan) plan = x.plan || null;
    /* 这条是否已经在生产库（前台能看到） */
    var _pid = String(x.qid || "").replace(/^(?:chk|ai|plan)-/, "");
    var published = false;
    try { published = _prodIdSet().has(_pid); } catch (e) { }
    return {
      qid: x.qid, published: published,
      title: x.title,
      level: x.level,
      type: x.type,
      type_name: TYPE_NAME[x.type] || x.type,
      detail: x.detail || "",
      action_suggest: x.action_suggest || "",
      refs: x.refs || [],
      plan: plan
    };
  });

  return {
    ok: true,
    generated_at: q.generated_at,
    counts: {
      total: items.length,
      pending: pending.length,
      decided: items.filter((x) => x.status && x.status !== "pending").length,
      by_type: pending.reduce((a, x) => { a[TYPE_NAME[x.type] || x.type] = (a[TYPE_NAME[x.type] || x.type] || 0) + 1; return a; }, {})
    },
    production: manifest ? { plans: manifest.counts.plans, promoted_by: manifest.promoted_by, promoted_at: manifest.promoted_at } : null,
    heartbeat: hb ? { last_run: hb.last_run, has_change: hb.has_change, dead_sources: (hb.dead_sources || []).length } : null,
    items: enriched
  };
}

function apiReviewDecide(payload) {
  const qid = String(payload.qid || "");
  const decision = String(payload.decision || "");
  const by = String(payload.by || "").trim();
  const note = String(payload.note || "").trim();

  if (!qid || ["approve", "reject", "defer"].indexOf(decision) === -1) {
    return { ok: false, error: "参数不全（qid / decision）" };
  }
  /* 强制署名：审核记录必须能追到人 */
  if (!by) return { ok: false, error: "必须填写审核人姓名。审核记录要能追到人，这是人工抽检的全部意义。" };

  const q = readJsonSafe(D.queue, null);
  if (!q) return { ok: false, error: "没有队列文件" };
  const item = (q.items || []).filter((x) => x.qid === qid)[0];
  if (!item) return { ok: false, error: "没有 " + qid + " 这条" };

  const old = { status: item.status, note: item.note || "" };
  item.status = decision === "approve" ? "approved" : (decision === "reject" ? "rejected" : "deferred");
  item.decided_by = by;
  item.decided_at = new Date().toISOString();
  item.note = note;

  /* 快照后写回 */
  try {
    fs.mkdirSync(D.snapshots, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    writeJsonSafe(path.join(D.snapshots, stamp + "-review-queue.json"), q);
  } catch (e) { /* 快照失败不阻断 */ }
  writeJsonSafe(D.queue, q);

  appendAudit({ job: "review", qid, decision: item.status, by, note, title: item.title, prev: old.status });

  const pending = (q.items || []).filter((x) => x.status === "pending").length;

  /* 通过 → 立刻回流大库；驳回 → 若已上刊则下刊（前台立刻不可见） */
  let promo = null;
  const m = String(qid).match(/^(?:ai|chk|plan)-(.+)$/);
  if (decision === "approve" && m) {
    try { promo = promoteOne(m[1], by); } catch (e) { promo = { ok: false, error: String(e && e.message) }; }
  }
  if (decision === "reject" && m) {
    try {
      if (_prodIdSet().has(m[1])) {
        promo = unpublishOne(m[1]);
        promo.offline = true;
        item.unpublished = true;
        writeJsonSafe(D.queue, q);
        appendAudit({ job: "unpublish", plan: m[1], by: by, note: "驳回并下刊" });
      } else {
        promo = { ok: true, offline: false };
      }
    } catch (e) { promo = { ok: false, error: String(e && e.message) }; }
  }

  return { ok: true, pending, promo: promo, item: { qid: item.qid, status: item.status, by, at: item.decided_at } };
}

function apiReviewAudit() {
  try {
    const lines = fs.readFileSync(D.audit, "utf8").trim().split(/\r?\n/).filter(Boolean).slice(-20).reverse();
    /* 标注哪些真的还能撤销：队列里这条当前是已裁决状态才算 */
    let qm = {}, qt = {};
    try {
      const q = JSON.parse(fs.readFileSync(D.queue, "utf8"));
      (q.items || []).forEach(function (x) { qm[x.qid] = x.status; if (x.title) qt[x.qid] = x.title; });
    } catch (e) { }
    return { ok: true, items: lines.map((l) => {
      try {
        const j = JSON.parse(l);
        if (j.job === "review") {
          j.undoable = (j.decision !== "undo") && qm[j.qid] && qm[j.qid] !== "pending";
          /* __titleBackfill 日志没有标题时，用字典里的菜名补 */
          if (!j.title && qt[j.qid]) j.title = qt[j.qid];
          if (!j.title) {
            try {
              if (!apiReviewAudit._tmap) {
                const _pl = JSON.parse(fs.readFileSync(path.join(REPO, "dict", "plans.json"), "utf8"));
                const _m = {};
                (_pl.items || []).forEach(function (p) { _m[p.id] = p.title_zh || p.id; });
                apiReviewAudit._tmap = _m;
              }
              const _id = String(j.qid || "").replace(/^ai-/, "");
              if (apiReviewAudit._tmap[_id]) j.title = apiReviewAudit._tmap[_id];
            } catch (e) { }
          }
          if (!j.title) j.title = j.qid || "";
        }
        return j;
      } catch (e) { return { raw: l }; }
    }) };
  } catch (e) {
    return { ok: true, items: [] };
  }
}

/* ------------------------------------------------------------------ HTTP */
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
};

const sendJson = (res, code, obj) => {
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(obj));
};

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (c) => {
      data += c;
      if (data.length > 2 * 1024 * 1024) reject(new Error("请求体过大"));
    });
    req.on("end", () => resolve(data));
    req.on("error", reject);
  });
}

function cookieHeaderFromUrl(url) {
  if (!url) return {};
  const k = url.searchParams.get("k");
  return k ? { cookie: "zwk=" + encodeURIComponent(k) } : {};
}

function serveStatic(res, urlPath, url) {
  if (urlPath === "/") urlPath = ADMIN_PAGE;

  /* 设了口令：只拦 HTML 页面。css/js/data 放行 —— 否则页面带 k 但子资源
     的请求不带 k，会把样式和脚本一起拦掉，页面又变成白底裸字。 */
  if (DEMO_PASS && needAuth(urlPath) && !authOk({ headers: cookieHeaderFromUrl(url) }, url)) {
    const body = [
      "<!doctype html><meta charset=utf-8><title>需要口令</title>",
      "<div style=\"font:15px/1.9 -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;",
      "max-width:560px;margin:80px auto;padding:0 20px;color:#2b2620\">",
      "<h2 style=\"color:#b03e27\">这个演示站需要口令</h2>",
      "<p>在链接后面加上 <code>?k=口令</code> 再打开，例如：</p>",
      "<pre style=\"background:#f6f1e8;padding:10px 12px;border-radius:8px\">",
      "http://你的地址/index.html?k=口令</pre>",
      "<p style=\"color:#8a7d6f;font-size:13px\">口令由演示者提供；没有口令时接口一律拒绝。</p>" +
      "<form style=\"margin-top:22px\" onsubmit=\"location.href='/admin.html?k='+encodeURIComponent(this.k.value);return false\">" +
      "<input name=\"k\" type=\"password\" placeholder=\"请输入演示口令\" autofocus style=\"padding:11px 14px;border:1px solid #d8cbb6;border-radius:9px;font-size:15px;width:220px;background:#fffdf8\">" +
      "<button type=\"submit\" style=\"margin-left:8px;padding:12px 24px;border:0;border-radius:10px;background:#b03e27;color:#fff;font-weight:600;font-size:15px;cursor:pointer\">进 入</button>" +
      "</form>" +
      "<p style=\"color:#a99d8b;font-size:12px;margin-top:14px\">口令由演示者提供。进入后本浏览器会记住，刷新不用再输。</p></div>"
    ].join("");
    res.writeHead(401, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
    res.end(body);
    return;
  }
  const filePath = path.join(ROOT, path.normalize(urlPath).replace(/^([/\\])+/, ""));
  if (!filePath.startsWith(ROOT)) { res.writeHead(403).end("Forbidden"); return; }
  fs.readFile(filePath, (err, buf) => {
    if (err) { res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("404 " + urlPath); return; }
    const headers = {
      "Content-Type": MIME[path.extname(filePath).toLowerCase()] || "application/octet-stream",
      /* HTML 一律不缓存（改了代码刷新就生效）；静态资源允许协商缓存 */
      "Cache-Control": /\.html$/i.test(filePath) ? "no-store" : "no-cache"
    };
    /* 页面请求里带了 k → 记进 cookie，资源请求就不用逐个带 k 了 */
    if (DEMO_PASS && url && url.searchParams.get("k") === DEMO_PASS) {
      headers["Set-Cookie"] = "zwk=" + encodeURIComponent(DEMO_PASS) + "; Path=/; SameSite=Lax";
    }
    res.writeHead(200, headers);
    res.end(buf);
  });
}

const server = http.createServer(async (req, res) => {
  let urlPath, REQ_URL = null;
  try {
    REQ_URL = new URL(req.url, "http://localhost");
    urlPath = decodeURIComponent(REQ_URL.pathname);
  } catch (e) {
    res.writeHead(400).end("Bad request");
    return;
  }

  if (urlPath.startsWith("/api/")) {
    /* /api/ 需要口令（未设 DEMO_PASS 时 authOk 恒真） */
    if (DEMO_PASS && needAuth(urlPath) && !authOk(req, REQ_URL)) {
      res.writeHead(401, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
      res.end(JSON.stringify({ ok: false, error: "后台需要口令：请在链接后加 ?k=口令" }));
      return;
    }
    try {
      if (req.method === "GET" && urlPath === "/api/state") return sendJson(res, 200, apiState());
      /* 候选草稿 */
      if (req.method === "GET" && urlPath === "/api/imports") return sendJson(res, 200, apiImports());
      /* 人工抽检 */
      if (req.method === "GET" && urlPath === "/api/review/queue") return sendJson(res, 200, apiReviewQueue());
      if (req.method === "GET" && urlPath === "/api/review/audit") return sendJson(res, 200, apiReviewAudit());
      /* 抽检明细 */
      if (req.method === "GET" && urlPath === "/api/audit/detail") return sendJson(res, 200, apiAuditDetail());
      if (req.method === "GET" && urlPath === "/api/audit/sample") {
        return sendJson(res, 200, apiAuditSample({
          n: new URL(req.url, "http://x").searchParams.get("n"),
          seed: new URL(req.url, "http://x").searchParams.get("seed")
        }));
      }
      if (req.method === "GET" && urlPath === "/api/social") return sendJson(res, 200, apiSocial());
      if (req.method === "GET" && urlPath === "/api/client-log") {
        let txt = "";
        try { txt = fs.readFileSync(path.join(ROOT, "data", "client-log.jsonl"), "utf8"); } catch (e) { }
        return sendJson(res, 200, { ok: true, lines: txt.trim() ? txt.trim().split("\n").slice(-40) : [] });
      }
      if (req.method === "GET" && urlPath === "/api/social/stats") return sendJson(res, 200, apiSocialStats());
      if (req.method === "POST") {
        const body = await readBody(req);
        let payload = {};
        try { payload = body ? JSON.parse(body) : {}; }
        catch (e) { return sendJson(res, 400, { ok: false, errors: ["请求体不是 JSON"] }); }
        if (urlPath === "/api/save") return sendJson(res, 200, apiSave(payload.text));
        if (urlPath === "/api/clear") return sendJson(res, 200, apiClear());
        if (urlPath === "/api/reset") return sendJson(res, 200, apiReset());
        if (urlPath === "/api/delete") return sendJson(res, 200, apiDelete(payload.id));
        if (urlPath === "/api/review/decide") return sendJson(res, 200, apiReviewDecide(payload));
        if (urlPath === "/api/audit/live") return sendJson(res, 200, await apiAuditLive(payload));
        if (urlPath === "/api/audit/enqueue") return sendJson(res, 200, apiAuditEnqueue(payload));
        if (urlPath === "/api/audit/run") return sendJson(res, 200, await apiAuditRun(payload));
        if (urlPath === "/api/ai-extract") {
          var _vis = String(payload.visitor || req.socket.remoteAddress || "anon");
          var _al = extractAllowed(_vis);
          if (!_al.ok) return sendJson(res, 200, { ok: false, limited: true, error: _al.error });
          _al.commit();
          return sendJson(res, 200, await apiAiExtract(payload));
        }
        if (urlPath === "/api/review/edit") return sendJson(res, 200, apiReviewEdit(payload));
        if (urlPath === "/api/review/undo") return sendJson(res, 200, apiReviewUndo(payload));
        if (urlPath === "/api/review/aifix") return sendJson(res, 200, await apiAiFix(payload));
        if (urlPath === "/api/like") return sendJson(res, 200, apiLike(payload));
        if (urlPath === "/api/comment") return sendJson(res, 200, apiComment(payload));
        if (urlPath === "/api/share") return sendJson(res, 200, apiShare(payload));
        if (urlPath === "/api/client-log") return sendJson(res, 200, apiClientLog(payload));
        if (urlPath === "/api/social/to-queue") return sendJson(res, 200, apiSocialToQueue(payload));
        if (urlPath === "/api/rebuild-web") return sendJson(res, 200, apiRebuildWeb());
      }
      return sendJson(res, 404, { ok: false, errors: ["没有这个接口"] });
    } catch (e) {
      console.error(e);
      return sendJson(res, 500, { ok: false, errors: [String((e && e.message) || e)] });
    }
  }

  serveStatic(res, urlPath, REQ_URL);
});

const PORT_ARG = process.argv.indexOf("--port");
const PORT = Number(PORT_ARG > -1 ? process.argv[PORT_ARG + 1] : (process.env.PORT || 5174));

server.listen(PORT, "0.0.0.0", () => {
  console.log("");
  console.log("  知味 ZhiWei · 内容后台已启动");
  console.log("");
  console.log("  后台：  http://localhost:" + PORT + "/admin.html");
  console.log("  前台：  http://localhost:" + PORT + "/index.html");
  console.log("");
  console.log("  保存后写入 assets/data-admin.js，刷新前台即可看到。");
  console.log("  Ctrl+C 停止。");
  console.log("");
});
