"use strict";
/* 修 pack-demo.js 里说明模板的反引号（模板字符串里必须用 \\` 或去掉） */
const fs = require("fs");
const F = "D:/黑客松/tools/pack-demo.js";
let s = fs.readFileSync(F, "utf8");

/* 定位 readme 模板区间：const readme = ` ... `; */
const start = s.indexOf("const readme = `");
const end = s.indexOf("`;", start);
if (start < 0 || end < 0) { console.error("找不到 readme 模板"); process.exit(1); }

let tpl = s.slice(start + "const readme = `".length, end);

/* 把所有未转义的反引号转义 */
tpl = tpl.replace(/(?<!\\)`/g, "\\`");

s = s.slice(0, start + "const readme = `".length) + tpl + s.slice(end);
fs.writeFileSync(F, s, "utf8");
console.log("模板已修正，反引号数量:", (tpl.match(/\\`/g) || []).length);
