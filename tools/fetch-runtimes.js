"use strict";
/* 下载多平台 node 运行时（只保留 bin/node 一个可执行文件） */
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const VER = "v24.21.0";
const OUT = "D:/黑客松/build/runtime";
const TMP = path.join(OUT, "_tmp");

const TARGETS = [
  { name: "mac-arm64", file: `node-${VER}-darwin-arm64.tar.gz`, inner: "bin/node" },
  { name: "mac-x64", file: `node-${VER}-darwin-x64.tar.gz`, inner: "bin/node" },
  { name: "linux-x64", file: `node-${VER}-linux-x64.tar.gz`, inner: "bin/node" }
];

fs.mkdirSync(TMP, { recursive: true });
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  for (const t of TARGETS) {
    const dest = path.join(OUT, "node-" + t.name);
    if (fs.existsSync(dest)) {
      console.log("已存在，跳过：" + t.name + "  " + (fs.statSync(dest).size / 1048576).toFixed(1) + " MB");
      continue;
    }
    const tgz = path.join(TMP, t.file);
    if (!fs.existsSync(tgz)) {
      process.stdout.write("下载 " + t.file + " … ");
      const r = await fetch("https://nodejs.org/dist/" + VER + "/" + t.file, { signal: AbortSignal.timeout(300000) });
      if (!r.ok) { console.log("失败 HTTP " + r.status); continue; }
      const buf = Buffer.from(await r.arrayBuffer());
      fs.writeFileSync(tgz, buf);
      console.log((buf.length / 1048576).toFixed(1) + " MB");
    }
    process.stdout.write("  解包 " + t.name + " … ");
    /* 只抽 bin/node：Windows 自带 tar */
    execFileSync("tar", ["-xzf", tgz, "-C", TMP, path.join(t.file.replace(".tar.gz", ""), t.inner)], { stdio: "ignore" });
    const src = path.join(TMP, t.file.replace(".tar.gz", ""), t.inner);
    fs.copyFileSync(src, dest);
    try { fs.chmodSync(dest, 0o755); } catch (e) { }
    console.log((fs.statSync(dest).size / 1048576).toFixed(1) + " MB");
  }

  console.log("\n=== 运行时清单 ===");
  let total = 0;
  fs.readdirSync(OUT).filter((f) => f.startsWith("node-")).forEach((f) => {
    const sz = fs.statSync(path.join(OUT, f)).size;
    total += sz;
    console.log("  " + f.padEnd(20) + (sz / 1048576).toFixed(1) + " MB");
  });
  console.log("  " + "合计".padEnd(20) + (total / 1048576).toFixed(1) + " MB");

  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) { }
})();
