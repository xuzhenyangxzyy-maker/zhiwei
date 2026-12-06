# 生产库（production）

只由 `node tools/promote.js` 写入，**任何手改都会被下次 promote 覆盖**。

## 规则

1. 进来的条件：AI 六项抽检 `verdict = pass`，且审查队列里对应条目 `status = approved`（有人签字）。
2. 每条都带 `promoted_at` / `promoted_by` / `audit_score` / `rules_version`。
3. 每次写入前，旧版本自动快照到 `data/snapshots/`，可回滚。
4. 前台优先读这里；这个目录为空时退回 `dict/*.json`（候选区），并在界面标注「候选区（未发布）」。

## 现在

空。跑完 `node tools/audit.js` → 在 `demo/` 里签字 → `node tools/promote.js` 之后才会有内容。
