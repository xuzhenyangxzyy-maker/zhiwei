知味 ZhiWei · 静态站（作品广场体验链接用）

这个文件夹是纯静态的，任何静态托管都能直接跑：

【Vercel】vercel.com → Add New → Project → Deploy 时选 Upload（或直接把这个文件夹拖进浏览器）
【Netlify】app.netlify.com/drop → 把整个文件夹拖进去 → 立刻得到一个 https 链接
【Cloudflare Pages】dash.cloudflare.com → Workers & Pages → Create → Pages → Upload assets
【GitHub Pages】把这个文件夹推到仓库 → Settings → Pages → 选分支根目录

特点：
· 打开就能用：症状/状态输入、地区切换、饮食过滤、热榜、中英切换、打印
· 点赞/评论/分享 走浏览器本地存储（每人各算各的，不会串数据）
· 不需要任何服务器、不会因为演示机关机而失效

注意：内容后台（AI 抽取 + 人工复检 + 签字）需要 Node 服务，
      不在这个静态站里。路演时在演示机上双击「启动后台.bat」现场演示。
