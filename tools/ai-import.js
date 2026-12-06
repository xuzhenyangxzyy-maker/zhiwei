/* =========================================================================
   知味 ZhiWei · AI 导入台（命令行版）
   ------------------------------------------------------------------
   一条命令：知乎检索 → 直答抽取 → 结构化候选 → 落进 dict/imports
   之后必须走 tools/pipeline.js 抽检 + 签字，才会进生产库。

   跑法：
     node tools/ai-import.js --topic 便秘
     node tools/ai-import.js --topic 咳嗽有痰 --query "咳嗽 食疗"
     node tools/ai-import.js --topic 胃口差 --text "粘贴一段素材"
     node tools/ai-import.js --topic 便秘 --dry-run      # 只看抽取结果，不落盘
   ========================================================================= */
"use strict";

const fs = require("fs");
const path = require("path");
const store = require("../lib/store");
const extract = require("../lib/extract");

const ROOT = path.resolve(__dirname, "..");
const P = {
  env: path.join(ROOT, "probe", ".env"),
  imports: path.join(ROOT, "dict", "imports"),
  reports: path.join(ROOT, "reports")
};

/* 读 Secret */
if (fs.existsSync(P.env)) {
  fs.readFileSync(P.env, "utf8").split(/\r?\n/).forEach((l) => {
    const s = l.trim(); if (!s || s.startsWith("#")) return;
    const i = s.indexOf("="); if (i < 1) return;
    const k = s.slice(0, i).trim(), v = s.slice(i + 1).trim();
    if (!process.env[k] && v) process.env[k] = v;
  });
}
const SECRET = process.env.ZHIHU_ACCESS_SECRET || "";

const argv = process.argv.slice(2);
const flag = (n, d) => { const i = argv.indexOf("--" + n); return i > -1 ? (argv[i + 1] || true) : d; };
const TOPIC = flag("topic", "");
const QUERY = flag("query", "");
const TEXT = flag("text", "");
const DRY = argv.indexOf("--dry-run") !== -1;
const MODEL = flag("model", process.env.ZHIDA_MODEL || "zhida-fast-1p5");

(async function main() {
  console.log("");
  console.log("  知味 · AI 导入台");
  console.log("");

  if (!TOPIC) {
    console.error("  用法： node tools/ai-import.js --topic 便秘 [--query \"便秘 食疗\"] [--text \"素材\"]");
    console.error("");
    process.exit(1);
  }
  if (!SECRET) {
    console.error("  没有 ZHIHU_ACCESS_SECRET，先按 docs/知乎接入操作手册.md 配好 probe/.env");
    console.error("");
    process.exit(1);
  }

  console.log("  主题：" + TOPIC);
  console.log("  " + (TEXT ? "素材：人工粘贴" : "素材：知乎检索 \"" + (QUERY || (TOPIC + " 食疗")) + "\""));
  console.log("  模型：" + MODEL);
  console.log("");

  let r;
  try {
    r = await extract.extract({
      topic: TOPIC,
      query: QUERY || undefined,
      text: TEXT || undefined,
      secret: SECRET,
      model: MODEL,
      count: 5
    });
  } catch (e) {
    console.error("  ✗ 抽取失败：" + ((e && e.message) || e));
    process.exit(1);
  }

  if (!r.ok) {
    console.error("  ✗ 抽取两次都没通过格式校验。最后一次的错误：");
    (r.errors || []).slice(0, 12).forEach((e) => console.error("     " + e));
    if (r.raw) {
      console.error("\n  —— 模型原始输出（前 800 字）——");
      console.error(r.raw.slice(0, 800));
    }
    console.error("");
    console.error("  常见原因：模型漏了英文字段、或用了食材库以外的食材名。");
    console.error("");
    process.exit(1);
  }

  const payload = r.payload;
  const conds = payload.conditions || [];
  const dirs = conds.reduce((n, c) => n + (c.directions || []).length, 0);

  console.log("  ✓ 抽取完成（第 " + r.attempts + " 次通过校验）");
  console.log("    病症 " + conds.length + " 个 / 方向 " + dirs + " 个");
  console.log("    素材 " + (r.material || []).length + " 条，其中真原帖 " +
    (r.material || []).filter((m) => /\/answer\/|\/p\/\d+/.test(m.url)).length + " 条");

  /* 两项复查结果 */
  var TH = { ok: "✓ 原帖仍在", dead: "✗ 原帖已失效", unverified: "? 无法核验", unverifiable: "? 专栏文章无法用接口核验", error: "× 复核失败" };
  console.log("    原帖复查：" + (TH[(r.thread || {}).state] || ("? " + (r.thread || {}).state)) +
    ((r.thread || {}).note ? "（" + r.thread.note.slice(0, 40) + "）" : ""));
  if (r.overlap) {
    console.log("    知识库比对：⚠ 库里已有「" + r.overlap.zh + "」（" +
      (r.overlap.sameName ? "同名" : r.overlap.hits + " 个关键词重合") + "）");
    console.log("       → 入库时会作为**方向追加**到已有证型，不会新建平行类");
  } else {
    console.log("    知识库比对：✓ 库里没有同类，将新建证型");
  }
  console.log("");
  conds.forEach((c) => {
    console.log("  " + c.zh + "（" + c.pattern_zh + "）");
    (c.directions || []).forEach((d) => {
      console.log("    · " + d.title_zh + " — " + (d.items || []).map((i) => i.id).join("、"));
      console.log("      做法 " + (d.steps_zh || []).length + " 步 / 注意 " + (d.cautions_zh || []).length + " 条");
    });
  });
  console.log("");

  if (DRY) {
    console.log("  dry-run：没有落盘。");
    console.log("");
    return;
  }

  const now = new Date();
  const stamp = now.toISOString().replace(/[:.]/g, "-");
  const file = path.join(P.imports, "ai-import-" + stamp + ".json");
  store.writeJson(file, {
    _type: "import-candidate",
    _source: "ai-extract",
    imported_at: now.toISOString(),
    imported_by: "AI 导入台（" + MODEL + "）",
    topic: TOPIC,
    status: "pending_audit",
    note: "AI 从知乎素材抽取的候选草稿。必须跑 tools/pipeline.js 抽检 + 人签字，才会进生产库。",
    material: (r.material || []).map((m) => ({ title: m.title, url: m.url, author: m.author, upvotes: m.upvotes })),
    thread: r.thread || null,
    overlap: r.overlap || null,
    payload: payload
  });

  console.log("  ✓ 已存为候选草稿");
  console.log("    " + path.relative(ROOT, file));
  console.log("");
  console.log("  下一步（必须做，否则不会进前台）：");
  console.log("    node tools/pipeline.js --by \"你的名字\"");
  console.log("");
  console.log("  注意：AI 抽取的内容会被标为 L4「社区经验，未经医学审校」，");
  console.log("        前台依据里会这样显示——这是刻意的，不假装它是医学结论。");
  console.log("");
})().catch((e) => { console.error("失败：" + ((e && e.stack) || e)); process.exit(1); });
