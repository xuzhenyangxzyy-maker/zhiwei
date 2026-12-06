/* =========================================================================
   知味 ZhiWei · AI 抽取（知乎素材 → 结构化候选）
   ------------------------------------------------------------------
   为什么不让模型自由写 JSON：
     我们已经有 lib/parse-content.js 这套「文本格式 + 校验 + 清洗」的流水线，
     模型只要照着文本模板写，就能直接复用；写歪了也能拿到具体错在哪、重试一次。

   约束（写进 prompt，不是事后打补丁）：
     · 只写饮食方向，不写诊断、治疗、用药、剂量
     · 食材只能用我们食材库里已有的（否则喂出来的方子没法做本地替代）
     · 中英双语必须齐（解析器会校验）
   ========================================================================= */
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");

/* ------------------------------------------------------------------ 知乎检索 */
async function zhihuSearch(query, count, secret) {
  const url = "https://developer.zhihu.com/api/v1/content/zhihu_search?Query=" +
    encodeURIComponent(query) + "&Count=" + (count || 5);
  const res = await fetch(url, {
    signal: AbortSignal.timeout(20000),
    headers: {
      Authorization: "Bearer " + secret,
      "X-Request-Timestamp": String(Math.floor(Date.now() / 1000))
    }
  });
  const body = await res.json().catch(() => null);
  if (!body) throw new Error("检索无响应 HTTP " + res.status);
  if (body.Code !== undefined && body.Code !== 0) throw new Error("Code=" + body.Code + " " + (body.Message || ""));
  return ((body.Data || {}).Items || []).map((x) => ({
    title: String(x.Title || ""),
    excerpt: String(x.ContentText || "").replace(/<[^>]+>/g, "").trim(),
    url: String(x.Url || ""),
    author: String(x.AuthorName || ""),
    upvotes: Number(x.VoteUpCount || 0)
  }));
}

/* ------------------------------------------------------------------ 直答 */
async function callZhida(messages, secret, model) {
  const res = await fetch("https://developer.zhihu.com/v1/chat/completions", {
    method: "POST",
    signal: AbortSignal.timeout(120000),
    headers: {
      Authorization: "Bearer " + secret,
      "X-Request-Timestamp": String(Math.floor(Date.now() / 1000)),
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: model || "zhida-fast-1p5",
      messages: messages,
      stream: false
    })
  });
  const body = await res.json().catch(() => null);
  if (!body) throw new Error("直答无响应 HTTP " + res.status);
  const msg = ((body.choices || [])[0] || {}).message || {};
  return String(msg.content || "");
}

/* ------------------------------------------------------------------ 原帖复查 + 知识库比对 */
/* 1) 去知乎复查：抽素材用的那条原帖还在不在（专栏文章 API 查不了，如实标注）
   2) 跟现有知识库比对：这个主题是不是已经有了，避免抽出平行类 */
async function checkThread(material, secret) {
  const ans = material.filter((m) => /\/answer\/\d+/.test(m.url))[0];
  if (!ans) {
    return { state: "unverifiable", note: "素材都是专栏文章，官方接口查不了存活，需人工抽检", url: null };
  }
  try {
    const linkcheck = require("./linkcheck");
    const r = await linkcheck.apiCheck(ans.url, { secret: secret });
    return { state: r.state, note: r.note, url: ans.url };
  } catch (e) {
    return { state: "error", note: String((e && e.message) || e), url: ans.url };
  }
}

function kbOverlap(topic, keywords) {
  const fs2 = require("fs");
  const candidates = [];
  try {
    const doc = JSON.parse(fs2.readFileSync(path.join(ROOT, "dict", "symptoms.json"), "utf8"));
    (doc.items || []).forEach((s) => candidates.push({ id: s.id, zh: s.zh, keys: (s.keywords_zh || []).concat(s.keywords_en || []) }));
  } catch (e) {
    const zw = base();
    (zw.conditions || []).forEach((s) => candidates.push({ id: s.id, zh: s.zh, keys: s.keywords || [] }));
  }
  const probe = [String(topic || "")].concat(keywords || []).filter((k) => k && k.length >= 2);
  let best = null;
  candidates.forEach((c) => {
    const hit = probe.filter((k) => c.keys.indexOf(k) !== -1).length;
    const inName = probe.some((k) => String(c.zh || "").indexOf(k) !== -1);
    const score = hit + (inName ? 2 : 0);
    if (!best || score > best.score) best = { id: c.id, zh: c.zh, score: score, hits: hit, sameName: inName };
  });
  return best && best.score > 0 ? best : null;
}
function loadBase() {
  const f = path.join(ROOT, "zhiwei-demo", "assets", "data.js");
  const ctx = vm.createContext({ window: {}, console });
  vm.runInContext(fs.readFileSync(f, "utf8"), ctx);
  return ctx.window.ZW;
}

let _base = null;
function base() {
  if (!_base) _base = loadBase();
  return _base;
}

function foodList() {
  const zw = base();
  return Object.keys(zw.ingredients || {}).map((id) => zw.ingredients[id].zh).filter(Boolean);
}

/* ------------------------------------------------------------------ 解析器 */
/* 模型偶尔会把「水 / 盐 / 油」写进食材。它们不是食材条目，
   所以解析时临时认下这些名字（否则解析器直接报「找不到食材」），
   解析完再从 items 里剔掉。 */
const NON_FOOD = {
  water: { zh: "水", en: "Water", universal: true },
  salt: { zh: "盐", en: "Salt", universal: true },
  oil: { zh: "油", en: "Oil", universal: true }
};

function parser() {
  const zw = base();
  const patched = Object.assign({}, zw, {
    ingredients: Object.assign({}, zw.ingredients, NON_FOOD)
  });
  return require(path.join(ROOT, "zhiwei-demo", "lib", "parse-content.js")).create(patched);
}

/* 从方案里剔掉非食材项 */
function dropNonFood(clean) {
  (clean.conditions || []).forEach((c) => {
    (c.directions || []).forEach((d) => {
      d.items = (d.items || []).filter((it) => !NON_FOOD[it.id]);
    });
  });
  return clean;
}

/* ------------------------------------------------------------------ 提示词 */
function buildPrompt(material, topic) {
  const foods = foodList().slice(0, 80).join("、");
  return [
    "你是中医食疗科普编辑。下面是从知乎检索到的几条讨论摘要。",
    "请基于这些素材，写出一份**饮食方向**的结构化条目，供一个只做饮食科普、不做诊疗的产品使用。",
    "",
    "【硬性约束，违反就不要输出】",
    "1. 只写饮食方向。禁止出现：治疗、治愈、疗效、处方、开方、剂量、疗程、有效率、偏方、秘方。",
    "2. 不写诊断结论，不承诺效果，不替代就医。注意事项里必须写清「什么情况先别吃」和「什么时候该去医院」。",
    "3. 食材只能用下面这个清单里已有的名字（不要发明新食材）：",
    "   " + foods,
    "4. 中英文必须都写：英文名 / 判定英文 / 解读英文 / 定位英文 / 为什么英文 / 做法英文 / 频次英文 / 注意英文。",
    "5. 每个方向至少 2 步做法，至少 1 条注意。",
    "6. 方向名必须是**真实的菜名/饮名**（例如「麻油拌菠菜」「陈皮蜂蜜水」），**不许出现「方向名1」「方向名2」这类占位符**。",
    "7. 「食材:」这一行**只写主要食材**，不要写水、盐、油、糖、调味料。",
    "",
    "【输出格式】严格按下面结构，但**把所有尖括号内容换成真实内容**，不要保留尖括号、不要保留括号里的说明文字、不要加任何解释、不要用代码块：",
    "",
    "# <病症中文名>",
    "英文名: <英文名>",
    "判定: <偏某某>",
    "判定英文: <英文>",
    "关键词: <中文说法1>, <中文说法2>, <english phrase>",
    "解读: <两句话>",
    "解读英文: <two sentences>",
    "",
    "## <真实菜名1>",
    "英文名: <英文名>",
    "定位: <一句短标签>",
    "定位英文: <short label>",
    "为什么: <为什么这么吃>",
    "为什么英文: <why>",
    "食材: <食材名> <数量>; <食材名> <数量>",
    "做法: <第一步>; <第二步>",
    "做法英文: <step one>; <step two>",
    "频次: <每周几次>",
    "频次英文: <how often>",
    "注意: <什么情况别吃>; <什么情况就医>",
    "注意英文: <when to stop>; <when to see a doctor>",
    "来源: 团队资料",
    "",
    "## <真实菜名2>",
    "（同上结构，换成第二个方向的真实菜名）",
    "",
    "【素材开始】",
    material,
    "【素材结束】",
    "",
    "要处理的主题：" + topic
  ].join("\n");
}

/* 占位符检查：模型偶尔会把模板里的 <...> 或「方向名1」原样抄回来 */
const PLACEHOLDER = /方向名\s*\d|病症中文名|<[^>]{1,20}>|某某|\.\.\./;

/* ------------------------------------------------------------------ 主流程 */
/**
 * @param {Object} opt { topic, query, text, secret, model, count }
 * @returns {{ok:boolean, payload?:object, material?:Array, errors?:string[], raw?:string, attempts:number}}
 */
async function extract(opt) {
  const P = parser();
  const secret = opt.secret;
  if (!secret) return { ok: false, errors: ["没有 Access Secret"], attempts: 0 };

  /* 素材：要么给 text，要么按 query 检索 */
  let material = [];
  if (opt.text) {
    material = [{ title: "（人工粘贴）", excerpt: String(opt.text).slice(0, 4000), url: "", author: "", upvotes: 0 }];
  } else {
    material = await zhihuSearch(opt.query || (opt.topic + " 食疗"), opt.count || 5, secret);
    if (!material.length) return { ok: false, errors: ["检索没拿到素材"], attempts: 0 };
  }

  const materialText = material.map((m, i) =>
    "[" + (i + 1) + "] " + m.title + "｜赞" + (m.upvotes || 0) + "｜" + m.excerpt
  ).join("\n").slice(0, 6000);

  /* 先做两件「复查」：原帖还在不在、这个主题库里有没有 */
  const thread = await checkThread(material, secret);
  const overlap = kbOverlap(opt.topic || material[0].title, [opt.topic].filter(Boolean));

  const prompt = buildPrompt(materialText, opt.topic || material[0].title);
  let lastErrors = [];
  let raw = "";

  for (let attempt = 1; attempt <= 2; attempt++) {
    const messages = attempt === 1
      ? [{ role: "system", content: "你只输出规定格式的文本，不输出任何解释、不输出代码块。" },
         { role: "user", content: prompt }]
      : [{ role: "system", content: "你只输出规定格式的文本，不输出任何解释、不输出代码块。" },
         { role: "user", content: prompt },
         { role: "assistant", content: raw.slice(0, 2000) },
         { role: "user", content: "上面这份输出有这些格式错误，请改正后重新输出完整内容（不要解释）：\n" + lastErrors.slice(0, 12).join("\n") }];

    raw = await callZhida(messages, secret, opt.model);

    /* 去掉可能的代码块围栏 */
    let text = raw.replace(/^```[a-z]*\s*/i, "").replace(/```\s*$/i, "").trim();

    /* 规范化：模型有时只给「## 菜名」不给「# 病症名」，补一个顶层标题 */
    if (!/^\s*#\s+\S/m.test(text) && /^\s*##\s+\S/m.test(text)) {
      text = "# " + String(opt.topic || "日常调理") + "\n" + text;
    }

    const parsed = P.parseInput(text);
    if (parsed.errors && parsed.errors.length) {
      lastErrors = parsed.errors;
      continue;
    }
    const errs = P.validate(parsed.payload, false);
    if (errs.length) {
      lastErrors = errs;
      continue;
    }

    /* 占位符原样抄回来 → 当格式错误处理，重试一次 */
    const allText = JSON.stringify(parsed.payload);
    if (PLACEHOLDER.test(allText)) {
      lastErrors = ["输出里还残留模板占位符（例如「方向名1」「<病症中文名>」「...」），请改成真实内容"];
      continue;
    }

    const clean = dropNonFood(P.clean(parsed.payload));

    /* 剔完别把方子掏空了 */
    (clean.conditions || []).forEach((c) => {
      (c.directions || []).forEach((d) => {
        if (!(d.items || []).length) d.__empty = true;
      });
    });
    if ((clean.conditions || []).some((c) => (c.directions || []).some((d) => d.__empty))) {
      lastErrors = ["去掉调味料后某些方向没有食材了，请只写主要食材并保证每个方向至少 2 种"];
      continue;
    }

    /* 把素材作为 L4 来源挂上去，前台依据里能看到原帖 */
    const sid = "ai-" + Date.now().toString(36);
    const sources = {};
    sources[sid] = {
      kind: "zhihu",
      title_zh: "知乎检索素材（AI 抽取依据）",
      title_en: "Zhihu threads used (AI extraction)",
      author: material.map((m) => m.author).filter(Boolean).slice(0, 3).join(" / ") || "知乎用户",
      meta_zh: "知乎 · " + material.length + " 条讨论 · 社区经验（未经医学审校）",
      meta_en: "Zhihu · " + material.length + " threads · community experience (not medically reviewed)",
      excerpt_zh: material.map((m) => m.title).slice(0, 3).join("；").slice(0, 160),
      excerpt_en: material.map((m) => m.title).slice(0, 3).join("; ").slice(0, 160),
      tags_zh: ["社区经验", "L4"],
      tags_en: ["community", "L4"],
      url: (material.filter((m) => /\/answer\/|\/p\/\d+/.test(m.url))[0] || {}).url || null
    };

    /* 给每个方向挂上这个来源 */
    (clean.conditions || []).forEach((c) => {
      (c.directions || []).forEach((d) => {
        d.sources = [sid];
      });
    });

    return {
      ok: true,
      payload: { conditions: clean.conditions, ingredients: clean.ingredients || {}, sources: sources },
      material: material,
      thread: thread,
      overlap: overlap,
      raw: raw,
      attempts: attempt
    };
  }

  return { ok: false, errors: lastErrors, raw: raw, attempts: 2 };
}

module.exports = { extract, zhihuSearch, callZhida, buildPrompt, foodList };
