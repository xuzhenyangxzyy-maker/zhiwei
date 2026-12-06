/* 一次性补丁：给 server.js 加演示口令保护
   用文件写入而不是命令行替换，避免引号在 PowerShell 里打架 */
"use strict";
const fs = require("fs");

const F = "D:/黑客松/zhiwei-demo/server.js";
let s = fs.readFileSync(F, "utf8");
const enc = { encoding: "utf8" };

/* ① 口令读取 + 校验函数 */
if (!s.includes("const DEMO_PASS")) {
  s = s.replace(
    'const ROOT = __dirname;',
    `const ROOT = __dirname;

/* ---------------------------------------------------------------------------
   演示口令（可选）
   设了 DEMO_PASS 之后，所有 /api/* 与页面都要求带 ?k=口令。
   为什么需要：把服务开放给组员或公网时，接口默认是敞开的——
             任何人都能调 /api/ai-extract 消耗知乎额度，或调 /api/review/decide
             替你在审查队列上签字。这不是理论风险。
   --------------------------------------------------------------------------- */
const DEMO_PASS = (function () {
  if (process.env.DEMO_PASS) return process.env.DEMO_PASS;
  try {
    const txt = require("fs").readFileSync(path.join(ROOT, "..", "probe", ".env"), "utf8");
    const m = txt.match(/^\\s*DEMO_PASS\\s*=\\s*(\\S+)\\s*$/m);
    return m ? m[1] : "";
  } catch (e) { return ""; }
})();

function authOk(req, url) {
  if (!DEMO_PASS) return true;
  const k = (url && url.searchParams.get("k")) || (req && req.headers && req.headers["x-demo-key"]) || "";
  return String(k) === DEMO_PASS;
}`
  );
}

/* ② 静态页也要口令 */
if (!s.includes("需要口令")) {
  s = s.replace(
    'function serveStatic(res, urlPath) {\n  if (urlPath === "/") urlPath = ADMIN_PAGE;',
    `function serveStatic(res, urlPath, url) {
  if (urlPath === "/") urlPath = ADMIN_PAGE;

  /* 设了口令：页面也要求带 k，否则给一张提示页 */
  if (DEMO_PASS && !authOk({}, url)) {
    const body = [
      "<!doctype html><meta charset=utf-8><title>需要口令</title>",
      "<div style=\\"font:15px/1.9 -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;",
      "max-width:560px;margin:80px auto;padding:0 20px;color:#2b2620\\">",
      "<h2 style=\\"color:#b03e27\\">这个演示站需要口令</h2>",
      "<p>在链接后面加上 <code>?k=口令</code> 再打开，例如：</p>",
      "<pre style=\\"background:#f6f1e8;padding:10px 12px;border-radius:8px\\">",
      "http://你的地址/index.html?k=口令</pre>",
      "<p style=\\"color:#8a7d6f;font-size:13px\\">口令由演示者提供；没有口令时接口一律拒绝。</p></div>"
    ].join("");
    res.writeHead(401, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
    res.end(body);
    return;
  }`
  );
  s = s.replace("      serveStatic(res, urlPath);", "      serveStatic(res, urlPath, url);");
}

/* ③ 所有 /api/* 前置校验 */
if (!s.includes("/api/ 需要口令")) {
  s = s.replace(
    '  if (urlPath.startsWith("/api/")) {\n    try {',
    `  if (urlPath.startsWith("/api/")) {
    /* /api/ 需要口令（未设 DEMO_PASS 时 authOk 恒真） */
    let apiUrl = null;
    try { apiUrl = new URL(req.url, "http://localhost"); } catch (e) { }
    if (!authOk(req, apiUrl)) {
      res.writeHead(401, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
      res.end(JSON.stringify({ ok: false, error: "需要口令：请在链接后加 ?k=口令" }));
      return;
    }
    try {`
  );
}

fs.writeFileSync(F, s, enc);
console.log("server.js 补丁完成");
console.log("  DEMO_PASS:", s.includes("const DEMO_PASS"));
console.log("  需要口令页:", s.includes("需要口令"));
console.log("  api 前置校验:", s.includes("/api/ 需要口令"));
