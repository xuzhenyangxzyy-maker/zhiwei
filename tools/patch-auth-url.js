"use strict";
const fs = require("fs");
const F = "D:/黑客松/zhiwei-demo/server.js";
let s = fs.readFileSync(F, "utf8");

/* 统一在入口解析一次 URL 对象，静态页与 API 都用同一个 */
if (!s.includes("const REQ_URL = new URL")) {
  s = s.replace(
    `const server = http.createServer(async (req, res) => {
  let urlPath;
  try {
    urlPath = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  } catch (e) {
    res.writeHead(400).end("Bad request");
    return;
  }`,
    `const server = http.createServer(async (req, res) => {
  let urlPath, REQ_URL = null;
  try {
    REQ_URL = new URL(req.url, "http://localhost");
    urlPath = decodeURIComponent(REQ_URL.pathname);
  } catch (e) {
    res.writeHead(400).end("Bad request");
    return;
  }`
  );
}

/* 静态页把 REQ_URL 传进去 */
s = s.replace("      serveStatic(res, urlPath, url);", "      serveStatic(res, urlPath, REQ_URL);");
if (!s.includes("serveStatic(res, urlPath, REQ_URL)")) {
  s = s.replace("      serveStatic(res, urlPath);", "      serveStatic(res, urlPath, REQ_URL);");
}

/* API 段复用同一个 REQ_URL */
s = s.replace(
  `    let apiUrl = null;
    try { apiUrl = new URL(req.url, "http://localhost"); } catch (e) { }
    if (!authOk(req, apiUrl)) {`,
  `    if (!authOk(req, REQ_URL)) {`
);

fs.writeFileSync(F, s, "utf8");
console.log("REQ_URL 统一解析:", s.includes("const REQ_URL = new URL") || s.includes("REQ_URL = new URL(req.url"));
console.log("静态页用 REQ_URL:", s.includes("serveStatic(res, urlPath, REQ_URL)"));
console.log("API 用 REQ_URL:", s.includes("authOk(req, REQ_URL)"));
console.log("残留 apiUrl 变量:", s.includes("let apiUrl = null"));
