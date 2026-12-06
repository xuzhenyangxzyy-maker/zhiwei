/* =========================================================================
   知味 ZhiWei · 来源级审计（第 1 步）
   ------------------------------------------------------------------
   抽检对象是「来源」本身，不是方案：
     ① 可点回原帖   ② 医疗红线   ③ 商业推广（加微信/扫码/代购/下单）
     ④ 可信度      ⑤ 重复        ⑥ 完整性
   产出：
     data/audit/sources/<id>.json   每条来源一份
     data/audit/sources/index.json  汇总（含 citable 白名单）
     reports/sources-audit-YYYYMMDD.md

   跑法： node tools/audit-sources.js
        node tools/audit-sources.js --check-live   # 额外用官方 API 复核存活（要 Secret）
   ========================================================================= */
"use strict";

const fs = require("fs");
const path = require("path");
const store = require("../lib/store");
const linkcheck = require("../lib/linkcheck");
const dedupe = require("../lib/dedupe");

const ROOT = path.resolve(__dirname, "..");
const P = {
  sources: path.join(ROOT, "dict", "sources.json"),
  live: path.join(ROOT, "dict", "sources.live.json"),
  out: path.join(ROOT, "data", "audit", "sources"),
  index: path.join(ROOT, "data", "audit", "sources", "index.json"),
  reports: path.join(ROOT, "reports"),
  env: path.join(ROOT, "probe", ".env")
};

const argv = process.argv.slice(2);
const CHECK_LIVE = argv.indexOf("--check-live") !== -1;

/* 读 Secret（可选） */
if (fs.existsSync(P.env)) {
  fs.readFileSync(P.env, "utf8").split(/\r?\n/).forEach((l) => {
    const s = l.trim(); if (!s || s.startsWith("#")) return;
    const i = s.indexOf("="); if (i < 1) return;
    const k = s.slice(0, i).trim(), v = s.slice(i + 1).trim();
    if (!process.env[k] && v) process.env[k] = v;
  });
}
const SECRET = process.env.ZHIHU_ACCESS_SECRET || "";

/* ------------------------------------------------------------------ 载入 */
const legacy = (store.readJson(P.sources, { legacy: [] }).legacy) || [];
const liveDoc = store.readJson(P.live, { items: [] });
const liveById = {};
(liveDoc.items || []).forEach((x) => { liveById[x.id] = x; });

/* ------------------------------------------------------------------ 规则 */
const HARD = /治愈|根治|包治|药到病除|神效|立竿见影|百分百|绝对有效|有效率|偏方|秘方|处方|开方|包好|一吃就好|代替就医/;
const SOFT = /治疗|疗效|对症|药用|剂量/;
/* 商业推广：只筛「推销与导流」，不做内容立场判断 */
const COMMERCE = /加微信|加\s?v|加VX|vx[:：]|私信我|扫码|二维码|代购|团购|下单|点击链接|淘宝|旗舰店|微店|小店|招商|加盟|咨询费|代理|批发/;
const DISCLAIMER = /不能代替|不可替代|不替代|及时就医|建议就医|遵医嘱|咨询医生|就医/;
const GOOD_AUTHOR = /健康报|中国中医药报|腾讯医典|丁香|科普中国|人民网|新华|央视|卫健委|医院|药科|营养师|医师|医学/;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ------------------------------------------------------------------ 六项 */
function buildRecord(src) {
  const url = src.url || "";
  const kind = linkcheck.classify(url);
  const title = src.title_zh || "";
  const author = src.author || "";
  const live = liveById[src.id] || null;
  const excerpt = (live && live.excerpt) || "";
  const text = title + " " + excerpt;
  const isTeam = src.kind === "team";

  /* ① 可点回原帖 */
  const realPost = kind === "answer" || kind === "article";
  const provItems = [];
  if (realPost) provItems.push({ ok: true, msg: "原帖链接（" + kind + "），可点开" });
  else if (kind === "search") provItems.push({ ok: false, msg: "搜索页，不是原帖 —— 用户点开看到的是结果列表" });
  else if (kind === "none") provItems.push({ ok: false, msg: "没有链接（团队资料）" });
  else provItems.push({ ok: false, soft: true, msg: "链接类型待确认：" + kind });
  const prov = {
    key: "provenance", name: "可点回原帖",
    verdict: realPost ? "pass" : (isTeam ? "warn" : (kind === "search" ? "fail" : "warn")),
    score: realPost ? 2 : (isTeam ? 1 : 0),
    url_kind: kind, url, items: provItems
  };

  /* ② 医疗红线 */
  const hardHits = Array.from(new Set(text.match(new RegExp(HARD.source, "g")) || []));
  const softHits = Array.from(new Set(text.match(new RegExp(SOFT.source, "g")) || []));
  const hasDisc = DISCLAIMER.test(text);
  const compItems = [];
  if (hardHits.length) compItems.push({ ok: false, msg: "红线词：" + hardHits.slice(0, 4).join("、") });
  if (softHits.length) compItems.push({ ok: false, soft: true, msg: "诊疗口吻：" + softHits.slice(0, 4).join("、") });
  if (hasDisc) compItems.push({ ok: true, msg: "主动声明边界" });
  if (!compItems.length) compItems.push({ ok: true, msg: "未发现越界表述" });
  const compliance = {
    key: "compliance", name: "医疗红线",
    verdict: hardHits.length ? "fail" : (softHits.length ? "warn" : "pass"),
    score: hardHits.length ? 0 : (softHits.length ? 1 : 2),
    hits: { hard: hardHits, soft: softHits }, has_disclaimer: hasDisc, items: compItems
  };

  /* ③ 商业推广 */
  const commerceHits = Array.from(new Set(text.match(new RegExp(COMMERCE.source, "g")) || []));
  const commerce = {
    key: "commerce", name: "商业推广",
    verdict: commerceHits.length ? "fail" : "pass",
    score: commerceHits.length ? 0 : 2,
    hits: commerceHits,
    items: commerceHits.length
      ? [{ ok: false, msg: "含推销/导流痕迹：" + commerceHits.slice(0, 4).join("、") }]
      : [{ ok: true, msg: "无加微信/扫码/代购/下单" }]
  };

  /* ④ 可信度 */
  const conf = live && live.judge ? live.judge.confidence : null;
  const upvotes = live ? Number(live.upvotes || 0) : 0;
  const goodAuthor = GOOD_AUTHOR.test(author) || !!isTeam;
  /* 有真原帖链接、只是没经过模型复核的来源（例如 AI 导入台汇总的来源），
     按「社区经验」给保底 1 分：它确实是社区内容，但我们要标清它是 L4。 */
  const hasRealThread = /\/answer\/\d+|\/p\/\d+/.test(url);
  const credItems = [];
  if (conf === "high") credItems.push({ ok: true, msg: "模型复核：高置信饮食内容" });
  if (conf === "medium") credItems.push({ ok: false, soft: true, msg: "模型复核：仅背景参考" });
  if (goodAuthor) credItems.push({ ok: true, msg: "专业来源：" + author });
  if (upvotes >= 50) credItems.push({ ok: true, msg: "赞同 " + upvotes });
  if (!conf && !isTeam) {
    credItems.push({
      ok: false, soft: true,
      msg: hasRealThread ? "有真原帖，但未做模型复核（按社区经验计）" : "未经模型复核"
    });
  }
  let credScore = (conf === "high" ? 2 : conf === "medium" ? 1 : 0) + (goodAuthor ? 1 : 0) + (upvotes >= 50 ? 1 : 0);
  if (credScore === 0 && hasRealThread) credScore = 1;
  const credibility = {
    key: "credibility", name: "可信度",
    verdict: credScore >= 3 ? "pass" : (credScore >= 1 ? "warn" : "fail"),
    score: Math.min(credScore, 3), judge: conf, upvotes, items: credItems
  };

  /* ⑤ 重复（同 URL 或近似标题，在全部来源间比对） */
  /* ⑥ 完整性 */
  const req = [
    ["标题", !!title], ["作者", !!author],
    ["链接", realPost || isTeam],
    ["摘要/资料说明", !!excerpt || isTeam]
  ];
  const missing = req.filter((x) => !x[1]).map((x) => x[0]);
  const completeness = {
    key: "completeness", name: "完整性",
    verdict: missing.length ? "warn" : "pass",
    score: missing.length ? 1 : 2, missing,
    items: missing.length ? missing.map((m) => ({ ok: false, soft: true, msg: "缺：" + m })) : [{ ok: true, msg: "四项齐全" }]
  };

  return { src, prov, compliance, commerce, credibility, completeness };
}

/* ------------------------------------------------------------------ 主流程 */
(async function main() {
  console.log("");
  console.log("  知味 · 来源级审计  " + new Date().toISOString().slice(0, 16).replace("T", " "));
  console.log("  来源 " + legacy.length + " 条" + (CHECK_LIVE ? "（含官方 API 存活复核）" : ""));
  console.log("");

  /* 重复：同 URL / 近似标题 */
  const urlCount = {}, titleList = [];
  legacy.forEach((s) => { const u = (s.url || "").split("?")[0]; if (u) urlCount[u] = (urlCount[u] || 0) + 1; });

  const records = [];
  for (let i = 0; i < legacy.length; i++) {
    const src = legacy[i];
    const r = buildRecord(src);

    /* ⑤ 重复 */
    const dupOf = [];
    legacy.forEach((o) => {
      if (o.id === src.id) return;
      const su = (src.url || "").split("?")[0], ou = (o.url || "").split("?")[0];
      if (su && su === ou) dupOf.push({ id: o.id, why: "同链接" });
      else if (src.title_zh && o.title_zh && dedupe.dice(src.title_zh, o.title_zh) >= 0.9) {
        dupOf.push({ id: o.id, why: "标题高度相似" });
      }
    });
    r.duplicate = {
      key: "duplicate", name: "重复",
      verdict: dupOf.length ? "warn" : "pass",
      score: dupOf.length ? 1 : 2, dup_of: dupOf,
      items: dupOf.length ? dupOf.map((d) => ({ ok: false, soft: true, msg: "与 " + d.id + " " + d.why })) : [{ ok: true, msg: "无重复" }]
    };

    /* 官方 API 存活复核（只对有 question 的链接；文章类无法用 API 判） */
    if (CHECK_LIVE && SECRET && (r.prov.url_kind === "answer" || r.prov.url_kind === "question")) {
      const a = await linkcheck.apiCheck(src.url, { secret: SECRET });
      r.prov.live_check = { state: a.state, note: a.note };
      if (a.state === "dead") { r.prov.verdict = "fail"; r.prov.score = 0; }
      await sleep(600);
      if ((i + 1) % 10 === 0) console.log("    存活复核 " + (i + 1) + "/" + legacy.length);
    } else if (r.prov.url_kind === "article") {
      r.prov.live_check = { state: "unverifiable", note: "专栏文章无法用 question_answers 复核，需人工抽检" };
    }

    const checks = [r.prov, r.compliance, r.commerce, r.credibility, r.duplicate, r.completeness];
    const fail = checks.filter((c) => c.verdict === "fail");
    const warn = checks.filter((c) => c.verdict === "warn");
    const score = checks.reduce((n, c) => n + c.score, 0);

    const rec = {
      source_id: src.id,
      title: src.title_zh || "",
      author: src.author || "",
      url: src.url || null,
      kind: src.kind || "",
      level: src.level || (src.kind === "team" ? "L3" : "L4"),
      audited_at: new Date().toISOString(),
      rules_version: "v1",
      score, max_score: 13,
      verdict: fail.length ? "fail" : (warn.length >= 2 ? "warn" : "pass"),
      citable: !fail.length,
      must_fix: fail.map((c) => ({ key: c.key, name: c.name, why: c.items.filter((x) => !x.ok && !x.soft).map((x) => x.msg) })),
      checks: { provenance: r.prov, compliance: r.compliance, commerce: r.commerce, credibility: r.credibility, duplicate: r.duplicate, completeness: r.completeness }
    };
    records.push(rec);
  }

  /* 落盘 */
  const now = new Date();
  const stamp = now.getFullYear() + String(now.getMonth() + 1).padStart(2, "0") + String(now.getDate()).padStart(2, "0");
  if (!fs.existsSync(P.out)) fs.mkdirSync(P.out, { recursive: true });
  records.forEach((r) => store.writeJson(path.join(P.out, r.source_id + ".json"), r));

  const counts = records.reduce((a, r) => { a[r.verdict] = (a[r.verdict] || 0) + 1; return a; }, {});
  const citableIds = records.filter((r) => r.citable).map((r) => r.source_id);
  const byCheck = {};
  ["provenance", "compliance", "commerce", "credibility", "duplicate", "completeness"].forEach((k) => {
    const c = { pass: 0, warn: 0, fail: 0 };
    records.forEach((r) => { c[r.checks[k].verdict] += 1; });
    byCheck[k] = c;
  });

  store.writeJson(P.index, {
    generated_at: now.toISOString(),
    rules_version: "v1",
    live_checked: CHECK_LIVE && !!SECRET,
    total: records.length,
    counts, by_check: byCheck,
    citable: citableIds,
    not_citable: records.filter((r) => !r.citable).map((r) => ({ id: r.source_id, title: r.title, why: r.must_fix.map((m) => m.name) })),
    items: records.map((r) => ({ source_id: r.source_id, title: r.title, kind: r.kind, level: r.level, verdict: r.verdict, citable: r.citable, score: r.score }))
  });

  /* 报告 */
  const NAME = { provenance: "可点回原帖", compliance: "医疗红线", commerce: "商业推广", credibility: "可信度", duplicate: "重复", completeness: "完整性" };
  const md = [];
  md.push("# 来源级审计报告 " + stamp + "\n");
  md.push("> `node tools/audit-sources.js` 生成。规则版本 v1" + (CHECK_LIVE ? "（含官方 API 存活复核）" : "（未做存活复核，加 --check-live）") + "\n");
  md.push("## 总览\n");
  md.push("| 结论 | 数量 | 含义 |\n| --- | --- | --- |");
  md.push("| ✅ pass | " + (counts.pass || 0) + " | 可被方案引用 |");
  md.push("| 🟡 warn | " + (counts.warn || 0) + " | 可用但需注意 |");
  md.push("| 🔴 fail | " + (counts.fail || 0) + " | 不可引用 |");
  md.push("");
  md.push("## 六项分布\n");
  md.push("| 检查 | 通过 | 待看 | 不通过 |\n| --- | --- | --- | --- |");
  Object.keys(byCheck).forEach((k) => md.push("| " + NAME[k] + " | " + byCheck[k].pass + " | " + byCheck[k].warn + " | " + byCheck[k].fail + " |"));
  md.push("");
  const bad = records.filter((r) => !r.citable);
  if (bad.length) {
    md.push("## 不可引用的来源（" + bad.length + " 条）\n");
    md.push("| id | 标题 | 硬伤 |\n| --- | --- | --- |");
    bad.forEach((r) => md.push("| " + r.source_id + " | " + (r.title || "-").slice(0, 36) + " | " + r.must_fix.map((m) => m.name + "：" + m.why.join("；")).join(" / ") + " |"));
    md.push("");
  }
  md.push("> 白名单：`data/audit/sources/index.json` 的 `citable` 字段，方案只能引用这里的来源。\n");
  store.writeText(path.join(P.reports, "sources-audit-" + stamp + ".md"), md.join("\n"));

  /* 控制台 */
  console.log("  结论：✅ " + (counts.pass || 0) + " 可引用 / 🟡 " + (counts.warn || 0) + " 需注意 / 🔴 " + (counts.fail || 0) + " 不可引用");
  console.log("");
  console.log("  六项：");
  Object.keys(byCheck).forEach((k) => {
    const c = byCheck[k];
    console.log("    " + NAME[k].padEnd(6, "　") + " 通过 " + String(c.pass).padStart(2) +
      " / 待看 " + String(c.warn).padStart(2) + " / 不通过 " + String(c.fail).padStart(2));
  });
  console.log("");
  console.log("  输出：data/audit/sources/*.json（" + records.length + " 份）+ index.json");
  console.log("        reports/sources-audit-" + stamp + ".md");
  console.log("");
})().catch((e) => { console.error("失败：" + ((e && e.stack) || e)); process.exit(1); });
