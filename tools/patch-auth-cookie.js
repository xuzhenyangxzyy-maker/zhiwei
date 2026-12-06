"use strict";
const fs = require("fs");
const F = "D:/黑客松/zhiwei-demo/server.js";
let s = fs.readFileSync(F, "utf8");

/* ① authOk 支持 cookie */
s = s.replace(
  `function authOk(req, url) {
  if (!DEMO_PASS) return true;
  const k = (url && url.searchParams.get("k")) || (req && req.headers && req.headers["x-demo-key"]) || "";
  return String(k) === DEMO_PASS;
}`,
  `function authOk(req, url) {
  if (!DEMO_PASS) return true;
  const fromQuery = (url && url.searchParams.get("k")) || "";
  const fromHeader = (req && req.headers && req.headers["x-demo-key"]) || "";
  let fromCookie = "";
  try {
    const c = String((req && req.headers && req.headers.cookie) || "");
    const m = c.match(/(?:^|;\\s*)zwk=([^;]+)/);
    fromCookie = m ? decodeURIComponent(m[1]) : "";
  } catch (e) { }
  return [fromQuery, fromHeader, fromCookie].some((v) => String(v) === DEMO_PASS);
}`
);

/* ② 只拦 HTML 页面（含 / 与 .html），静态资源放行 */
s = s.replace(
  `  /* 设了口令：页面也要求带 k，否则给一张提示页 */
  if (DEMO_PASS && !authOk({}, url)) {`,
  `  /* 设了口令：只拦 HTML 页面。css/js/data 放行 —— 否则页面带 k 但子资源
     的请求不带 k，会把样式和脚本一起拦掉，页面又变成白底裸字。 */
  const isPage = /\\/($|admin\\.html$|index\\.html$)/.test(urlPath);
  if (DEMO_PASS && isPage && !authOk({ headers: cookieHeaderFromUrl(url) }, url)) {`
);

/* ③ 通过校验的页面下发 cookie，后续子请求自动带上 */
s = s.replace(
  `function serveStatic(res, urlPath, url) {`,
  `function cookieHeaderFromUrl(url) {
  if (!url) return {};
  const k = url.searchParams.get("k");
  return k ? { cookie: "zwk=" + encodeURIComponent(k) } : {};
}

function serveStatic(res, urlPath, url) {`
);

/* ④ 页面响应带 Set-Cookie */
s = s.replace(
  `    res.writeHead(200, {
      "Content-Type": MIME[path.extname(filePath).toLowerCase()] || "application/octet-stream",
      "Cache-Control": "no-cache"
    });`,
  `    const headers = {
      "Content-Type": MIME[path.extname(filePath).toLowerCase()] || "application/octet-stream",
      "Cache-Control": "no-cache"
    };
    /* 页面请求里带了 k → 记进 cookie，资源请求就不用逐个带 k 了 */
    if (DEMO_PASS && url && url.searchParams.get("k") === DEMO_PASS) {
      headers["Set-Cookie"] = "zwk=" + encodeURIComponent(DEMO_PASS) + "; Path=/; SameSite=Lax";
    }
    res.writeHead(200, headers);`
);

fs.writeFileSync(F, s, "utf8");
console.log("cookie 支持:", s.includes("zwk="));
console.log("只拦页面:", s.includes("const isPage"));
console.log("下发 cookie:", s.includes("Set-Cookie"));
