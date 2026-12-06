/* =========================================================================
   数据层：生产库优先，没有就退回候选区
   ------------------------------------------------------------------
   分工：
     dict/*.json                 候选区（staging）—— AI 产出的原始结构化结果，可能未审
     dict/production/*.json      生产库（production）—— 只由 tools/promote.js 写入，人签过字
   前台永远先问生产库；生产库没有这个文件，才退回候选区，并且要在界面上说明白。
   ========================================================================= */
"use strict";

const fs = require("fs");
const path = require("path");

function tryRead(p) {
  try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch (e) { return null; }
}

function nonEmpty(d) {
  if (!d) return false;
  if (Array.isArray(d)) return d.length > 0;
  if (Array.isArray(d.items)) return d.items.length > 0;
  if (Array.isArray(d.legacy)) return d.legacy.length > 0;
  return Object.keys(d).length > 0;
}

/**
 * @param {string} root 项目根
 * @param {string} name 不带扩展名的文件名，如 "plans"
 * @returns {{data:any, layer:"production"|"staging"|"missing", file:string|null}}
 */
function resolve(root, name) {
  const prod = path.join(root, "dict", "production", name + ".json");
  const stag = path.join(root, "dict", name + ".json");

  const p = tryRead(prod);
  if (nonEmpty(p)) return { data: p, layer: "production", file: prod };

  const s = tryRead(stag);
  if (nonEmpty(s)) return { data: s, layer: "staging", file: stag };

  return { data: null, layer: "missing", file: null };
}

/** 一次性取一组，并给出「整体处于哪一层」 */
function resolveAll(root, names) {
  const out = { data: {}, layers: {} };
  names.forEach((n) => {
    const r = resolve(root, n);
    out.data[n] = r.data;
    out.layers[n] = r.layer;
  });
  const ls = Object.keys(out.layers).map((k) => out.layers[k]);
  out.layer = ls.every((x) => x === "production") ? "production"
    : (ls.every((x) => x === "missing") ? "missing" : "staging");
  out.mixed = new Set(ls).size > 1;
  return out;
}

module.exports = { resolve, resolveAll, nonEmpty };
