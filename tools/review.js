/* =========================================================================
   知味 ZhiWei · 人工审查通道（命令行版）
   读 data/review-queue.json，做「通过 / 驳回 / 延后」裁决，写回 + 留审计。

   跑法：
     node tools/review.js list                 # 看全部待审
     node tools/review.js list --level high    # 只看高危
     node tools/review.js list --type source   # 只看溯源问题
     node tools/review.js show src-s1          # 看某一条的完整信息
     node tools/review.js approve src-s1 --by 乐子 --note "已换真原帖"
     node tools/review.js reject  wl-1  --by 乐子 --note "丹参确属药材，该方下架"
     node tools/review.js defer   dup-3 --by 月亮骑士 --note "等顾问回来再看"
     node tools/review.js stats
   ========================================================================= */
"use strict";

const path = require("path");
const store = require("../lib/store");

const ROOT = path.resolve(__dirname, "..");
const QUEUE = path.join(ROOT, "data", "review-queue.json");
const AUDIT = path.join(ROOT, "data", "audit.jsonl");

const argv = process.argv.slice(2);
const cmd = (argv[0] || "list").toLowerCase();

function flag(name, def) {
  const i = argv.indexOf("--" + name);
  return i > -1 ? (argv[i + 1] || true) : def;
}
const TYPE_MAP = { source: "溯源", duplicate: "重复", whitelist: "药食同源", root_cause: "根因", check: "逐条抽检", ai_review: "AI复核" };
const LEVEL_MAP = { high: "高", mid: "中", low: "低" };
const STATUS_MAP = { pending: "待审", approved: "已通过", rejected: "已驳回", deferred: "已延后" };

const doc = store.readJson(QUEUE, null);
if (!doc) {
  console.error("\n  找不到 data/review-queue.json。\n  先跑一次巡检： node jobs/daily.js\n");
  process.exit(1);
}
const items = doc.items || [];

/* ------------------------------------------------------------------ list */
function list() {
  const type = flag("type");
  const level = flag("level");
  const all = argv.indexOf("--all") !== -1;

  let rows = items.slice();
  if (!all) rows = rows.filter((q) => q.status === "pending");
  if (type) rows = rows.filter((q) => q.type === type);
  if (level) rows = rows.filter((q) => q.level === level);

  console.log("");
  console.log("  审查队列  " + (doc.generated_at || "").slice(0, 16).replace("T", " "));
  console.log("  共 " + items.length + " 条，待审 " + items.filter((q) => q.status === "pending").length + " 条" +
    (type || level ? "；当前筛选后 " + rows.length + " 条" : ""));
  console.log("");

  if (!rows.length) {
    console.log("  （没有符合条件的条目）");
    console.log("");
    return;
  }

  const w = { qid: 14, level: 4, type: 10, title: 34 };
  console.log("  " + "qid".padEnd(w.qid) + "级别 ".padEnd(w.level + 1) + "类型".padEnd(w.type) + "标题".padEnd(w.title) + "状态");
  console.log("  " + "-".repeat(84));
  rows.forEach((q) => {
    const title = String(q.title || "").length > w.title - 2
      ? String(q.title).slice(0, w.title - 3) + "…"
      : String(q.title || "");
    console.log("  " + String(q.qid).padEnd(w.qid) +
      (LEVEL_MAP[q.level] || q.level || "-").padEnd(w.level + 1) +
      (TYPE_MAP[q.type] || q.type || "-").padEnd(w.type) +
      title.padEnd(w.title) +
      (STATUS_MAP[q.status] || q.status || ""));
  });
  console.log("");
  console.log("  看详情： node tools/review.js show <qid>");
  console.log("  做裁决： node tools/review.js approve|reject|defer <qid> --by 姓名 --note \"理由\"");
  console.log("");
}

/* ------------------------------------------------------------------ show */
function show(qid) {
  const q = items.filter((x) => x.qid === qid)[0];
  if (!q) { console.error("  没有 " + qid + " 这条。"); process.exit(1); }

  console.log("");
  console.log("  " + q.qid + " ｜ " + (TYPE_MAP[q.type] || q.type) + " ｜ 风险 " + (LEVEL_MAP[q.level] || q.level));
  console.log("  " + "-".repeat(70));
  console.log("  标题：" + q.title);
  console.log("  说明：" + q.detail);
  console.log("  建议：" + q.action_suggest);
  console.log("  状态：" + (STATUS_MAP[q.status] || q.status));
  if (q.decided_by) console.log("  裁决：由 " + q.decided_by + " 于 " + q.decided_at + " —— " + (q.note || "（无备注）"));

  const refs = q.refs || [];
  if (refs.length) {
    console.log("");
    console.log("  涉及 " + refs.length + " 项：");
    refs.slice(0, 20).forEach((r) => {
      const parts = [];
      if (r.id) parts.push(r.id);
      if (r.title) parts.push(r.title);
      if (r.symptom) parts.push("@" + r.symptom);
      if (r.state) parts.push("[" + r.state + "]");
      console.log("    · " + parts.join("  "));
    });
    if (refs.length > 20) console.log("    … 还有 " + (refs.length - 20) + " 项");
  }
  console.log("");
}

/* ------------------------------------------------------------------ 裁决 */
function decide(status) {
  const qid = argv[1];
  const by = flag("by");
  const note = flag("note", "");

  if (!qid) { console.error("  用法： node tools/review.js " + cmd + " <qid> --by 姓名 [--note \"理由\"]"); process.exit(1); }
  if (!by) {
    console.error("\n  必须署名： --by 你的名字\n  原因：审核记录要能追到人，这是「人工抽检」的全部意义。\n");
    process.exit(1);
  }

  const q = items.filter((x) => x.qid === qid)[0];
  if (!q) { console.error("  没有 " + qid + " 这条。"); process.exit(1); }
  if (q.status !== "pending" && argv.indexOf("--force") === -1) {
    console.error("  " + qid + " 已经是「" + (STATUS_MAP[q.status] || q.status) + "」，要改请加 --force");
    process.exit(1);
  }

  q.status = status;
  q.decided_by = String(by);
  q.decided_at = new Date().toISOString();
  q.note = note ? String(note) : "";

  doc.counts = doc.counts || {};
  doc.counts.pending = items.filter((x) => x.status === "pending").length;

  store.snapshot(path.join(ROOT, "data", "snapshots"), "review-queue", doc);
  store.writeJson(QUEUE, doc);
  store.appendAudit(AUDIT, {
    job: "review",
    qid,
    decision: status,
    by: String(by),
    note: String(note || ""),
    title: q.title
  });

  console.log("");
  console.log("  ✓ " + qid + " → " + (STATUS_MAP[status] || status) + "（" + by + "）");
  if (note) console.log("    理由：" + note);
  console.log("    剩余待审：" + doc.counts.pending + " 条");
  console.log("    已写入 data/audit.jsonl");
  console.log("");
}

/* ------------------------------------------------------------------ stats */
function stats() {
  const byType = {}, byLevel = {}, byStatus = {};
  items.forEach((q) => {
    byType[q.type] = (byType[q.type] || 0) + 1;
    byLevel[q.level] = (byLevel[q.level] || 0) + 1;
    byStatus[q.status] = (byStatus[q.status] || 0) + 1;
  });

  console.log("");
  console.log("  审查看板");
  console.log("  " + "-".repeat(50));
  console.log("  生成时间：" + (doc.generated_at || "-").slice(0, 16).replace("T", " "));
  console.log("");
  console.log("  按类型：");
  Object.keys(byType).forEach((k) => console.log("    " + (TYPE_MAP[k] || k).padEnd(8) + byType[k]));
  console.log("  按风险：");
  Object.keys(byLevel).forEach((k) => console.log("    " + (LEVEL_MAP[k] || k).padEnd(8) + byLevel[k]));
  console.log("  按状态：");
  Object.keys(byStatus).forEach((k) => console.log("    " + (STATUS_MAP[k] || k).padEnd(8) + byStatus[k]));
  console.log("");
  const p = byStatus.pending || 0;
  const done = items.length - p;
  console.log("  完成度：" + (items.length ? Math.round((done / items.length) * 100) : 0) + "%（" + done + "/" + items.length + "）");
  console.log("");
}

/* ------------------------------------------------------------------ main */
if (cmd === "list" || cmd === "ls") list();
else if (cmd === "show") show(argv[1]);
else if (cmd === "approve") decide("approved");
else if (cmd === "reject") decide("rejected");
else if (cmd === "defer") decide("deferred");
else if (cmd === "stats") stats();
else {
  console.log("\n  可用命令：list | show <qid> | approve <qid> | reject <qid> | defer <qid> | stats");
  console.log("  所有裁决都要 --by 姓名。\n");
}
