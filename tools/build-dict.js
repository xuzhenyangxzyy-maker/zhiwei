/* =========================================================================
   知味 ZhiWei · 把现有语料编译成「规整数据字典」
   输入：assets/data.js（现有 22 类 / 40+ 方 / 12 来源）
   输出：dict/symptoms.json、dict/foods.json、dict/plans.json、dict/sources.json
         docs/素材核对报告.md（缺口清单，给中医顾问填）

   跑法： node tools/build-dict.js
        node tools/build-dict.js --data <路径>
   ========================================================================= */
"use strict";

const fs = require("fs");
const vm = require("vm");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const OUT_DICT = path.join(ROOT, "dict");
const OUT_DOCS = path.join(ROOT, "docs");

const argv = process.argv;
const dataArg = argv.indexOf("--data");
const DATA_FILE = dataArg > -1
  ? path.resolve(argv[dataArg + 1])
  : path.join(ROOT, "_extract", "desktop", "zhiwei-desktop-web", "assets", "data.js");

/* ------------------------------------------------------------------ 载入 */
function loadZW(file) {
  const ctx = vm.createContext({ window: {}, console });
  vm.runInContext(fs.readFileSync(file, "utf8"), ctx);
  if (!ctx.window.ZW) throw new Error("没拿到 window.ZW，检查 " + file);
  return ctx.window.ZW;
}

/* ------------------------------------------------------------------ 药食同源初判 */
/* 说明：以下只是「按公开目录的初判」，必须由中医顾问对照《既是食品又是中药材的物质目录》
   官方原文确认。确认前，方案里出现的未确认项一律按「仅药用」处理（合规优先）。 */
/* 三桶：疑似在目录 / 疑似仅药用 / 不确定。匹配按时长优先，避免「莲子心」被「莲子」吃掉。 */
const WHITELIST_PROPOSAL = {
  in: ["生姜", "红枣", "大枣", "桂圆", "龙眼肉", "枸杞子", "百合", "陈皮", "橘皮", "酸枣仁", "莲子",
    "茯苓", "桑椹", "栀子", "党参", "黄芪", "当归", "玉竹", "铁皮石斛", "石斛", "马齿苋",
    "桃仁", "芡实", "鲜白茅根", "白茅根", "葛根", "黑芝麻", "山楂", "佛手", "麦芽", "枸杞",
    /* 常见食材（本就在目录内，补进来避免被判「L1 无依据」） */
    "山药", "银耳", "冬瓜", "赤小豆", "薏米", "薏苡仁", "白萝卜", "粳米", "小米", "菠菜", "猪肝",
    "鸡蛋", "鸡肉", "羊肉", "韭菜", "虾仁", "香菇", "豆腐", "茼蒿", "金橘", "紫菜", "木耳", "雪梨", "燕麦"],
  out: ["丹参", "麦冬", "淡竹茹", "合欢花", "莲子心", "川芎", "熟地", "白芍", "川贝", "麻黄"],
  uncertain: ["核桃仁", "桃仁霜", "阿胶"]
};
const WL_INDEX = [];
Object.keys(WHITELIST_PROPOSAL).forEach((status) => {
  WHITELIST_PROPOSAL[status].forEach((k) => WL_INDEX.push({ key: k, status }));
});
WL_INDEX.sort((a, b) => b.key.length - a.key.length);   // 长词优先

function whitelistOf(zh) {
  const s = String(zh || "");
  for (const w of WL_INDEX) if (s.indexOf(w.key) !== -1) return { status: "proposed_" + w.status, hit: w.key };
  return null;
}

/* ------------------------------------------------------------------ 分类 */
const CONSTITUTION = ["balanced", "qi_deficiency", "yang_deficiency", "yin_deficiency", "phlegm_damp",
  "damp_heat", "blood_stasis", "qi_stagnation", "special_constitution"];
const LIVER = ["liver_qi", "liver_stomach", "liver_blood", "liver_fire_mind", "liver_fire_heart"];
function kindOf(id) {
  if (id === "general") return "fallback";
  if (CONSTITUTION.indexOf(id) !== -1) return "constitution";
  if (LIVER.indexOf(id) !== -1) return "liver";
  return "symptom";
}

/* 中文关键词 vs 英文关键词：靠是否含 ASCII 字母判断 */
const hasLatin = (s) => /[A-Za-z]/.test(String(s));
const splitKw = (arr) => ({
  zh: (arr || []).filter((k) => !hasLatin(k)),
  en: (arr || []).filter((k) => hasLatin(k))
});

/* ------------------------------------------------------------------ 禁忌标签 */
/* 把自由文本的 cautions 抽成「人群 / 条件」标签，供前台自动过滤 */
const TABOO_RULES = [
  { tag: "pregnancy", re: /孕|哺乳|备孕/ },
  { tag: "anticoagulant", re: /抗凝|华法林|阿司匹林|抗血小板/ },
  { tag: "allergy", re: /过敏/ },
  { tag: "fever", re: /发热|发烧|感冒|喉咙痛/ },
  { tag: "menstruation", re: /经期|经量|月经/ },
  { tag: "diabetes", re: /血糖|糖尿病/ },
  { tag: "hypertension", re: /高血压|血压/ },
  { tag: "insomnia", re: /失眠|睡眠/ },
  { tag: "child", re: /儿童|小孩|幼儿/ },
  { tag: "elderly", re: /老人|老年/ },
  { tag: "diarrhea", re: /腹泻|拉肚子|便溏/ },
  { tag: "gout", re: /痛风|尿酸/ },
  { tag: "liver_kidney", re: /肝肾|肾功能|肝功能/ },
  { tag: "surgery", re: /手术|术后/ }
];

function tabooTags(cautionsZh) {
  const text = (cautionsZh || []).join(" ");
  return TABOO_RULES.filter((r) => r.re.test(text)).map((r) => r.tag);
}

/* ------------------------------------------------------------------ 用量体检 */
/* 只允许「烹饪用量」；出现药用剂量表述要报警 */
const DOSAGE_BAD = /(\d+\s*(g|克|mg)\s*[，,、]?\s*(每日|每天)?\s*(一剂|一服|分服))|(日一剂)|(一剂)|(疗程)|(水煎服)|(冲服)|(每次服)/;

function lintQty(q, note) {
  const s = [q, note].filter(Boolean).join(" ");
  if (!s) return { ok: false, reason: "用量为空" };
  if (DOSAGE_BAD.test(s)) return { ok: false, reason: "疑似药用剂量表述：" + s, danger: true };
  if (!/\d/.test(s) && !/少许|适量|a pinch|pinch/i.test(s)) {
    return { ok: false, reason: "没有数量：" + s };
  }
  return { ok: true };
}

/* ------------------------------------------------------------------ docx 核对表 */
/* 来源：体质食疗方汇编(1).docx —— 用于确认现有语料是否完整覆盖 */
const DOCX = {
  constitution: {
    "平和质": ["五谷山药粥", "枸杞雪梨汤", "香菇鸡片汤"],
    "气虚质": ["黄芪党参红枣粥", "山药莲子鸡汤", "参芪茶"],
    "阳虚质": ["生姜陈皮羊肉汤", "桂圆核桃小米粥", "韭菜炒虾仁"],
    "阴虚质": ["百合玉竹银耳羹", "麦冬石斛茶", "黑芝麻桑椹粥"],
    "痰湿质": ["炒薏米茯苓陈皮粥", "冬瓜赤小豆汤", "白萝卜水"],
    "湿热质": ["赤小豆马齿苋瘦肉汤", "丝瓜绿豆汤", "芹菜茅根水"],
    "血瘀质": ["丹参山楂红枣茶", "木耳紫菜汤", "玫瑰桃仁粥"],
    "气郁质": ["玫瑰佛手茶", "金橘陈皮水", "茼蒿豆腐汤"]
  },
  /* 表一「体质食疗速查表」里点到、但正文没展开的两类 */
  tableOnly: {
    "特禀质": ["山药红枣粥", "灵芝百合茶"]
  },
  symptom: {
    "手脚冰凉·偏阳虚": ["当归生姜羊肉汤", "姜枣桂圆茶"],
    "胃怕凉·脾胃虚寒": ["小米山药姜粥", "山药红枣鸡汤"],
    "熬夜上火·阴虚内热": ["银耳雪梨百合羹", "绿豆百合汤"],
    "湿气重·湿困脾": ["赤小豆薏米水", "冬瓜薏米排骨汤"],
    "失眠·心神不宁": ["酸枣仁百合莲子粥", "桂圆红枣莲子甜汤"],
    "乏力·气虚": ["黄芪红枣鸡汤", "山药莲子小米粥"],
    "经期不适·寒凝": ["红糖姜茶", "当归红枣煮鸡蛋"],
    "肝郁气滞": ["玫瑰陈皮茶", "佛手麦芽汤"],
    "肝犯脾胃·肝脾不和": ["梅花山药饮", "陈皮茯苓粥"],
    "肝血亏虚": ["桑葚枸杞桂圆茶", "猪肝菠菜汤"],
    "肝郁化火扰神": ["百合玫瑰莲子茶", "淡竹茹合欢汤"],
    "肝郁火旺扰心": ["合欢栀子百合饮", "莲心麦冬粥"]
  }
};

/* ------------------------------------------------------------------ 编译 */
const ZW = loadZW(DATA_FILE);

/* ------------------------------------------------------------------ 候选草稿 */
/* admin 后台「导入候选」存到 dict/imports/ 的文件，在这里并进来。
   它们和主库走同一条抽检 + 签字流程，不存在「后台存了就直接上线」。 */
const IMPORTS_DIR = path.join(ROOT, "dict", "imports");
let importedConditions = [];
let importedIngredients = {};
let importedSources = {};
let importedFiles = 0;
/* 抽取阶段已经算过「库里有同类」的，直接用它，比在编译期猜更准 */
const importedOverlap = {};
try {
  const all = fs.readdirSync(IMPORTS_DIR).filter((f) => f.endsWith(".json") && !f.endsWith(".tmp"));
  const fixedNames = new Set(all.filter((f) => f.endsWith(".fixed.json")));
  const rawsToRead = all.filter((f) => {
    if (f.endsWith(".fixed.json")) return true;
    return !fixedNames.has(f.replace(/\.json$/, "") + ".fixed.json");
  });
  rawsToRead.forEach((f) => {
    const doc = JSON.parse(fs.readFileSync(path.join(IMPORTS_DIR, f), "utf8"));
    const p = doc.payload || {};
    (p.conditions || []).forEach((c) => {
      importedConditions.push(c);
      /* overlap 只在该 import 顶层有；把它挂到对应证型上 */
      if (doc.overlap && doc.overlap.id && c.zh && doc.overlap.zh &&
          (doc.overlap.sameName || String(c.zh).indexOf(doc.overlap.zh) !== -1 || String(doc.overlap.zh).indexOf(c.zh) !== -1)) {
        importedOverlap[c.id || c.zh] = doc.overlap.id;
      }
    });
    Object.assign(importedIngredients, p.ingredients || {});
    Object.assign(importedSources, p.sources || {});
    importedFiles += 1;
  });
} catch (e) { /* 没有 imports 目录就是没有候选 */ }

if (importedFiles) {
  ZW.ingredients = Object.assign({}, ZW.ingredients || {}, importedIngredients);
  ZW.sources = Object.assign({}, ZW.sources || {}, importedSources);
}

const symptoms = [];
const plans = [];
const foods = [];
const foodById = {};
const keywordFixLog = [];

/* 食材 */
Object.keys(ZW.ingredients || {}).forEach((id) => {
  const g = ZW.ingredients[id];
  const wl = whitelistOf(g.zh || "");
  const row = {
    id,
    zh: g.zh,
    en: g.en,
    universal: !!g.universal,
    /* 该食材在各地区的替代/购买点；无 loc 的用顶层 alt/store 兜底 */
    local: g.loc ? Object.keys(g.loc).reduce((acc, region) => {
      const x = g.loc[region];
      acc[region] = { alt_zh: x.alt_zh, alt_en: x.alt_en, store_zh: x.store_zh, store_en: x.store_en };
      return acc;
    }, {}) : (g.alt_zh ? { generic: { alt_zh: g.alt_zh, alt_en: g.alt_en, store_zh: g.store_zh, store_en: g.store_en } } : {}),
    note_zh: g.note_zh,
    note_en: g.note_en,
    /* 待补：是否在《药食同源目录》内（L1 白名单）。proposed_* 是初判，未经官方原文核对 */
    whitelist: wl ? wl.status : null,
    whitelist_hit: wl ? wl.hit : null,
    /* 药食同源类别：食 / 药食同源 / 仅药用（仅药用不得出现在方案里） */
    category: null,
    /* 从方案禁忌里汇总出来的该食材相关的约束标签 */
    taboo_tags: []
  };
  foods.push(row);
  foodById[id] = row;
});

/* 知乎真检索拿到的来源（tools/zhihu-sources.js 产出），并进 legacy 参与巡检 */
const LIVE_DOC = (() => {
  try { return JSON.parse(fs.readFileSync(path.join(ROOT, "dict", "sources.live.json"), "utf8")); }
  catch (e) { return null; }
})();
const liveLegacy = ((LIVE_DOC && LIVE_DOC.items) || []).map((x) => ({
  id: x.id,
  kind: "zhihu_live",
  level: "L4",
  title_zh: x.title,
  author: x.author,
  url: x.url
}));
/* 证型 → 真检索来源，用来给方案挂「真实原帖」 */
const liveBySymptom = {};
((LIVE_DOC && LIVE_DOC.items) || []).forEach((x) => {
  (x.symptom_ids || []).forEach((sid) => {
    (liveBySymptom[sid] = liveBySymptom[sid] || []).push(x.id);
  });
});

/* 来源级审计已确认：s1–s10 是 zhihu.com/search 搜索页占位，不是原帖。
   这类来源不能留在方案的引用关系里，否则方案会「引用无效溯源」。
   剥掉它们，并记录到 legacy_source_ids 以便追溯；若剥完没有来源，退回团队资料 t1。
   注意：只认 /search? 才算占位。**没有 URL 的来源不是占位**（团队资料、AI 汇总来源都没链接）。 */
const PLACEHOLDER = /\/search\?/;
function isPlaceholderSource(id) {
  const s = (ZW.sources || {})[id];
  if (!s) return false;
  if (s.kind === "team") return false;
  return PLACEHOLDER.test(s.url || "");
}

/* ------------------------------------------------------------------ 关键词修正 */
/* 歧义词：某个证型的关键词里有，但这个词本身不指向该证型，误判会造成不安全建议。
   处理：从该证型里摘掉，让用户走兜底（宁可说没听懂，也不给可能错的方向）。
   记录到 docs/关键词修正.md，供中医顾问复核后决定是否新建证型。 */
const AMBIGUOUS = [
  { word: "便秘", from: ["heat"], why: "便秘分虚/实/寒/热，虚寒型吃寒凉（银耳、绿豆）会更糟；不能直接归「熬夜上火」" }
];

/* 补充常见说法（这些说法在真实输入里很常见，但词表没覆盖，白白走兜底）
   原则：只补「同一个意思的不同说法」，不做新的医学判断。
   有争议的映射（如 嗓子疼→上火、经量少→肝血）故意不加，让它走兜底。 */
const EXTRA_KEYWORDS = {
  fatigue: ["下午犯困", "犯困", "一到下午就没劲", "提不起劲", "打不起精神"],
  liver_blood: ["掉头发", "脱发", "头发掉", "发质干枯", "掉发", "一把一把掉", "面色发黄", "脸色发黄", "没血色"],
  yang_deficiency: ["腰膝酸软", "腰酸", "怕风", "手脚不温"],
  damp: ["身体重", "头身困重", "晨起头昏沉"],
  /* 下面这批来自「真实说法覆盖率」实测：同一症状的另一种讲法 */
  cold: ["觉得冷", "手脚不热", "比别人怕冷", "总比别人穿得多"],
  yin_deficiency: ["手心脚心发热", "手脚心热", "五心烦热"],
  sleep: ["夜里醒", "老醒", "老是醒", "睡不实", "一夜醒好几次", "半夜醒"],
  phlegm_damp: ["喝水都胖", "减不下来", "容易胖", "怎么减都不瘦"],
  stomach: ["胀气", "放屁", "肚子胀", "腹胀", "没胃口", "胃口差", "吃不下"],
  heat: ["嘴里发苦", "粉刺", "闭口", "闭口粉刺", "冒油"],
  qi_stagnation: ["胸口堵", "闷得慌", "心里堵"],
  special_constitution: ["荨麻疹", "起疹子", "风团", "皮肤痒", "湿疹"]
};

function applyKeywordFix(c) {
  let kws = (c.keywords || []).slice();
  const removed = [];
  AMBIGUOUS.forEach((a) => {
    if (a.from.indexOf(c.id) === -1) return;
    if (kws.indexOf(a.word) !== -1) {
      kws = kws.filter((k) => k !== a.word);
      removed.push({ word: a.word, why: a.why });
    }
  });
  const extra = EXTRA_KEYWORDS[c.id] || [];
  extra.forEach((k) => { if (kws.indexOf(k) === -1) kws.push(k); });
  return { keywords: kws, removed, added: extra.filter((k) => (c.keywords || []).indexOf(k) === -1) };
}

/* ------------------------------------------------------------------ 人群标签 */
/* 输入侧识别「特殊人群」，用于前台强警示。这些词命中时不是禁食，而是必须提醒先问医生。 */
const POPULATION = [
  { tag: "pregnant", re: /怀孕|孕妇|备孕|孕期|有喜/ },
  { tag: "postpartum", re: /产后|月子|刚生完|哺乳|母乳|喂奶/ },
  { tag: "surgery", re: /术后|手术|开刀|住院/ },
  { tag: "child", re: /小孩|儿童|宝宝|孩子|幼儿|婴儿/ },
  { tag: "elderly", re: /老人|老年|父母年纪|上了年纪/ },
  { tag: "chronic", re: /糖尿病|血糖|高血压|血压高|痛风|尿酸|肾功能|肝病|抗凝|华法林|心脏病|甲亢|甲减/ }
];

/* 这些食材在特殊人群里需要额外提醒（不是禁止，是「先问医生」）。
   注意：生姜没放进来 —— 它几乎是每个方的调味基础，放进去会让每张卡片都挂警示，提示就失效了。 */
const CARE_FOODS = {
  dongquai: "当归（活血）",
  salvia: "丹参（活血）",
  peachkernel: "桃仁（活血）",
  hawthorn: "山楂（活血/促宫缩）",
  albizia: "合欢花",
  ophiopogon: "麦冬",
  bamboo: "淡竹茹",
  lotusplumule: "莲子心",
  astragalus: "黄芪",
  codonopsis: "党参",
  longan: "桂圆（偏温）",
  lamb: "羊肉（偏温）",
  chive: "韭菜（偏温）"
};

/* 应用 AI 返修补丁：data/repairs/<planId>.json 覆盖文本字段
   只允许改「为什么 / 注意 / 做法」，且不碰食材与用量（返修阶段已校验过） */
const REPAIRS_DIR = path.join(ROOT, "data", "repairs");
const repairs = {};
try {
  fs.readdirSync(REPAIRS_DIR).filter((f) => f.endsWith(".json")).forEach((f) => {
    const d = JSON.parse(fs.readFileSync(path.join(REPAIRS_DIR, f), "utf8"));
    if (d && d.plan_id && d.patch) repairs[d.plan_id] = d;
  });
} catch (e) { /* 没有返修记录 */ }
let repairedCount = 0;

function applyRepair(p) {
  const r = repairs[p.id];
  if (!r || !r.patch) return p;
  const q = r.patch;
  if (q.why_zh) p.why_zh = q.why_zh;
  if (q.why_en) p.why_en = q.why_en;
  if (Array.isArray(q.cautions_zh) && q.cautions_zh.length) p.cautions_zh = q.cautions_zh;
  if (Array.isArray(q.cautions_en) && q.cautions_en.length) p.cautions_en = q.cautions_en;
  if (Array.isArray(q.steps_zh) && q.steps_zh.length) p.steps_zh = q.steps_zh;
  if (Array.isArray(q.steps_en) && q.steps_en.length) p.steps_en = q.steps_en;
  p.ai_repaired_at = r.patched_at;
  p.ai_repaired_by = r.model || "AI";
  p.ai_repair_note = q.note || "";
  repairedCount++;
  return p;
}

/* 方案 + 症状 */
/* 兜底方案（ZW.fallback）也是内容，只是没有关键词；并进 symptoms 才能保证 id 不悬空 */
const ALL_CONDITIONS = (ZW.conditions || []).slice();
if (ZW.fallback) ALL_CONDITIONS.push(ZW.fallback);

/* 候选草稿并进来（来自 admin 的「AI 抽取」或手动录入），同样要过六项抽检和人签字。
   关键：**先跟现有知识库比对**。
     · 已有同名/同义的证型 → 不是新建一类，而是把新方向**追加到已有证型**上
     · 全新主题 → 才新建证型
   这样「在现有知识库基础上抽取」才是真的，而不是每次抽出一个平行类。 */
const appendedTo = [];
importedConditions.forEach((c) => {
  if (!c || !c.id) return;

  /* 找重叠：同名（去标点）或关键词有明显交集 */
  const normName = (s) => String(s || "").replace(/[\s、，,·：:（）()]/g, "");
  const cName = normName(c.zh);
  const cKeys = (c.keywords || []).filter((k) => k && k.length >= 2);

  let target = null;
  let matchedBy = "";

  /* ① 抽取阶段已经判定「库里有同类」→ 直接用它 */
  const preId = importedOverlap[c.id] || importedOverlap[c.zh];
  if (preId) {
    target = ALL_CONDITIONS.filter((x) => x.id === preId)[0] || null;
    if (target) matchedBy = "抽取阶段已判定同类";
  }

  /* ② 同名（去标点） */
  if (!target) {
    target = ALL_CONDITIONS.filter((x) => normName(x.zh) === cName)[0] || null;
    if (target) matchedBy = "同名";
  }

  /* ③ 关键词明显交集 */
  let overlapScore = 0;
  if (!target) {
    ALL_CONDITIONS.forEach((x) => {
      const xKeys = (x.keywords || []).filter((k) => k && k.length >= 2);
      const hit = cKeys.filter((k) => xKeys.indexOf(k) !== -1).length;
      if (hit >= 2 && cKeys.length && hit / cKeys.length >= 0.5 && hit > overlapScore) {
        overlapScore = hit;
        target = x;
        matchedBy = "关键词重合 " + hit + " 个";
      }
    });
  }

  /* 命中已有证型 → 追加方向后 **直接返回**，绝不新建平行类 */
  if (target) {
    target.directions = target.directions || [];
    const existTitles = new Set(target.directions.map((d) => normName(d.title_zh)));
    const added = [];
    (c.directions || []).forEach((d) => {
      if (existTitles.has(normName(d.title_zh))) return;
      target.directions.push(d);
      existTitles.add(normName(d.title_zh));
      added.push(d.title_zh);
    });
    target.keywords = target.keywords || [];
    cKeys.forEach((k) => { if (target.keywords.indexOf(k) === -1) target.keywords.push(k); });
    appendedTo.push({ from: c.zh, to: target.zh, matchedBy: matchedBy, addedDirs: added });
    return;   /* ← 关键：不再 push 新证型 */
  }

  /* 全新主题：保证病症名本身是关键词，否则用户说「便秘」反而匹配不到 */
  const kws = (c.keywords || []).slice();
  const nameTokens = String(c.zh || "").split(/[、,，/·]/).map((x) => x.trim()).filter((x) => x.length >= 2);
  nameTokens.forEach((t) => { if (kws.indexOf(t) === -1) kws.unshift(t); });
  if (c.zh && kws.indexOf(c.zh) === -1) kws.unshift(c.zh);
  c.keywords = kws;

  /* 同 id 已被占用 → 换个 id，避免覆盖 */
  if (ALL_CONDITIONS.some((x) => x.id === c.id)) c.id = c.id + "_" + (importedConditions.indexOf(c) + 2);
  ALL_CONDITIONS.push(c);
});
if (importedConditions.length) {
  console.log("  候选草稿：" + importedFiles + " 批 / " + importedConditions.length + " 个病症（来自 admin 导入）");
  if (appendedTo.length) {
    appendedTo.forEach((a) => {
      console.log("    → 「" + a.from + "」并入已有「" + a.to + "」（" + a.matchedBy + "），新增方向 " +
        (a.addedDirs.length ? a.addedDirs.join("、") : "0 个（内容已存在）"));
    });
  }
}

ALL_CONDITIONS.forEach((c) => {
  /* 关键词修正：摘掉歧义词 + 补常见说法 */
  const fixed = applyKeywordFix({ id: c.id, keywords: c.keywords });
  const kw = splitKw(fixed.keywords);
  if (fixed.removed.length || fixed.added.length) {
    keywordFixLog.push({
      symptom: c.id, symptom_zh: c.zh,
      removed: fixed.removed,
      added: fixed.added
    });
  }

  /* 过敏原 / 宗教 敏感标记，从食材推断 */
  const dietTags = new Set();
  (c.directions || []).forEach((d) => (d.diet || []).forEach((x) => dietTags.add(x)));

  /* 没有方向的空壳证型不要（合并后残留的孤儿会把词表搞乱） */
  if (!(c.directions || []).length && c.id !== "general") return;

  symptoms.push({
    id: c.id,
    kind: kindOf(c.id),
    zh: c.zh,
    en: c.en,
    pattern_zh: c.pattern_zh,
    pattern_en: c.pattern_en,
    read_zh: c.read_zh,
    read_en: c.read_en,
    keywords_zh: kw.zh,
    keywords_en: kw.en,
    direction_ids: (c.directions || []).map((d) => d.id),
    /* 待补：对应到官方术语/标准条目 */
    standard: null          // 例：{ std: "ZYYXH/T157-2009", item: "阳虚质" }
  });

  (c.directions || []).forEach((d) => {
    const items = (d.items || []).map((it) => {
      const lint = lintQty(it.q, it.q_zh);
      const food = foodById[it.id];
      if (food) {
        food.taboo_tags = Array.from(new Set(food.taboo_tags.concat(tabooTags(d.cautions_zh))));
      }
      return {
        food_id: it.id,
        food_known: !!food,
        cook_qty: it.q_zh || it.q,
        cook_qty_en: it.q,
        qty_lint: lint.ok ? "ok" : (lint.danger ? "DANGER" : "warn"),
        qty_note: lint.ok ? null : lint.reason
      };
    });

    const rawSources = d.sources || [];
    const keptSources = rawSources.filter((id) => !isPlaceholderSource(id));
    const droppedSources = rawSources.filter((id) => isPlaceholderSource(id));
    /* 剥完为空 → 挂团队资料（汇编本身就是团队整理的，这是真实的 L3 依据） */
    const finalSources = keptSources.length ? keptSources : ["t1"];

    plans.push({
      id: d.id,
      symptom_id: c.id,
      title_zh: d.title_zh,
      title_en: d.title_en,
      mood_zh: d.mood_zh,
      mood_en: d.mood_en,
      diet: d.diet || [],
      why_zh: d.why_zh,
      why_en: d.why_en,
      items,
      steps_zh: d.steps_zh || [],
      steps_en: d.steps_en || [],
      freq_zh: d.freq_zh,
      freq_en: d.freq_en,
      cautions_zh: d.cautions_zh || [],
      cautions_en: d.cautions_en || [],
      taboo_tags: tabooTags(d.cautions_zh),
      /* 特殊人群提示：这个方涉及的慎用人群 + 需要额外提醒的食材 */
      population_flags: Array.from(new Set(
        (d.cautions_zh || []).join(" ").length
          ? POPULATION.filter((p) => p.re.test((d.cautions_zh || []).join(" "))).map((p) => p.tag)
          : []
      )),
      care_foods: Array.from(new Set((d.items || [])
        .map((it) => CARE_FOODS[it.id])
        .filter(Boolean))),
      source_ids: finalSources,
      /* 被剥掉的占位来源（搜索页），留档但不参与引用与展示 */
      legacy_source_ids: droppedSources,
      /* 真检索到的知乎原帖（每类最多 2 条）；为空说明这一类还没拿到可用来源 */
      zhihu_source_ids: liveBySymptom[c.id] || [],
      /* 以下是本次新增、需要人工补的字段 */
      evidence: {
        level: null,          // L1 / L2 / L3 / L4
        citations: [],        // [{ source_id, locator }]
        reviewer: null,       // 审核人
        reviewed_at: null
      }
    });
  });
});

/* 把 AI 返修补丁应用到方案上（必须在所有方案建完之后统一做） */
plans.forEach((p) => applyRepair(p));
if (repairedCount) console.log("  AI 返修：" + repairedCount + " 个方案应用了返修稿（文本字段）");

/* 知乎真检索拿到的来源（tools/zhihu-sources.js 产出），并进 legacy 参与巡检 */
/* ------------------------------------------------------------------ 来源登记表（多数据源插槽） */
const sources = {
  _note: "统一信源登记表。任何新数据源只需在这里加一条 + 写一个 adapter，主数据不动。",
  levels: {
    L1: "官方标准 / 目录 / 指南（最高，定能不能吃、属于什么证型）",
    L2: "循证文献（PubMed / Cochrane 摘要、政府科普）",
    L3: "医案与团队临床经验（历史印证，不作处方）",
    L4: "社区经验（知乎等，只作生活场景与语感参考）"
  },
  items: [
    { id: "l1-yaoshi", level: "L1", type: "目录", title: "既是食品又是中药材的物质目录（2002 / 2019 / 2023 三批）", issuer: "国家卫生健康委员会", url: "http://www.nhc.gov.cn/", license: "官方公开，可引用条目", usage: "食材白名单（R2 规则）", status: "todo" },
    { id: "l1-tizhi", level: "L1", type: "标准", title: "中医体质分类与判定 ZYYXH/T157-2009", issuer: "中华中医药学会", url: "", license: "行业标准，可引用条目", usage: "九种体质判定与命名", status: "todo" },
    { id: "l1-shanshi", level: "L1", type: "指南", title: "中国居民膳食指南（2022）", issuer: "中国营养学会", url: "", license: "可 paraphrse 引用，不整本搬运", usage: "膳食结构与份量原则", status: "todo" },
    { id: "l2-pubmed", level: "L2", type: "数据库", title: "PubMed E-utilities（esearch / efetch）", issuer: "NCBI / NIH", url: "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/", license: "免费，无需 Key；摘要可引用", usage: "英文循证补强，异步调用", status: "todo" },
    { id: "l2-nccih", level: "L2", type: "科普", title: "NCCIH（美国国家补充与整合健康中心）草本科普", issuer: "NIH", url: "https://www.nccih.nih.gov/", license: "美国政府作品，可引用", usage: "面向海外用户的英文风险表述", status: "todo" },
    { id: "l3-zenodo", level: "L3", type: "数据集", title: "12,366 条人工校验中医医案", issuer: "湖南中医药大学 / Zenodo", url: "https://zenodo.org/records/17097284", license: "CDLA-Sharing-1.0", usage: "证型印证 + 评测集（不输出处方）", status: "todo" },
    { id: "l3-book", level: "L3", type: "团队素材", title: "体质食疗方汇编（素材整理稿）", issuer: "团队中医顾问", url: "", license: "团队内部", usage: "证型—关键词—方名 骨架（已 100% 落入 data.js）", status: "ok" },
    { id: "l4-zhihu", level: "L4", type: "社区", title: "知乎站内检索（zhihu_search）", issuer: "知乎数据开放平台", url: "https://developer.zhihu.com/", license: "官方 API，摘要 + 原帖链接", usage: "生活场景侧栏 + 语感校准 + 传播出口", status: "todo" }
  ],
  /* 现有 data.js 里的 12 条来源（s1–s10 知乎示例 / t1–t2 团队资料） */
  legacy: Object.keys(ZW.sources || {}).map((id) => {
    const s = ZW.sources[id];
    return {
      id,
      kind: s.kind || "zhihu",
      level: s.kind === "team" ? "L3" : "L4",
      title_zh: s.title_zh,
      author: s.author,
      url: s.url || null
    };
  }).concat(liveLegacy),
};

/* ------------------------------------------------------------------ docx 核对 */
const planTitles = plans.map((p) => p.title_zh);
const check = [];
Object.keys(DOCX.constitution).forEach((g) => {
  DOCX.constitution[g].forEach((name) => {
    check.push({ group: g, name, found: planTitles.indexOf(name) !== -1, section: "体质方" });
  });
});
Object.keys(DOCX.tableOnly).forEach((g) => {
  DOCX.tableOnly[g].forEach((name) => {
    check.push({ group: g, name, found: planTitles.indexOf(name) !== -1, section: "速查表" });
  });
});
Object.keys(DOCX.symptom).forEach((g) => {
  DOCX.symptom[g].forEach((name) => {
    check.push({ group: g, name, found: planTitles.indexOf(name) !== -1, section: "对症方" });
  });
});

/* ------------------------------------------------------------------ 统计 */
const stat = {
  symptoms: symptoms.length,
  byKind: symptoms.reduce((a, s) => { a[s.kind] = (a[s.kind] || 0) + 1; return a; }, {}),
  plans: plans.length,
  foods: foods.length,
  sources: Object.keys(ZW.sources || {}).length,
  plansWithSource: plans.filter((p) => p.source_ids.length).length,
  plansWithTaboo: plans.filter((p) => p.taboo_tags.length).length,
  qtyDanger: plans.reduce((n, p) => n + p.items.filter((i) => i.qty_lint === "DANGER").length, 0),
  qtyWarn: plans.reduce((n, p) => n + p.items.filter((i) => i.qty_lint === "warn").length, 0),
  unknownFood: plans.reduce((n, p) => n + p.items.filter((i) => !i.food_known).length, 0),
  foodsNoLocal: foods.filter((f) => !f.universal && !Object.keys(f.local || {}).length).length,
  docxTotal: check.length,
  docxFound: check.filter((c) => c.found).length
};

/* ------------------------------------------------------------------ 落盘 */
function ensure(d) { if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true }); }
ensure(OUT_DICT); ensure(OUT_DOCS);

const write = (p, o) => fs.writeFileSync(p, JSON.stringify(o, null, 2) + "\n", "utf8");
write(path.join(OUT_DICT, "symptoms.json"), { _schema: "v1", _count: symptoms.length, items: symptoms });
write(path.join(OUT_DICT, "foods.json"), { _schema: "v1", _count: foods.length, items: foods });
write(path.join(OUT_DICT, "plans.json"), { _schema: "v1", _count: plans.length, items: plans });
write(path.join(OUT_DICT, "sources.json"), sources);

/* ------------------------------------------------------------------ 报告 */
const miss = check.filter((c) => !c.found);
const qtyIssues = [];
plans.forEach((p) => p.items.forEach((i) => {
  if (i.qty_lint !== "ok") qtyIssues.push({ plan: p.title_zh, food: i.food_id, qty: i.cook_qty, why: i.qty_note, level: i.qty_lint });
}));

const md = [];
md.push("# 素材核对报告（自动生成）\n");
md.push("> 由 `node tools/build-dict.js` 生成，请勿手改。输入：" + path.relative(ROOT, DATA_FILE) + "\n");

md.push("## 一、总览\n");
md.push("| 项 | 数量 |\n| --- | --- |");
md.push("| 症状 / 证型 | " + stat.symptoms + "（" + Object.keys(stat.byKind).map((k) => k + " " + stat.byKind[k]).join(" / ") + "） |");
md.push("| 食疗方案 | " + stat.plans + " |");
md.push("| 食材 | " + stat.foods + " |");
md.push("| 来源 | " + stat.sources + "（知乎示例 10 + 团队资料 2） |");
md.push("| 方案带来源 | " + stat.plansWithSource + " / " + stat.plans + " |");
md.push("| 方案带禁忌标签 | " + stat.plansWithTaboo + " / " + stat.plans + " |");
md.push("| 用量疑似药用剂量 | " + stat.qtyDanger + " |");
md.push("| 用量缺数量 | " + stat.qtyWarn + " |");
md.push("| 引用了不存在的食材 | " + stat.unknownFood + " |");
md.push("| 非通用食材缺地区替代 | " + stat.foodsNoLocal + " |");
md.push("");

md.push("## 二、与《体质食疗方汇编》逐条核对\n");
md.push("汇编共列 " + stat.docxTotal + " 个方名，现有语料覆盖 " + stat.docxFound + " 个。\n");
if (miss.length) {
  md.push("**未覆盖（" + miss.length + " 条）——需要顾问补写或明确删除：**\n");
  md.push("| 分类 | 方名 | 所属 |\n| --- | --- | --- |");
  miss.forEach((m) => md.push("| " + m.section + " | " + m.name + " | " + m.group + " |"));
  md.push("");
} else {
  md.push("✅ 全部覆盖，无缺漏。\n");
}

if (qtyIssues.length) {
  md.push("## 三、用量格式问题（" + qtyIssues.length + " 条）\n");
  md.push("| 方案 | 食材 | 现有写法 | 问题 |\n| --- | --- | --- | --- |");
  qtyIssues.slice(0, 40).forEach((q) => md.push("| " + q.plan + " | " + q.food + " | " + String(q.qty).replace(/\|/g, "\\|") + " | " + q.level + "：" + q.why + " |"));
  md.push("");
}

md.push("## 四、药食同源合规待核清单\n");
const wlIn = foods.filter((f) => f.whitelist === "proposed_in");
const wlOut = foods.filter((f) => f.whitelist === "proposed_out");
const wlUn = foods.filter((f) => f.whitelist === "proposed_uncertain");
const usedIn = (fid) => plans.filter((p) => (p.items || []).some((i) => i.food_id === fid)).map((p) => p.title_zh);
md.push("现有 " + stat.foods + " 种食材里，「药材形态」的有 " + (wlIn.length + wlOut.length + wlUn.length) +
  " 种。它们能不能出现在对外方案里，取决于是否在《既是食品又是中药材的物质目录》内。\n");
md.push("下表是**初判（未经官方原文核对）**，请顾问逐条确认。**确认前建议一律按「仅药用」处理**——宁可少一个方，不越一条线。\n");
md.push("| 食材 | id | 初判 | 命中词 | 被哪些方案使用 |\n| --- | --- | --- | --- | --- |");
wlOut.concat(wlUn).concat(wlIn).forEach((f) => {
  const used = usedIn(f.id);
  const tag = f.whitelist === "proposed_out" ? "⚠ **疑似仅药用**"
    : f.whitelist === "proposed_uncertain" ? "? 不确定"
    : "✓ 疑似在目录内";
  md.push("| " + f.zh + " | `" + f.id + "` | " + tag + " | " + (f.whitelist_hit || "-") + " | " +
    (used.length ? used.join("、") : "未使用") + " |");
});
md.push("");
if (wlOut.length) {
  const affected = plans.filter((p) => (p.items || []).some((i) => wlOut.some((f) => f.id === i.food_id)));
  const liverAffected = affected.filter((p) => kindOf(p.symptom_id) === "liver");
  md.push("**风险提示**：标 ⚠ 的 " + wlOut.length + " 种（" +
    wlOut.map((f) => f.zh).join("、") + "）如果确实不在目录内，相关方案需要降级为「少量调味」或换食材。\n");
  md.push("受影响方案 " + affected.length + " 个：**" +
    affected.map((p) => p.title_zh).join("、") + "**" +
    (liverAffected.length ? "，其中 " + liverAffected.length + " 个集中在「肝系」——这一块是药材最重的区域，建议优先找顾问处理。" : "") + "\n");
}
md.push("");

/* 数据质量问题：同名方案 */
const titleMap = {};
plans.forEach((p) => { (titleMap[p.title_zh] = titleMap[p.title_zh] || []).push(p.id + "@" + p.symptom_id); });
const dups = Object.keys(titleMap).filter((k) => titleMap[k].length > 1);
if (dups.length) {
  md.push("## 四·补、数据质量：同名方案（" + dups.length + " 组）\n");
  md.push("同一个方挂在多个证型下，目前是**复制成两条**。内容重复会导致改一处忘另一处，建议改成引用。\n");
  md.push("| 方名 | 出现位置 |\n| --- | --- |");
  dups.forEach((k) => md.push("| " + k + " | " + titleMap[k].join(" ／ ") + " |"));
  md.push("");
}

md.push("## 五、要请中医顾问确认的 8 件事\n");
md.push([
  "1. **特禀质**：汇编正文只写了速查表里的两个方名（山药红枣粥 / 灵芝百合茶），现有语料换成了「山药莲子小米粥 / 姜枣茶」。以哪个为准？还是两个都留？",
  "2. **用量口径**：现有全部是烹饪用量（300 g / 3 片 / 1 小勺）。这个口径是否全部认可？有没有哪条其实应该是药用剂量、必须删掉？",
  "3. **禁忌标签**：系统从注意事项里自动抽了 " + Array.from(new Set(plans.flatMap((p) => p.taboo_tags))).join(" / ") + " 这些标签，是否漏了关键人群（哺乳期 / 儿童 / 术后 / 肝肾功能）？",
  "4. **九种体质**：是否要按 ZYYXH/T157-2009 的标准表述统一命名（阳虚质 / 气虚质…），现在有两套叫法混用。",
  "5. **丹参山楂红枣茶**：标注「抗凝药禁用」，是否还需要补一句「经期慎用」？这类强提示建议统一格式。",
  "6. **食材白名单**：当归、黄芪、党参、石斛、玉竹、麦冬、茯苓、陈皮、丹参、桃仁、酸枣仁… 哪些在《药食同源目录》内、哪些不在？不在的要不要降级为「少量调味」或直接换掉？",
  "7. **剂量红线**：现有「当归 6 g」「黄芪 6 g」这类写法算不算剂量？建议改成「当归 2 片」这类烹饪表述，是否同意？",
  "8. **英文表述**：cautions_en 里有没有会被读成医疗建议的句子（如「skip it while…」没问题，但「treats / cures」必须没有）。"
].join("\n") + "\n");

md.push("## 六、字典结构（多数据源插槽）\n");
md.push("```");
md.push("dict/");
md.push("├─ symptoms.json   症状/证型：id、kind、中英名、关键词、standard(待补)");
md.push("├─ foods.json      食材：id、中英名、各地区替代、whitelist/category(待补)");
md.push("├─ plans.json      方案：symptom_id、items[{food_id, cook_qty}]、做法、禁忌、evidence(待补)");
md.push("└─ sources.json    信源登记表：L1 官方标准 / L2 循证 / L3 医案 / L4 社区");
md.push("```");
md.push("");
md.push("新接一个数据源 = 在 `sources.json.items` 加一条 + 写一个 adapter 输出统一 schema，主数据不动。\n");

fs.writeFileSync(path.join(OUT_DOCS, "素材核对报告.md"), md.join("\n"), "utf8");

/* ------------------------------------------------------------------ 控制台 */
console.log("");
console.log("  知味 ZhiWei · 数据字典编译完成");
console.log("");
console.log("  症状/证型  " + stat.symptoms + "   （" + Object.keys(stat.byKind).map((k) => k + " " + stat.byKind[k]).join("、") + "）");
console.log("  食疗方案   " + stat.plans);
console.log("  食材       " + stat.foods);
console.log("  来源       " + stat.sources);
console.log("");
console.log("  汇编覆盖   " + stat.docxFound + " / " + stat.docxTotal + (miss.length ? "   ← 缺 " + miss.length + " 条，见报告" : "   ← 全覆盖"));
console.log("  用量疑似药用剂量  " + stat.qtyDanger + "   缺数量 " + stat.qtyWarn);
console.log("  未知食材引用      " + stat.unknownFood);
console.log("");
console.log("  输出：dict/*.json   docs/素材核对报告.md");
console.log("");
