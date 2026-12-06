"use strict";
/* 改成「只保护后台」：
   · 前台 index.html + 互动接口（点赞/评论/分享/社交）→ 不需要口令
   · 后台 admin.html + 管理接口（队列/抽检/抽取/改稿/重编）→ 需要口令 */
const fs = require("fs");
const F = "D:/黑客松/zhiwei-demo/server.js";
let s = fs.readFileSync(F, "utf8");

/* ① 定义「哪些要口令」 */
if (!s.includes("ADMIN_API_PREFIX")) {
  s = s.replace(
    `function authOk(req, url) {`,
    `/* 需要口令的范围：只保护后台，前台自由访问 */
const ADMIN_API_PREFIX = [
  "/api/review",        /* 审查队列、抽检明细、裁决 */
  "/api/audit",         /* 抽检结果 */
  "/api/imports",       /* 候选草稿列表 */
  "/api/ai-extract",    /* 会消耗知乎额度 */
  "/api/rebuild-web",   /* 会重编译前台 */
  "/api/state",         /* 后台状态 */
  "/api/social/stats",  /* 互动回流面板 */
  "/api/social/to-queue",
  "/api/client-log"
];
const ADMIN_PAGES = ["/", "/admin.html"];

function needAuth(urlPath) {
  if (ADMIN_PAGES.indexOf(urlPath) !== -1) return true;
  return ADMIN_API_PREFIX.some((p) => urlPath === p || urlPath.indexOf(p + "/") === 0 || urlPath.indexOf(p + "?") === 0);
}

function authOk(req, url) {`
  );
}

/* ② 静态页：只拦后台页 */
s = s.replace(
  `  const isPage = /\\/($|admin\\.html$|index\\.html$)/.test(urlPath);
  if (DEMO_PASS && isPage && !authOk({ headers: cookieHeaderFromUrl(url) }, url)) {`,
  `  if (DEMO_PASS && needAuth(urlPath) && !authOk({ headers: cookieHeaderFromUrl(url) }, url)) {`
);

/* ③ 接口：只拦管理接口 */
s = s.replace(
  `    if (!authOk(req, REQ_URL)) {
      res.writeHead(401, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
      res.end(JSON.stringify({ ok: false, error: "需要口令：请在链接后加 ?k=口令" }));
      return;
    }`,
  `    if (DEMO_PASS && needAuth(urlPath) && !authOk(req, REQ_URL)) {
      res.writeHead(401, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
      res.end(JSON.stringify({ ok: false, error: "后台需要口令：请在链接后加 ?k=口令" }));
      return;
    }`
);

fs.writeFileSync(F, s, "utf8");
console.log("ADMIN_API_PREFIX:", s.includes("ADMIN_API_PREFIX"));
console.log("needAuth:", s.includes("function needAuth"));
console.log("静态只拦后台:", s.includes("DEMO_PASS && needAuth(urlPath) && !authOk({ headers: cookieHeaderFromUrl(url) }, url)"));
console.log("接口只拦管理:", s.includes("DEMO_PASS && needAuth(urlPath) && !authOk(req, REQ_URL)"));
