"use strict";
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const ROOT = "D:/黑客松";
const NODE = process.execPath;

function run(args) {
  try {
    const out = execFileSync(NODE, args, { cwd: ROOT, stdio: "pipe", encoding: "utf8" });
    return out;
  } catch (e) {
    return "ERROR: " + (e.stdout || "") + (e.stderr || e.message);
  }
}

console.log("=== 打成零依赖包 ===");
console.log(run([path.join(ROOT, "tools", "pack-demo.js"), "--with-node"]).split("\n").slice(-6).join("\n"));

console.log("=== 打成轻量包 ===");
console.log(run([path.join(ROOT, "tools", "pack-demo.js"), "--light"]).split("\n").slice(-6).join("\n"));

const full = path.join(ROOT, "dist", "知味路演包");
const md = fs.readFileSync(path.join(full, "说明.md"), "utf8");
const sv = fs.readFileSync(path.join(full, "zhiwei-demo", "server.js"), "utf8");
const ap = fs.readFileSync(path.join(full, "zhiwei-demo", "assets", "app.js"), "utf8");
const adm = fs.readFileSync(path.join(full, "zhiwei-demo", "admin.html"), "utf8");

console.log("=== 包内容校验 ===");
const checks = [
  ["说明含「组员怎么试用」", md.includes("组员怎么试用")],
  ["说明含口令章节", md.includes("口令是怎么保护的")],
  ["说明含 cloudflared", md.includes("cloudflared")],
  ["server 有 DEMO_PASS", sv.includes("DEMO_PASS")],
  ["server 只拦页面", sv.includes("const isPage")],
  ["server 下发 cookie", sv.includes("Set-Cookie")],
  ["app.js 有 apiUrl", ap.includes("function apiUrl")],
  ["app.js 全部走 apiUrl", !ap.includes('fetch("/api/')],
  ["admin 有 adminApiUrl", adm.includes("function adminApiUrl")],
  ["admin 全部走 adminApiUrl", !/fetch\(url/.test(adm)],
  ["密钥未进包", !fs.existsSync(path.join(full, "probe", ".env"))]
];
checks.forEach(([k, v]) => console.log("  " + (v ? "✓" : "✗") + " " + k));
