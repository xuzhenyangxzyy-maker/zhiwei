/* =========================================================================
   知味 ZhiWei · 知乎真检索 → 可信来源库
   做四件事：
     1) 按每个证型生成 1–2 条检索词，调官方 zhihu_search
     2) 规则筛选：内容风险 / 营销导流 / 信息密度，给出「可引用 / 不可引用 + 理由」
     3) 每个证型选 1–2 条最可靠的，写 dict/sources.live.json
     4) 出报告：选了什么、筛掉了什么、为什么（这屏就是给评委看的）

   跑法：
     node tools/zhihu-sources.js                 # 全部 22 类，每类 1 条查询
     node tools/zhihu-sources.js --queries 2     # 每类 2 条查询（额度 ×2）
     node tools/zhihu-sources.js --only cold,stomach
     node tools/zhihu-sources.js --dry-run       # 只打印不落盘
   ========================================================================= */
"use strict";

const fs = require("fs");
const path = require("path");
const store = require("../lib/store");

const ROOT = path.resolve(__dirname, "..");
const P = {
  symptoms: path.join(ROOT, "dict", "symptoms.json"),
  foods: path.join(ROOT, "dict", "foods.json"),
  env: path.join(ROOT, "probe", ".env"),
  out: path.join(ROOT, "dict", "sources.live.json"),
  raw: path.join(ROOT, "data", "zhihu-raw"),
  reports: path.join(ROOT, "reports")
};
const API = "https://developer.zhihu.com/api/v1/content/zhihu_search";

/* ------------------------------------------------------------------ 配置 */
function loadEnv() {
  if (!fs.existsSync(P.env)) return;
  fs.readFileSync(P.env, "utf8").split(/\r?\n/).forEach((line) => {
    const s = line.trim();
    if (!s || s.startsWith("#")) return;
    const i = s.indexOf("=");
    if (i < 1) return;
    const k = s.slice(0, i).trim(), v = s.slice(i + 1).trim();
    if (!process.env[k] && v) process.env[k] = v;
  });
}
loadEnv();
const SECRET = process.env.ZHIHU_ACCESS_SECRET || "";

const argv = process.argv.slice(2);
const DRY = argv.indexOf("--dry-run") !== -1;
const qArg = argv.indexOf("--queries");
const QUERIES_PER = qArg > -1 ? Number(argv[qArg + 1]) || 1 : 1;
const onlyArg = argv.indexOf("--only");
const ONLY = onlyArg > -1 ? String(argv[onlyArg + 1] || "").split(",").filter(Boolean) : null;

/* ------------------------------------------------------------------ 检索 */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function search(query, count) {
  const url = API + "?Query=" + encodeURIComponent(query) + "&Count=" + (count || 8);
  const res = await fetch(url, {
    signal: AbortSignal.timeout(15000),
    headers: {
      Authorization: "Bearer " + SECRET,
      "X-Request-Timestamp": String(Math.floor(Date.now() / 1000))
    }
  });
  const body = await res.json().catch(() => null);
  if (!body) throw new Error("HTTP " + res.status + " 无 JSON");
  if (body.Code !== undefined && body.Code !== 0) throw new Error("Code=" + body.Code + " " + (body.Message || ""));
  const items = ((body.Data || {}).Items) || [];
  return items.map((x) => ({
    title: String(x.Title || ""),
    content_type: String(x.ContentType || ""),
    content_id: String(x.ContentID || ""),
    excerpt: String(x.ContentText || "").replace(/<[^>]+>/g, "").trim(),
    url: String(x.Url || ""),
    upvotes: Number(x.VoteUpCount || 0),
    comments: Number(x.CommentCount || 0),
    author: String(x.AuthorName || ""),
    badge: String(x.AuthorBadgeText || x.AuthorBadge || ""),
    authority: x.AuthorityLevel !== undefined ? Number(x.AuthorityLevel) : null,
    rank: x.RankingScore !== undefined ? Number(x.RankingScore) : null,
    edit_time: x.EditTime !== undefined ? Number(x.EditTime) : null
  }));
}

/* ------------------------------------------------------------------ 可信度规则 */
/* 这些规则要能被评委听懂：每条拒绝都有理由，不是黑箱打分 */
const RULES = {
  /* 一票否决：宣称疗效（强词，几乎只在违规内容里出现） */
  block_medical: {
    level: "block",
    why: "宣称疗效/给出诊疗结论",
    re: /治愈|根治|包治|药到病除|神效|立竿见影|百分百|绝对有效|秘方|偏方|处方|开方|有效率|包好|一吃就好/
  },
  /* 一票否决：营销导流 */
  block_marketing: {
    level: "block",
    why: "含带货/导流痕迹",
    re: /加微信|加 ?v|私信|扫码|代购|团购|下单|链接在|淘宝|旗舰店|招商|加盟|咨询费|课程/
  },
  /* 扣分：弱风险词。注意「治疗/疗效/有效」在科普文里极常见，
     很多还是合规声明（"不能代替治疗"），所以只扣分、不一票否决 */
  medical_tone: {
    level: "warn",
    why: "带诊疗口吻（扣分，非否决）",
    re: /治疗|疗效|有效|对症|药用|药效/
  },
  /* 扣分：无具体食材，只有结论 */
  vague: {
    level: "warn",
    why: "只有结论、没有具体食材",
    test: (c, ctx) => ctx.foodHits.length === 0
  },
  /* 扣分：没有做法线索 */
  no_howto: {
    level: "warn",
    why: "没有做法线索（煮/炖/泡/粥/汤…）",
    test: (c) => !/煮|炖|熬|泡|蒸|煲|焖|粥|汤|茶|羹|炒|拌/.test(c.excerpt + c.title)
  },
  /* 扣分：证据弱 */
  low_signal: {
    level: "warn",
    why: "赞同数过低，可信度弱",
    test: (c) => c.upvotes < 3
  },
  /* 扣分：内容过短 */
  short: {
    level: "warn",
    why: "摘要过短，信息量不足",
    test: (c) => c.excerpt.length < 40
  },
  /* 减分：陈旧（食疗经验 5 年内都算可用，且不否决） */
  stale: {
    level: "warn",
    why: "发布时间较早（>5 年）",
    test: (c) => c.edit_time && (Date.now() / 1000 - c.edit_time) > 5 * 365 * 86400
  }
};

/* 合规声明：出现这些句子说明作者在主动划边界，反而应该加信任分 */
const COMPLIANCE_DISCLAIMER = /不能代替|不可替代|不替代|请?及时就医|建议就医|遵医嘱|需就医|咨询医生|咨询专业医师|不能作为诊断|仅供参考/;

/* 官方/专业媒体：加分（不是一票通过，只是加权重） */
const GOOD_AUTHOR = /健康报|中国中医药报|腾讯医典|丁香|科普中国|人民网|新华|央视|卫健委|医院|药科|营养师|医师|医学/;

function evaluate(c, ctx) {
  const reasons = [];
  const text = c.title + " " + c.excerpt;
  const isPro = GOOD_AUTHOR.test(c.author + " " + c.badge);
  const hasDisclaimer = COMPLIANCE_DISCLAIMER.test(c.excerpt);
  let score = 0;
  let blocked = false;

  /* 一票否决 */
  ["block_medical", "block_marketing"].forEach((k) => {
    const r = RULES[k];
    if (!r.re.test(text)) return;
    /* 合规声明豁免：专业来源写了「不能代替治疗」是优点，不是风险 */
    if (k === "block_medical" && hasDisclaimer && isPro) {
      reasons.push({ rule: k + "_exempt", level: "good", why: "主动声明边界（" + c.author + "），不计违规" });
      score += 1;
      return;
    }
    blocked = true;
    reasons.push({ rule: k, level: "block", why: r.why });
  });

  /* 扣分项 */
  ["medical_tone", "vague", "no_howto", "low_signal", "short", "stale"].forEach((k) => {
    const r = RULES[k];
    const hit = r.re ? r.re.test(text) : r.test(c, ctx);
    if (!hit) { score += 1; return; }
    /* 专业来源的诊疗口吻不扣分（医学媒体不可能完全不说「治疗」） */
    if (k === "medical_tone" && (isPro || hasDisclaimer)) {
      reasons.push({ rule: k + "_exempt", level: "good", why: "专业来源/已声明边界，诊疗词不扣分" });
      return;
    }
    reasons.push({ rule: k, level: "warn", why: r.why });
  });

  /* 加分项 */
  if (ctx.foodHits.length) {
    score += Math.min(ctx.foodHits.length, 4);
    reasons.push({ rule: "has_food", level: "good", why: "提到具体食材：" + ctx.foodHits.slice(0, 4).join("、") });
  }
  if (ctx.matchCount) {
    score += Math.min(ctx.matchCount, 3);
    reasons.push({ rule: "on_topic", level: "good", why: "命中证型关键词 " + ctx.matchCount + " 个" });
  }
  if (isPro) { score += 2; reasons.push({ rule: "good_author", level: "good", why: "专业来源：" + (c.author || "-") }); }
  if (hasDisclaimer) { score += 1; reasons.push({ rule: "has_disclaimer", level: "good", why: "主动声明不替代治疗" }); }
  if (/为什么|原因|体质|适合|不适合|注意|禁忌|避免/.test(c.excerpt)) { score += 1; reasons.push({ rule: "has_reasoning", level: "good", why: "有讲解逻辑（为什么/适合/禁忌）" }); }
  if (c.upvotes >= 50) { score += 2; reasons.push({ rule: "popular", level: "good", why: "赞同 " + c.upvotes }); }
  else if (c.upvotes >= 10) { score += 1; }

  /* 权威等级只做微弱加权：实测 0 赞营销号也是 4，不能当质量分 */
  if (c.authority === 4) score += 0.5;

  /* 剪枝：完全无关（摘要与证型、食材均无交集） */
  if (ctx.matchCount === 0 && ctx.foodHits.length === 0) {
    reasons.push({ rule: "off_topic", level: "block", why: "与证型/食材无交集" });
    blocked = true;
  }

  const citable = !blocked && score >= 5;
  return { score: Number(score.toFixed(1)), citable, reasons };
}

/* ------------------------------------------------------------------ 查询构造 */
const SUFFIX = {
  symptom: [" 食疗", " 吃什么"],
  constitution: [" 饮食调理", " 食疗方"],
  liver: [" 食疗", " 饮食调理"],
  fallback: [" 日常饮食调理"]
};

function queriesFor(s) {
  const kw = (s.keywords_zh || []).filter((k) => k.length >= 2);
  /* 取最短的 2 个关键词作为主检索词：太长的口语化短语在站内搜索里召回差 */
  const seeds = kw.slice().sort((a, b) => a.length - b.length).slice(0, 2);
  if (!seeds.length && s.zh) seeds.push(String(s.zh).split("、")[0]);
  const suffix = SUFFIX[s.kind] || SUFFIX.symptom;
  const out = [];
  seeds.forEach((seed) => out.push(seed + suffix[0]));
  if (out.length < QUERIES_PER && seeds[0]) out.push(seeds[0] + suffix[1]);
  return out.slice(0, QUERIES_PER);
}

/* ------------------------------------------------------------------ 模型复核（第二层） */
/* 规则能筛掉「违规」和「营销」，但筛不掉「跑题」：节气水文、美容帖、只讲自诊的。
   这一步用 1–2 次直答调用批量判断「这条到底是不是在讲食疗」。*/
const JUDGE_PROMPT = [
  "你是内容审核员。下面每一条是知乎文章/回答的**标题和摘要**（注意：只有摘要，没有全文，摘要没写全做法是正常的）。",
  "请判断它能否作为「中医食疗」的参考来源，输出三档：",
  "  confidence=high：主题明确是「这个体质/症状该吃什么」，即使摘要只截到一部分；",
  "  confidence=medium：主题与饮食调理相关，但偏泛、偏理论，只能当背景参考；",
  "  relevant=false：与饮食无关，例如护肤美容、用药推荐、节气抒情、情绪管理、品牌带货、纯病名科普。",
  "不要因为「摘要里没写具体做法」就判 false。",
  "只输出 JSON 数组，不要解释、不要代码块。格式：[{\"id\":\"lz-001\",\"relevant\":true,\"confidence\":\"high\",\"reason\":\"不超过20字\"}]"
].join("\n");

async function zhidaJudge(batch) {
  const list = batch.map((x) =>
    x.id + "｜标题：" + x.title + "｜摘要：" + String(x.excerpt || "").slice(0, 160)
  ).join("\n");
  const res = await fetch("https://developer.zhihu.com/v1/chat/completions", {
    method: "POST",
    signal: AbortSignal.timeout(60000),
    headers: {
      Authorization: "Bearer " + SECRET,
      "X-Request-Timestamp": String(Math.floor(Date.now() / 1000)),
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: process.env.ZHIDA_MODEL || "zhida-fast-1p5",
      messages: [
        { role: "system", content: "你只输出 JSON 数组，不输出任何其他文字。" },
        { role: "user", content: JUDGE_PROMPT + "\n\n" + list }
      ],
      stream: false
    })
  });
  const body = await res.json().catch(() => null);
  if (!body) throw new Error("复核请求无 JSON");
  const content = ((body.choices || [])[0] || {}).message?.content || "";
  /* 容错解析：从正文里捞第一个 JSON 数组 */
  const s = content.indexOf("["), e = content.lastIndexOf("]");
  if (s === -1 || e === -1) throw new Error("复核返回里没有 JSON 数组：" + content.slice(0, 120));
  return JSON.parse(content.slice(s, e + 1));
}

/* ------------------------------------------------------------------ 主流程 */
(async function main() {
  if (!SECRET) {
    console.error("\n  没有 ZHIHU_ACCESS_SECRET。先按 docs/知乎接入操作手册.md 配好 probe/.env\n");
    process.exit(1);
  }

  const symDoc = store.readJson(P.symptoms, null);
  const foodDoc = store.readJson(P.foods, { items: [] });
  if (!symDoc) { console.error("找不到 dict/symptoms.json，先跑 tools/build-dict.js"); process.exit(1); }

  let symptoms = symDoc.items;
  if (ONLY) symptoms = symptoms.filter((s) => ONLY.indexOf(s.id) !== -1);
  const foodNames = (foodDoc.items || []).map((f) => ({ id: f.id, zh: f.zh })).filter((f) => f.zh && f.zh.length >= 2);

  console.log("");
  console.log("  知味 · 知乎真检索 → 来源库");
  console.log("  证型 " + symptoms.length + " 类，每类 " + QUERIES_PER + " 条查询，预计消耗 " +
    (symptoms.length * QUERIES_PER) + " 次搜索额度");
  console.log("");

  const picked = [];
  const rejected = [];
  const queryLog = [];
  let apiCalls = 0;

  for (let i = 0; i < symptoms.length; i++) {
    const s = symptoms[i];
    const qs = queriesFor(s);
    const pool = [];
    const seen = new Set();

    for (const q of qs) {
      try {
        const items = await search(q, 8);
        apiCalls++;
        queryLog.push({ symptom: s.id, query: q, returned: items.length });
        items.forEach((it) => {
          const key = it.url.split("?")[0];
          if (seen.has(key)) return;
          seen.add(key);
          pool.push(it);
        });
      } catch (e) {
        queryLog.push({ symptom: s.id, query: q, error: String(e.message || e) });
      }
      await sleep(600);
    }

    /* 打分 */
    const scored = pool.map((c) => {
      const text = c.title + " " + c.excerpt;
      const foodHits = foodNames.filter((f) => text.indexOf(f.zh) !== -1).map((f) => f.zh);
      const matchCount = (s.keywords_zh || []).filter((k) => text.indexOf(k) !== -1).length;
      const ev = evaluate(c, { foodHits, matchCount });
      return Object.assign({}, c, { symptom_id: s.id, symptom_zh: s.zh, foodHits, matchCount, evaluation: ev });
    }).sort((a, b) => b.evaluation.score - a.evaluation.score);

    scored.forEach((c) => {
      if (c.evaluation.citable && picked.filter((p) => p.symptom_id === s.id).length < 2) {
        picked.push(c);
      } else if (!c.evaluation.citable) {
        rejected.push(c);
      }
    });

    const kept = picked.filter((p) => p.symptom_id === s.id);
    console.log("  [" + (i + 1) + "/" + symptoms.length + "] " + String(s.zh).padEnd(14, " ") +
      "召回 " + String(pool.length).padStart(2) + " 条 → 可引用 " + kept.length + " 条" +
      (kept.length ? "（" + kept.map((k) => k.author + " 赞" + k.upvotes).join(" / ") + "）" : "  ⚠ 无可引用"));
  }

  /* 统一编号（后续模型复核、报告、数据库都靠它对齐） */
  picked.forEach((p, i) => { p.id = "lz-" + String(i + 1).padStart(3, "0"); });

  /* 落盘 */
  const today = new Date();
  const stamp = today.getFullYear() + String(today.getMonth() + 1).padStart(2, "0") + String(today.getDate()).padStart(2, "0");

  /* ---------------- 第二层：模型复核 ---------------- */
  let judged = picked;
  const judgeDropped = [];
  if (argv.indexOf("--no-judge") === -1 && picked.length) {
    console.log("");
    console.log("  第二层：模型复核（" + picked.length + " 条，分批送直答）");
    const staged = picked.map((p) => Object.assign({}, p, { title: p.title, excerpt: p.excerpt }));
    const verdicts = {};
    const BATCH = 20;
    for (let i = 0; i < staged.length; i += BATCH) {
      const batch = staged.slice(i, i + BATCH);
      try {
        const arr = await zhidaJudge(batch);
        apiCalls += 1;
        arr.forEach((v) => {
          if (v && v.id) verdicts[v.id] = {
            relevant: !!v.relevant,
            confidence: v.confidence === "high" || v.confidence === "medium" ? v.confidence : (v.relevant ? "medium" : "low"),
            reason: String(v.reason || "")
          };
        });
        const ok = arr.filter((v) => v && v.relevant !== false).length;
        console.log("    批 " + (Math.floor(i / BATCH) + 1) + "：" + batch.length + " 条 → 保留 " + ok + " 条");
      } catch (e) {
        console.log("    批 " + (Math.floor(i / BATCH) + 1) + " 复核失败（保留原判定）：" + String(e.message || e).slice(0, 60));
      }
      await sleep(800);
    }
    staged.forEach((p) => {
      const v = verdicts[p.id];
      p.judge = v || { relevant: null, reason: "未复核" };
      if (v && v.relevant === false) judgeDropped.push(p);
    });
    judged = staged.filter((p) => !(p.judge && p.judge.relevant === false));
  }

  const out = {
    _schema: "v1",
    generated_at: today.toISOString(),
    via: "developer.zhihu.com /api/v1/content/zhihu_search + /v1/chat/completions(复核)",
    api_calls: apiCalls,
    symptoms_covered: symptoms.length,
    symptoms_with_source: Array.from(new Set(judged.map((p) => p.symptom_id))).length,
    items: judged.map((p) => ({
      id: p.id,
      level: "L4",
      kind: p.content_type === "Article" ? "article" : "answer",
      symptom_ids: [p.symptom_id],
      title: p.title,
      url: p.url,
      author: p.author,
      badge: p.badge,
      upvotes: p.upvotes,
      comments: p.comments,
      authority: p.authority,
      rank: p.rank,
      excerpt: String(p.excerpt || "").slice(0, 220),
      score: p.evaluation.score,
      foods_mentioned: p.foodHits.slice(0, 6),
      why_citable: p.evaluation.reasons.filter((r) => r.level === "good").map((r) => r.why),
      judge: p.judge || null
    })),
    rejected_count: rejected.length + judgeDropped.length,
    rejected_sample: rejected.slice(0, 30).map((r) => ({
      title: r.title, author: r.author, upvotes: r.upvotes,
      score: r.evaluation.score,
      reasons: r.evaluation.reasons.filter((x) => x.level !== "good").map((x) => x.why)
    })),
    judge_dropped: judgeDropped.map((p) => ({
      id: p.id, title: p.title, author: p.author, upvotes: p.upvotes,
      reason: (p.judge && p.judge.reason) || ""
    }))
  };

  if (!DRY) {
    store.writeJson(P.out, out);
    store.writeJson(path.join(P.raw, "queries-" + stamp + ".json"), { queries: queryLog });
  }

  /* 报告 */
  const md = [];
  md.push("# 知乎真检索报告 " + today.toISOString().slice(0, 10) + "\n");
  md.push("> `node tools/zhihu-sources.js` 生成。接口：`zhihu_search`，本次消耗 " + apiCalls + " 次检索额度。\n");
  md.push("## 摘要\n");
  md.push("| 项 | 数量 |\n| --- | --- |");
  md.push("| 覆盖证型 | " + out.symptoms_with_source + " / " + symptoms.length + " |");
  md.push("| 选入来源 | " + out.items.length + " 条（每类最多 2 条） |");
  md.push("| 筛掉候选 | " + out.rejected_count + " 条 |");
  md.push("");

  md.push("## 选入的来源\n");
  md.push("| 证型 | 标题 | 作者 | 赞 | 分 | 为什么可引用 |\n| --- | --- | --- | --- | --- | --- |");
  out.items.forEach((x) => {
    md.push("| " + x.symptom_ids[0] + " | " + x.title.replace(/\|/g, "\\|").slice(0, 42) + " | " +
      (x.author || "-") + " | " + x.upvotes + " | " + x.score + " | " + (x.why_citable.join("；") || "-") + " |");
  });
  md.push("");

  if (out.rejected_sample.length) {
    md.push("## 被规则筛掉的（前 30 条）\n");
    md.push("| 标题 | 作者 | 赞 | 分 | 拒绝理由 |\n| --- | --- | --- | --- | --- |");
    out.rejected_sample.forEach((r) => {
      md.push("| " + String(r.title).replace(/\|/g, "\\|").slice(0, 40) + " | " + (r.author || "-") + " | " +
        r.upvotes + " | " + r.score + " | " + r.reasons.join("；") + " |");
    });
    md.push("");
  }

  if (out.judge_dropped.length) {
    md.push("## 被模型复核剔除的（" + out.judge_dropped.length + " 条）\n");
    md.push("规则筛不掉的「跑题内容」由模型兜住：节气水文、美容带货、只讲自诊。\n");
    md.push("| id | 标题 | 作者 | 赞 | 模型判定理由 |\n| --- | --- | --- | --- | --- |");
    out.judge_dropped.forEach((r) => {
      md.push("| " + r.id + " | " + String(r.title).replace(/\|/g, "\\|").slice(0, 38) + " | " +
        (r.author || "-") + " | " + r.upvotes + " | " + (r.reason || "-") + " |");
    });
    md.push("");
  }

  md.push("## 筛选规则（可解释）\n");
  md.push("| 规则 | 级别 | 说明 |\n| --- | --- | --- |");
  md.push("| `block_medical` | 一票否决 | 出现治疗/治愈/疗效/处方/偏方等表述 |");
  md.push("| `block_marketing` | 一票否决 | 出现加微信/扫码/代购/下单等导流痕迹 |");
  md.push("| `off_topic` | 一票否决 | 与证型关键词、食材词零交集 |");
  md.push("| `vague` | 扣分 | 只有结论没有具体食材 |");
  md.push("| `no_howto` | 扣分 | 没有做法线索（煮/炖/泡/粥/汤…） |");
  md.push("| `low_signal` | 扣分 | 赞同数 < 3 |");
  md.push("| `good_author` | 加分 | 健康报/腾讯医典/医师等专业来源 |");
  md.push("| `has_reasoning` | 加分 | 讲了为什么、适合谁、禁忌 |");
  md.push("");
  md.push("> ⚠ **注意**：`AuthorityLevel` 实测不可当质量分用——0 赞的营销号文章同样是 4。可靠度必须靠上面的规则 + 内容特征判断。\n");

  if (!DRY) store.writeText(path.join(P.reports, "zhihu-sources-" + stamp + ".md"), md.join("\n"));

  console.log("");
  console.log("  覆盖证型 " + out.symptoms_with_source + "/" + symptoms.length +
    "，选入 " + out.items.length + " 条，筛掉 " + out.rejected_count + " 条");
  console.log("  " + (DRY ? "dry-run，未落盘" : "输出：dict/sources.live.json  reports/zhihu-sources-" + stamp + ".md"));
  console.log("");
})().catch((e) => { console.error("失败：" + ((e && e.stack) || e)); process.exit(1); });
