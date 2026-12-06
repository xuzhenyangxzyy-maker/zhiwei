/* =========================================================================
   知味 ZhiWei · 安装 / 卸载每日定时任务（Windows）
   ------------------------------------------------------------------
   每天 08:00 跑 jobs/daily-incremental.js（只抽检、不发布）。
   用 Windows 计划任务实现，不依赖任何后台常驻进程。

   跑法：
     node tools/install-schedule.js             # 安装（默认 08:00）
     node tools/install-schedule.js --time 09:30
     node tools/install-schedule.js --remove    # 卸载
     node tools/install-schedule.js --status    # 查看状态
   ========================================================================= */
"use strict";

const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const TASK = "ZhiWei-DailyAudit";
const NODE = process.execPath;
const SCRIPT = path.join(ROOT, "jobs", "daily-incremental.js");

const argv = process.argv.slice(2);
const flag = (n, d) => { const i = argv.indexOf("--" + n); return i > -1 ? (argv[i + 1] || true) : d; };
const TIME = String(flag("time", "08:00"));

function schtasks(args, quiet) {
  try {
    return execFileSync("schtasks", args, { encoding: "utf8", stdio: quiet ? "pipe" : "inherit" });
  } catch (e) {
    if (!quiet) throw e;
    return null;
  }
}

/* ------------------------------------------------------------------ 状态 */
if (argv.indexOf("--status") !== -1) {
  const out = schtasks(["/Query", "/TN", TASK, "/FO", "LIST", "/V"], true);
  if (!out) {
    console.log("\n  未安装定时任务。运行： node tools/install-schedule.js\n");
    process.exit(0);
  }
  console.log("\n" + out.split(/\r?\n/).filter((l) => /任务名|下次运行|上次运行|状态|Task Name|Next Run|Last Run|Status/i.test(l)).join("\n") + "\n");
  process.exit(0);
}

/* ------------------------------------------------------------------ 卸载 */
if (argv.indexOf("--remove") !== -1) {
  const out = schtasks(["/Delete", "/TN", TASK, "/F"], true);
  console.log(out ? "\n  已卸载定时任务 " + TASK + "\n" : "\n  没有找到该任务\n");
  process.exit(0);
}

/* ------------------------------------------------------------------ 安装 */
if (argv.indexOf("--install") === -1 && argv.indexOf("--dry-run") === -1) {
  /* 不带参数时也直接安装，方便双击 */
}

console.log("");
console.log("  知味 · 安装每日巡检");
console.log("");
console.log("  任务名  " + TASK);
console.log("  运行时间 每天 " + TIME);
console.log("  命令   \"" + NODE + "\" \"" + SCRIPT + "\"");
console.log("  工作目录 " + ROOT);
console.log("");

if (argv.indexOf("--dry-run") !== -1) {
  console.log("  【dry-run】以下命令会被执行：");
  console.log("  schtasks /Create /TN " + TASK + " /TR \"\\\"\" + NODE + \"\\\" \\\"\" + SCRIPT + \"\\\"\" /SC DAILY /ST " + TIME + " /F");
  console.log("");
  process.exit(0);
}

/* 用 /TR 直接给完整命令行；工作目录靠脚本内 __dirname 推导，不依赖 cwd */
const tr = "\"" + NODE + "\" \"" + SCRIPT + "\"";
try {
  execFileSync("schtasks", ["/Create", "/TN", TASK, "/TR", tr, "/SC", "DAILY", "/ST", TIME, "/F"], { stdio: "inherit" });
  console.log("");
  console.log("  ✓ 已安装。每天 " + TIME + " 自动运行（需要电脑开着，睡眠时错过可在唤醒后补跑）。");
  console.log("");
  console.log("  查看状态： node tools/install-schedule.js --status");
  console.log("  立即试跑： node jobs/daily-incremental.js");
  console.log("  卸载：     node tools/install-schedule.js --remove");
  console.log("");
  console.log("  注意：定时任务只做抽检和出队列，**不发布内容**。发布要人签字。");
  console.log("");
} catch (e) {
  console.log("");
  console.log("  ✗ 安装失败。可能需要以管理员身份运行 PowerShell，然后重试：");
  console.log("    node tools/install-schedule.js");
  console.log("");
  console.log("  若权限受限，也可以手动创建：");
  console.log("    任务计划程序 → 创建基本任务 → 每天 " + TIME + " → 启动程序");
  console.log("    程序：  " + NODE);
  console.log("    参数：  \"" + SCRIPT + "\"");
  console.log("    起始于：" + ROOT);
  console.log("");
}
