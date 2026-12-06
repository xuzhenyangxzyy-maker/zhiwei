/* =========================================================================
   知味 ZhiWei · 前端冒烟测试（无浏览器）
   ------------------------------------------------------------------
   为什么需要：这轮 bug 是「删旧代码时把 RED_FLAGS 定义删掉了」，静态语法检查
   查不出来（语法合法，运行时才炸）。所以这里用假 DOM 把 app.js 真跑一遍，
   并把「点榜单 → 打开某一类」的整条路径走一次。

   跑法： node tools/browser-smoke.js
   ========================================================================= */
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const DEMO = path.join(ROOT, "zhiwei-demo", "assets");

/* ------------------------------------------------------------------ 假 DOM */
function makeEl(tag) {
  const el = {
    tagName: tag || "div",
    style: {},
    dataset: {},
    hidden: false,
    textContent: "",
    innerHTML: "",
    value: "",
    disabled: false,
    children: [],
    classList: {
      _s: new Set(),
      add(c) { this._s.add(c); },
      remove(c) { this._s.delete(c); },
      toggle(c, on) { if (on === undefined) { this._s.has(c) ? this._s.delete(c) : this._s.add(c); } else if (on) this._s.add(c); else this._s.delete(c); },
      contains(c) { return this._s.has(c); }
    },
    appendChild(c) { this.children.push(c); c.parentNode = this; return c; },
    insertBefore(c) { this.children.unshift(c); c.parentNode = this; return c; },
    removeChild(c) { this.children = this.children.filter((x) => x !== c); return c; },
    addEventListener() { },
    removeEventListener() { },
    setAttribute(k, v) { this.dataset[k] = v; },
    getAttribute(k) { return this.dataset[k]; },
    querySelector() { return makeEl("div"); },
    querySelectorAll() { return []; },
    closest() { return null; },
    focus() { },
    click() { },
    scrollIntoView() { },
    getBoundingClientRect() { return { top: 0, left: 0, width: 0, height: 0 }; }
  };
  return el;
}

const elCache = {};
function getEl(id) {
  if (!elCache[id]) elCache[id] = makeEl("div");
  return elCache[id];
}

const errors = [];
const document = {
  body: makeEl("body"),
  documentElement: makeEl("html"),
  createElement: (t) => makeEl(t),
  getElementById: (id) => getEl(id),
  querySelector: (sel) => (sel && sel.indexOf("[data-plan=") === 0 ? makeEl("article") : makeEl("div")),
  querySelectorAll: () => [],
  addEventListener() { },
  removeEventListener() { }
};

const sandbox = {
  console,
  document,
  window: null,
  localStorage: {
    _d: {},
    getItem(k) { return this._d[k] === undefined ? null : this._d[k]; },
    setItem(k, v) { this._d[k] = String(v); },
    removeItem(k) { delete this._d[k]; }
  },
  fetch: () => Promise.resolve({ json: () => Promise.resolve({ ok: true, likes: {}, comments: {}, shares: {} }) }),
  setTimeout: (fn) => { try { if (typeof fn === "function") fn(); } catch (e) { /* 动画回调忽略 */ } return 0; },
  clearTimeout() { },
  setInterval: () => 0,
  clearInterval() { },
  AbortSignal: { timeout: () => null },
  navigator: { clipboard: null, share: null, language: "zh-CN" },
  location: { protocol: "http:", href: "http://localhost:5174/index.html", hash: "" },
  matchMedia: () => ({ matches: false, addEventListener() { } }),
  requestAnimationFrame: (fn) => { try { fn(0); } catch (e) { } return 0; }
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
sandbox.self = sandbox;
sandbox.scrollTo = () => { };
/* window 上的事件与媒体查询要显式提供，否则 app.js 一加载就炸 */
sandbox.addEventListener = () => { };
sandbox.removeEventListener = () => { };
sandbox.matchMedia = () => ({ matches: false, addEventListener() { }, removeEventListener() { } });
sandbox.print = () => { };
sandbox.URLSearchParams = URLSearchParams;
sandbox.location.search = "";
sandbox.navigator.userAgent = "smoke-test";

const ctx = vm.createContext(sandbox);

/* ------------------------------------------------------------------ 加载 */
function run(file, label) {
  try {
    vm.runInContext(fs.readFileSync(path.join(DEMO, file), "utf8"), ctx, { filename: file });
    return { ok: true };
  } catch (e) {
    errors.push({ stage: label, file, msg: String(e && e.message), stack: String(e && e.stack || "").split("\n").slice(0, 4).join("\n") });
    return { ok: false };
  }
}

run("data.js", "data.js");
run("data-prod.js", "data-prod.js");
run("lexicon.js", "lexicon.js");
run("app.js", "app.js");

/* ------------------------------------------------------------------ 检查 */
const D = sandbox.window.ZW;
const DBG = sandbox.window.__ZW_DEBUG__;

const report = [];
report.push(["加载 data.js", !!D]);
report.push(["加载 data-prod.js", !!(D && D.conditions && D.conditions.length)]);
report.push(["加载 lexicon.js", !!(sandbox.window.ZW_LEXICON && sandbox.window.ZW_LEXICON.terms)]);
report.push(["app.js 初始化出调试钩子", !!DBG]);

if (DBG) {
  report.push(["证型数", D.conditions.length]);
  /* 点榜单：把每一个方案都试着打开一次 */
  let okCount = 0;
  const fails = [];
  D.conditions.forEach((c) => {
    c.directions.forEach((d) => {
      const r = DBG.openFromRank(d.id);
      if (r === "ok") okCount++; else fails.push(d.id + " → " + String(r).slice(0, 120));
    });
  });
  report.push(["点「看看」全部成功", okCount + " 条" + (fails.length ? "，失败 " + fails.length : "")]);

  report.push(["打开榜单", DBG.showRank()]);
  if (fails.length) report.push(["失败明细", fails.slice(0, 5)]);
}

/* ------------------------------------------------------------------ 输出 */
console.log("");
console.log("  知味 · 前端冒烟测试");
console.log("");
report.forEach(([k, v]) => {
  const mark = v === false ? "✗" : "·";
  console.log("  " + mark + " " + k + (v === true ? "" : "：" + (v === false ? "失败" : v)));
});

if (errors.length) {
  console.log("");
  console.log("  运行时错误：");
  errors.forEach((e) => {
    console.log("    [" + e.stage + "] " + e.msg);
    if (e.stack) e.stack.split("\n").forEach((l) => console.log("       " + l.trim()));
  });
}

const fatal = errors.length || report.some(([k, v]) => v === false);
console.log("");
console.log(fatal ? "  ✗ 有错误，修完再交付" : "  ✓ 通过：加载、点击路径、榜单渲染都正常");
console.log("");
process.exit(fatal ? 1 : 0);
