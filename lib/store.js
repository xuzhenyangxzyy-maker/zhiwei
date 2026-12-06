/* 数据读写：原子写 + 快照，避免定时任务写坏文件 */
"use strict";
const fs = require("fs");
const path = require("path");

function ensureDir(d) { if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true }); return d; }

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { return fallback; }
}

/* 先写 .tmp 再 rename：中途断电也不会留下半个文件 */
function writeJson(file, obj) {
  ensureDir(path.dirname(file));
  const tmp = file + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 2) + "\n", "utf8");
  fs.renameSync(tmp, file);
  return file;
}

function writeText(file, text) {
  ensureDir(path.dirname(file));
  const tmp = file + ".tmp";
  fs.writeFileSync(tmp, text, "utf8");
  fs.renameSync(tmp, file);
  return file;
}

/* 审计日志：一行一条 JSON，只追加不改写 */
function appendAudit(file, entry) {
  ensureDir(path.dirname(file));
  fs.appendFileSync(file, JSON.stringify(Object.assign({ at: new Date().toISOString() }, entry)) + "\n", "utf8");
}

/* 快照：变更前留一份，出问题能回滚 */
function snapshot(dir, name, obj) {
  ensureDir(dir);
  const d = new Date();
  const stamp = d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + "-" +
    pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds());
  const f = path.join(dir, stamp + "-" + name + ".json");
  writeJson(f, obj);
  return f;
}
const pad = (n) => (n < 10 ? "0" : "") + n;

module.exports = { ensureDir, readJson, writeJson, writeText, appendAudit, snapshot };
