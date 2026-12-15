"use strict";
/* 给 index.html 里所有 assets 资源加版本号：否则 data-prod.js / social-seed.js
   会被 GitHub Pages CDN 缓存 10 分钟，用户刷新也看不到更新 */
const fs = require("fs");
const files = [
  "D:/黑客松/zhiwei-demo/index.html",
  "D:/黑客松/dist/知味-静态站/index.html",
  "D:/黑客松/repo/zhiwei/docs/site/index.html"
];
const ts = Math.floor(Date.now() / 1000);

for (const f of files) {
  if (!fs.existsSync(f)) continue;
  let s = fs.readFileSync(f, "utf8");
  s = s.replace(/assets\/([a-zA-Z0-9_.-]+\.(?:js|css))(\?v=\w+)?/g, (m, name) => {
    return "assets/" + name + "?v=" + ts;
  });
  fs.writeFileSync(f, s, "utf8");
  const list = [...s.matchAll(/(?:src|href)="(assets\/[^"]+)"/g)].map((m) => m[1]);
  console.log("\n" + f.replace("D:/黑客松/", ""));
  list.forEach((x) => console.log("  " + x));
}
console.log("\n版本号：" + ts);
