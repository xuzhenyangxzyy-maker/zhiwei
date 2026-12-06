"use strict";
/* 给 说明.md 模板加「组员试用」章节，并说明口令怎么开 */
const fs = require("fs");
const F = "D:/黑客松/tools/pack-demo.js";
let s = fs.readFileSync(F, "utf8");

if (s.includes("组员怎么试用")) {
  console.log("已存在该章节，跳过");
  process.exit(0);
}

const section = `## 组员怎么试用

### 方式 1：同一个 Wi-Fi（最快，不用配置）

1. 启动服务（双击「启动前台.bat」）
2. 查本机局域网地址：命令行运行 \`ipconfig\`，找 \`IPv4 地址\`，例如 192.168.1.23
3. 把链接发给组员：\`http://192.168.1.23:5174/index.html?k=口令\`
4. 如果对方打不开，多半是 Windows 防火墙拦了。管理员命令行跑一次：
   \`New-NetFirewallRule -DisplayName "ZhiWei 5174" -Direction Inbound -Action Allow -Protocol TCP -LocalPort 5174 -Profile Private\`

### 方式 2：内网穿透（不同网络也能用，免费）

装 cloudflared（https://github.com/cloudflare/cloudflared/releases），然后：

\`\`\`
cloudflared tunnel --url http://localhost:5174
\`\`\`

它会打印一个 \`https://xxx.trycloudflare.com\` 的地址，把
\`https://xxx.trycloudflare.com/index.html?k=口令\` 发给组员即可。
**关掉命令窗口地址就失效**，适合临时试用。

ngrok 同理：\`ngrok http 5174\`。

### 方式 3：部署到公网（长期）

需要一台能跑 Node 的服务器（Railway / Render / Fly / 自己的 VPS）。
把包里除了 node.exe 的目录传上去，启动命令：
\`\`\`
node zhiwei-demo/server.js --port 5174
\`\`\`
环境变量（在平台后台配，别写进代码）：
- \`DEMO_PASS\`  访问口令（**必配**，否则接口敞开）
- \`ZHIHU_ACCESS_SECRET\`  只有要演示 AI 抽取时才需要

## 口令是怎么保护的

设了 \`DEMO_PASS\` 之后：

| 访问 | 不带口令 | 带口令 |
| --- | --- | --- |
| 页面 index.html / admin.html | 401 提示页 | 正常 |
| 接口 /api/*（抽取、签字、点赞、评论…） | 401 | 正常 |
| 静态资源 css/js/data | 放行 | 放行 |

带一次 \`?k=口令\` 之后会写 cookie，之后站内跳转不用每次都带 k。

**没设 DEMO_PASS 时不启用**（本机演示默认就是这样）。
要开的话，在包内建 \`probe/.env\`，写一行：
\`\`\`
DEMO_PASS=你自己定的口令
\`\`\`

`;

s = s.replace("## 换一台电脑怎么用", section + "## 换一台电脑怎么用");
fs.writeFileSync(F, s, "utf8");
console.log("已插入「组员怎么试用」章节");
