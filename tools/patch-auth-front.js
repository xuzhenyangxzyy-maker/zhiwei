/* 一次性补丁：前端带口令
   · app.js  → 定义 DEMO_KEY / apiUrl()，所有 fetch("/api/…") 改走 apiUrl()
   · admin.html → 在 rvGet / rvPost 与直接 fetch 处附加 k */
"use strict";
const fs = require("fs");

/* ---------------- app.js ---------------- */
const APP = "D:/黑客松/zhiwei-demo/assets/app.js";
let a = fs.readFileSync(APP, "utf8");

if (!a.includes("function apiUrl")) {
  const helper = `  /* ------------------------------------------------------------------ 口令 */
  /* 演示者会把带 ?k=口令 的链接发给组员。这里记住它，之后所有 API 请求都带上。 */
  var DEMO_KEY = (function () {
    var k = "";
    try { k = new URLSearchParams(location.search).get("k") || ""; } catch (e) { }
    if (!k) { try { k = localStorage.getItem("zw-key") || ""; } catch (e) { } }
    if (k) { try { localStorage.setItem("zw-key", k); } catch (e) { } }
    return k;
  })();

  function apiUrl(p) {
    if (!DEMO_KEY) return p;
    return p + (p.indexOf("?") >= 0 ? "&" : "?") + "k=" + encodeURIComponent(DEMO_KEY);
  }

`;
  a = a.replace("  function detect(text) {", helper + "  function detect(text) {");
}
const before = (a.match(/fetch\("\/api\//g) || []).length;
a = a.replace(/fetch\("(\/api\/[^"]*)"/g, 'fetch(apiUrl("$1")');
fs.writeFileSync(APP, a, "utf8");
const after = (a.match(/fetch\("\/api\//g) || []).length;
console.log("app.js：口令助手 " + a.includes("function apiUrl") + "，改写 " + before + " 处 -> 剩 " + after);

/* ---------------- admin.html ---------------- */
const ADM = "D:/黑客松/zhiwei-demo/admin.html";
let h = fs.readFileSync(ADM, "utf8");

if (!h.includes("function adminApiUrl")) {
  const helper = `
  /* 口令：后台页面同样要求 ?k=，所有接口调用带上去 */
  var ADMIN_KEY = (function () {
    var k = "";
    try { k = new URLSearchParams(location.search).get("k") || ""; } catch (e) { }
    if (!k) { try { k = localStorage.getItem("zw-key") || ""; } catch (e) { } }
    if (k) { try { localStorage.setItem("zw-key", k); } catch (e) { } }
    return k;
  })();
  function adminApiUrl(p) {
    if (!ADMIN_KEY) return p;
    return p + (p.indexOf("?") >= 0 ? "&" : "?") + "k=" + encodeURIComponent(ADMIN_KEY);
  }
`;
  /* 插到第一个函数定义前（rvGet 之前） */
  h = h.replace("  function rvGet(", helper + "\n  function rvGet(");
}
const b2 = (h.match(/fetch\("\/api\//g) || []).length;
h = h.replace(/fetch\("(\/api\/[^"]*)"/g, 'fetch(adminApiUrl("$1")');
fs.writeFileSync(ADM, h, "utf8");
const a2 = (h.match(/fetch\("\/api\//g) || []).length;
console.log("admin.html：口令助手 " + h.includes("function adminApiUrl") + "，改写 " + b2 + " 处 -> 剩 " + a2);
console.log("rvGet 是否用 adminApiUrl：" + /function rvGet[\s\S]{0,200}adminApiUrl/.test(h));
