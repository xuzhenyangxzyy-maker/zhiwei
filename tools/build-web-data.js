/* =========================================================================
   知味 ZhiWei · 把生产库编译成前台可读的静态数据
   ------------------------------------------------------------------
   为什么要这一步：
     zhiwei-demo 是纯静态页面（双击 index.html 就要能跑），不能用 fetch 读后端。
     所以把 dict/production/*.json 编译成一个 <script src> 就能加载的 JS 文件。

   输出：zhiwei-demo/assets/data-prod.js
         window.ZW = { ... }   ← 加载在 data.js 之后，直接覆盖掉旧数据

   关键：输出结构与原 data.js 完全一致，所以 app.js 一行都不用改。

   跑法： node tools/build-web-data.js
   ========================================================================= */
"use strict";

const fs = require("fs");
const path = require("path");

/* 英文「说人话」映射：术语放括号里，人话放前面。只影响对外展示，不改字典。 */
const EN_PLAIN = require("./en-plain.js");
const store = require("../lib/store");

const ROOT = path.resolve(__dirname, "..");
const P = {
  prod: path.join(ROOT, "dict", "production"),
  staging: path.join(ROOT, "dict"),
  srcIndex: path.join(ROOT, "data", "audit", "sources", "index.json"),
  live: path.join(ROOT, "dict", "sources.live.json"),
  out: path.join(ROOT, "zhiwei-demo", "assets", "data-prod.js"),
  outMini: path.join(ROOT, "zhiwei-demo", "assets", "data-prod.json")
};

const prodPlans = (store.readJson(path.join(P.prod, "plans.json"), { items: [] }).items) || [];
const prodSyms = (store.readJson(path.join(P.prod, "symptoms.json"), { items: [] }).items) || [];
const prodFoods = (store.readJson(path.join(P.prod, "foods.json"), { items: [] }).items) || [];
const prodSrcs = (store.readJson(path.join(P.prod, "sources.json"), { legacy: [] }).legacy) || [];
const manifest = store.readJson(path.join(P.prod, "_manifest.json"), null);

/* 旧 data.js：借它的 meta / countries / 完整来源文案 */
const stagingSources = (store.readJson(path.join(P.staging, "sources.json"), { legacy: [] }).legacy) || [];
const liveItems = (store.readJson(P.live, { items: [] }).items) || [];

/* 旧外观字段（title_en / excerpt / meta / tags）只在 data.js 里有，按 id 补 */
const OLD_ZW = (() => {
  const vm = require("vm");
  const f = path.join(ROOT, "_extract", "desktop", "zhiwei-desktop-web", "assets", "data.js");
  if (!fs.existsSync(f)) return null;
  const ctx = vm.createContext({ window: {}, console });
  vm.runInContext(fs.readFileSync(f, "utf8"), ctx);
  return ctx.window.ZW;
})();

if (!prodPlans.length) {
  console.error("\n  生产库是空的。先跑： node tools/promote.js --by \"名字\"\n");
  process.exit(1);
}

const srcAudit = store.readJson(P.srcIndex, null);
const notCitable = new Set(((srcAudit && srcAudit.not_citable) || []).map((x) => x.id));

/* ------------------------------------------------------------------ 来源 */
/* 统一成 app.js 认识的形状：{kind, title_zh/en, author, meta_zh/en, excerpt_zh/en, tags_zh/en, url} */
const oldSrcById = {};
((OLD_ZW && OLD_ZW.sources) || {});
if (OLD_ZW) Object.keys(OLD_ZW.sources || {}).forEach((k) => { oldSrcById[k] = OLD_ZW.sources[k]; });

const liveById = {};
liveItems.forEach((x) => { liveById[x.id] = x; });

const sources = {};
prodSrcs.forEach((s) => {
  if (notCitable.has(s.id)) return;                    /* 不可引用的来源不进前台 */
  const old = oldSrcById[s.id] || {};
  const live = liveById[s.id] || {};
  const isTeam = s.kind === "team" || s.level === "L3";

  const upvotes = live.upvotes ? "赞 " + live.upvotes : "";
  const conf = live.judge && live.judge.confidence === "high" ? "高置信" : (live.judge ? "参考级" : "");
  const meta = isTeam
    ? "团队资料 · 中医顾问整理"
    : ["知乎", upvotes, conf].filter(Boolean).join(" · ");

  sources[s.id] = {
    kind: isTeam ? "team" : "zhihu",
    level: s.level || (isTeam ? "L3" : "L4"),
    title_zh: old.title_zh || s.title_zh || s.title || s.id,
    title_en: old.title_en || s.title_zh || s.id,
    author: old.author || s.author || (isTeam ? "乐子（团队中医顾问）" : "知乎用户"),
    meta_zh: old.meta_zh || meta,
    meta_en: old.meta_en || meta,
    excerpt_zh: old.excerpt_zh || String(live.excerpt || "").slice(0, 120) || (isTeam ? "团队内部整理的体质与食疗方向。" : ""),
    excerpt_en: old.excerpt_en || String(live.excerpt || "").slice(0, 120) || "",
    tags_zh: old.tags_zh || (live.foods_mentioned || []).slice(0, 3),
    tags_en: old.tags_en || (live.foods_mentioned || []).slice(0, 3),
    url: s.url || null
  };
});

/* ------------------------------------------------------------------ 食材 */
const ingredients = {};
prodFoods.forEach((f) => {
  const old = (OLD_ZW && OLD_ZW.ingredients && OLD_ZW.ingredients[f.id]) || {};
  /* production 用 local（按地区），data.js 用 loc，形状一致，只是键名不同 */
  const loc = f.local || old.loc || null;
  ingredients[f.id] = {
    zh: f.zh,
    en: f.en,
    universal: !!f.universal,
    loc: loc,
    alt_zh: old.alt_zh,
    alt_en: old.alt_en,
    store_zh: old.store_zh,
    store_en: old.store_en,
    note_zh: f.note_zh || old.note_zh,
    note_en: f.note_en || old.note_en
  };
});

/* ------------------------------------------------------------------ 方案 → directions */
/* app.js 需要：{id,title_zh/en,mood_zh/en,diet,why_zh/en,items[{id,q,q_zh}],steps_zh/en,freq,cautions,sources} */
const eviFor = (p) => {
  const ids = (p.source_ids || []).concat(p.zhihu_source_ids || []).filter((id) => !notCitable.has(id));
  const out = [];
  const seen = new Set();
  ids.forEach((id) => {
    if (seen.has(id)) return;
    seen.add(id);
    const s = sources[id];
    if (!s) return;
    out.push({
      id,
      level: s.level,
      kind: s.kind,
      title: s.title_zh,
      url: s.url,
      original: /\/answer\/|\/p\/\d+/.test(s.url || "")
    });
  });
  /* L1 依据：食材白名单 */
  const inList = (p.items || []).map((i) => (prodFoods.filter((f) => f.id === i.food_id)[0] || {})).filter((f) => f.whitelist === "proposed_in").map((f) => f.zh);
  if (inList.length) {
    out.push({ id: "l1-yaoshi", level: "L1", kind: "catalog", title: "药食同源目录 ×" + inList.length + "：" + inList.slice(0, 4).join("、"), url: null, original: false });
  }
  const rank = { L1: 0, L2: 1, L3: 2, L4: 3 };
  return out.sort((a, b) => (rank[a.level] || 9) - (rank[b.level] || 9));
};

/* 别名方案不重复输出（它的内容属于主记录） */
const primaryPlans = prodPlans.filter((p) => !p.alias_of);
const aliasBySymptom = {};
prodPlans.filter((p) => p.alias_of).forEach((p) => {
  (aliasBySymptom[p.symptom_id] = aliasBySymptom[p.symptom_id] || []).push(p);
});

/* ------------------------------------------------------------------ 饮食属性 */
/* 为什么要在编译期算：方案本身只标了 meat/vegan 这类粗标签，52 条里根本没标签。
   前台要靠它决定「勾了素食还剩几条」，所以要一条条从食材推出来，而不是靠人手标。
   判定口径宁可严：拿不准的算「不符合」。 */
const ANIMAL_FOODS = { lamb: 1, chicken: 1, porkrib: 1, porkliver: 1, shrimp: 1 };
const PORK_FOODS = { porkrib: 1, porkliver: 1 };
const EGG_FOODS = { egg: 1 };
const BEEF_FOODS = {};                       /* 库里目前没有牛肉 */
const NUT_FOODS = {};                        /* 芝麻不算坚果；库里暂无可致敏坚果 */
const SHELLFISH_FOODS = { shrimp: 1 };

function dietFlags(p) {
  const ids = (p.items || []).map((i) => i.food_id);
  const has = (map) => ids.some((id) => map[id]);
  const hasMeat = has(ANIMAL_FOODS);
  const hasPork = has(PORK_FOODS);
  const hasEgg = has(EGG_FOODS);
  return {
    vegan: !hasMeat && !hasEgg,              /* 无肉无蛋（库内没有奶制品） */
    vegetarian: !hasMeat && !hasPork,        /* 素食：不吃肉（含蛋可以） */
    halal: !hasPork,                          /* 清真：不含猪，且方子里无酒 */
    beef: !has(BEEF_FOODS),                   /* 不吃牛肉 */
    nut: !has(NUT_FOODS),                     /* 坚果过敏 */
    shellfish: !has(SHELLFISH_FOODS),
    has_meat: hasMeat, has_pork: hasPork, has_egg: hasEgg
  };
}

const directionsOf = (symId) => {
  const all = primaryPlans.filter((p) => p.symptom_id === symId)
    .concat(aliasBySymptom[symId] || []);
  return all.map((p) => ({
    id: p.id,
    title_zh: p.title_zh,
    title_en: p.title_en,
    mood_zh: p.mood_zh,
    mood_en: p.mood_en,
    diet: p.diet || [],
    diet_flags: dietFlags(p),
    why_zh: p.why_zh,
    why_en: (EN_PLAIN.plans[p.id] && EN_PLAIN.plans[p.id].why_en) || p.why_en,
    items: (p.items || []).map((i) => ({ id: i.food_id, q: i.cook_qty_en || i.cook_qty, q_zh: i.cook_qty })),
    steps_zh: p.steps_zh || [],
    steps_en: p.steps_en || [],
    freq_zh: p.freq_zh,
    freq_en: p.freq_en,
    cautions_zh: p.cautions_zh || [],
    cautions_en: p.cautions_en || [],
    sources: (p.source_ids || []).concat(p.zhihu_source_ids || []).filter((id) => sources[id]),
    /* 以下三项是本轮新增，app.js 用来渲染依据与徽标 */
    evidence: eviFor(p),
    promoted_by: p.promoted_by || null,
    audited: true,
    alias_of: p.alias_of || null,
    /* 特殊人群与慎用食材提示 */
    population_flags: p.population_flags || [],
    care_foods: p.care_foods || []
  }));
};

/* ------------------------------------------------------------------ conditions */
/* 注意：**不能过滤掉「零方案」的证型**。
   例如「易怒、火气大」那类的两个方都按合规下架了，如果把它的关键词一起删掉，
   用户说「易怒火气大」会被误匹配到别的证型，而且我们没法解释「这一类已下架」。
   所以保留词表，方向临时用兜底方案顶上，并标记 degraded。 */
const fallbackDirs = directionsOf("general");
const conditions = prodSyms.map((s) => {
  let dirs = directionsOf(s.id);
  let degraded = null;
  if (!dirs.length) {
    dirs = fallbackDirs.map((d) => Object.assign({}, d));
    degraded = "「" + s.zh + "」的方案已按合规全部下架，先给最温和的日常方案。";
  }
  return {
    id: s.id,
    zh: s.zh,
    en: (EN_PLAIN[s.id] && EN_PLAIN[s.id].en) || s.en,
    pattern_zh: s.pattern_zh,
    pattern_en: (EN_PLAIN[s.id] && EN_PLAIN[s.id].pattern_en) || s.pattern_en,
    read_zh: s.read_zh,
    read_en: (EN_PLAIN.reads && EN_PLAIN.reads[s.id]) || s.read_en,
    keywords: (s.keywords_zh || []).concat(s.keywords_en || []),
    degraded: degraded,
    directions: dirs
  };
});

/* 兜底：用 general */
const general = conditions.filter((c) => c.id === "general")[0];
const fallback = general || {
  id: "general", zh: "日常温和调理", en: "Gentle everyday eating",
  pattern_zh: "暂未识别到明确证型", pattern_en: "No clear pattern recognised yet",
  read_zh: "没能锁定明确方向，先给最温和的日常方案。",
  read_en: "No clear direction; here are the gentlest everyday options.",
  keywords: [], directions: []
};

const out = {
  _schema: "prod-v1",
  _built_at: new Date().toISOString(),
  _source: manifest ? { promoted_at: manifest.promoted_at, promoted_by: manifest.promoted_by, counts: manifest.counts } : null,
  meta: OLD_ZW ? OLD_ZW.meta : { name_zh: "知味 ZhiWei", name_en: "ZhiWei" },
  countries: OLD_ZW ? OLD_ZW.countries : [],
  /* 输入侧特殊人群识别：命中就在结果页顶部强警示，并标出涉及慎用食材的方案 */
  populations: [
    { tag: "pregnant", zh: "怀孕 / 备孕", en: "pregnant or trying", re: "怀孕|孕妇|备孕|孕期|有喜" },
    { tag: "postpartum", zh: "产后 / 哺乳", en: "postpartum or breastfeeding", re: "产后|月子|刚生完|哺乳|母乳|喂奶" },
    { tag: "surgery", zh: "术后 / 恢复期", en: "post-surgery", re: "术后|手术|开刀|住院" },
    { tag: "child", zh: "儿童", en: "child", re: "小孩|儿童|宝宝|孩子|幼儿|婴儿" },
    { tag: "elderly", zh: "高龄", en: "elderly", re: "老人|老年|上了年纪" },
    { tag: "chronic", zh: "慢性病 / 正在服药", en: "chronic condition or on medication", re: "糖尿病|血糖|高血压|血压高|痛风|尿酸|肾功能|肝病|抗凝|华法林|心脏病|甲亢|甲减" }
  ],
  ingredients,
  sources,
  conditions,
  fallback
};

/* ------------------------------------------------------------------ 写文件 */
const js = "/* 由 tools/build-web-data.js 自动生成，请勿手改。\n" +
  "   数据来源：dict/production（生产库，只含人工签字通过的条目）\n" +
  "   生成时间：" + out._built_at + " */\n" +
  "window.ZW = " + JSON.stringify(out, null, 1) + ";\n";

store.writeText(P.out, js);
store.writeJson(P.outMini, out);

/* ------------------------------------------------------------------ 汇总 */
const nDir = conditions.reduce((n, c) => n + c.directions.length, 0);
const nEvi = conditions.reduce((n, c) => n + c.directions.reduce((m, d) => m + d.evidence.length, 0), 0);
const nOrig = conditions.reduce((n, c) => n + c.directions.reduce((m, d) => m + d.evidence.filter((e) => e.original).length, 0), 0);

console.log("");
console.log("  知味 · 编译前台数据");
console.log("");
console.log("  证型 " + conditions.length + " / 方案 " + nDir + " / 食材 " + Object.keys(ingredients).length + " / 来源 " + Object.keys(sources).length);
console.log("  依据条目 " + nEvi + " 条，其中知乎原帖 " + nOrig + " 条");
console.log("");
console.log("  输出：zhiwei-demo/assets/data-prod.js（" + Math.round(js.length / 1024) + " KB）");
console.log("");
console.log("  下一步：在 zhiwei-demo/index.html 里把 data-prod.js 加在 data.js 之后，前台就读生产库了。");
console.log("");
