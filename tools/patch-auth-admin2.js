"use strict";
const fs = require("fs");
const path = require("path");

const F = "D:/黑客松/zhiwei-demo/admin.html";
let s = fs.readFileSync(F, "utf8");

const before = (s.match(/fetch\(url/g) || []).length;
s = s.replace(/fetch\(url,/g, "fetch(adminApiUrl(url),");
fs.writeFileSync(F, s, "utf8");

const after = (s.match(/fetch\(url/g) || []).length;
console.log("admin.html 剩余裸 fetch(url：", after, "（改前", before, "）");

/* 抽出 <script> 校验语法 */
const blocks = [...s.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
const tmp = path.join(process.env.TEMP, "admin_script_check.js");
fs.writeFileSync(tmp, blocks.join("\n;\n"), "utf8");
console.log("抽出的内联脚本块：", blocks.length, "→", tmp);
