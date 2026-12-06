/* =========================================================================
   知味 ZhiWei · 中英文案一致性检查
   ------------------------------------------------------------------
   抓的是什么：英文界面里蹦出 rank_entry 这种「没翻译的 key」。
   原因永远是：中文词典加了新条目，英文词典忘了加。

   做法：把 index.html 里所有 data-i18n* 的 key 抽出来，
        跟 app.js 里的 I18N.zh / I18N.en 对比，缺的列出来。

   跑法： node tools/i18n-check.js
   ========================================================================= */
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const DEMO = path.join(ROOT, "zhiwei-demo");

/* ------------------------------------------------------------------ 最小 DOM */
function makeEl() {
  const el = {
    style: {}, dataset: {}, hidden: false, textContent: "", innerHTML: "", value: "",
    classList: { add() { }, remove() { }, toggle() { }, contains() { return false; } },
    appendChild() { }, insertBefore() { }, addEventListener() { }, setAttribute() { }, getAttribute() { return null; },
    querySelector: () => makeEl(), querySelectorAll: () => [], closest: () => null,
    focus() { }, scrollIntoView() { }
  };
  return el;
}
const document = {
  body: makeEl(), documentElement: makeEl(),
  createElement: makeEl, getElementById: makeEl, querySelector: makeEl, querySelectorAll: () => [],
  addEventListener() { }
};
const sandbox = {
  console, document,
  localStorage: { _d: {}, getItem(k) { return this._d[k] || null; }, setItem(k, v) { this._d[k] = v; } },
  fetch: () => Promise.resolve({ json: () => Promise.resolve({ ok: true, likes: {}, comments: {}, shares: {} }) }),
  setTimeout: () => 0, clearTimeout() { }, setInterval: () => 0, clearInterval() { },
  AbortSignal: { timeout: () => null },
  navigator: { language: "zh-CN" }, URLSearchParams,
  location: { protocol: "http:", href: "http://x/index.html", search: "", hash: "" },
  requestAnimationFrame: () => 0, scrollTo() { }, print() { }
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
sandbox.addEventListener = () => { };
sandbox.matchMedia = () => ({ matches: false, addEventListener() { } });
const ctx = vm.createContext(sandbox);

["data.js", "data-prod.js", "lexicon.js", "app.js"].forEach((f) => {
  try { vm.runInContext(fs.readFileSync(path.join(DEMO, "assets", f), "utf8"), ctx, { filename: f }); }
  catch (e) { console.error("加载 " + f + " 失败：" + e.message); process.exit(1); }
});

const DBG = sandbox.window.__ZW_DEBUG__;
if (!DBG || !DBG.i18n) { console.error("拿不到 I18N（app.js 里 __ZW_DEBUG__ 需要暴露 i18n）"); process.exit(1); }
const I18N = DBG.i18n;

/* ------------------------------------------------------------------ 收集 key */
const html = fs.readFileSync(path.join(DEMO, "index.html"), "utf8");
const keys = new Set();
const attrs = ["data-i18n", "data-i18n-html", "data-i18n-placeholder"];
attrs.forEach((a) => {
  const re = new RegExp(a + '="([^"]+)"', "g");
  let m;
  while ((m = re.exec(html))) keys.add(m[1]);
});
/* app.js 里动态引用的 key（t("xxx") 形式） */
const appSrc = fs.readFileSync(path.join(DEMO, "assets", "app.js"), "utf8");
let mm;
const tRe = /\bt\("([a-z0-9_]+)"\)/g;
while ((mm = tRe.exec(appSrc))) keys.add(mm[1]);

const zh = I18N.zh || {};
const en = I18N.en || {};
const missingZh = [], missingEn = [], sameAsZh = [];

Array.from(keys).sort().forEach((k) => {
  const inZh = zh[k] !== undefined;
  const inEn = en[k] !== undefined;
  if (!inZh && !inEn) { missingZh.push(k); return; }
  if (inZh && !inEn) { missingEn.push(k); return; }
  if (!inZh && inEn) { missingZh.push(k); return; }
  /* 中英完全一样 → 很可能是复制粘贴忘改 */
  if (String(zh[k]) === String(en[k]) && String(zh[k]).length > 3) sameAsZh.push(k);
});

console.log("");
console.log("  中英文案一致性检查");
console.log("");
console.log("  页面/脚本引用的 key：" + keys.size + " 个（中文词典 " + Object.keys(zh).length + " / 英文词典 " + Object.keys(en).length + "）");
console.log("");
if (missingEn.length) {
  console.log("  ✗ 英文缺 " + missingEn.length + " 条（英文界面会显示成 key）：");
  missingEn.forEach((k) => console.log("      " + k + "  ← 中文：" + String(zh[k]).slice(0, 60)));
} else {
  console.log("  ✓ 英文词典不缺条目");
}
if (missingZh.length) {
  console.log("");
  console.log("  ✗ 中文缺 " + missingZh.length + " 条：");
  missingZh.forEach((k) => console.log("      " + k));
}
if (sameAsZh.length) {
  console.log("");
  console.log("  ⚠ 中英完全一样 " + sameAsZh.length + " 条（确认不是漏翻）：");
  sameAsZh.forEach((k) => console.log("      " + k + " → " + String(zh[k]).slice(0, 50)));
}

const bad = missingEn.length + missingZh.length;
console.log("");
console.log(bad ? "  ✗ 有 " + bad + " 条需要补" : "  ✓ 通过");
console.log("");
process.exit(bad ? 1 : 0);
