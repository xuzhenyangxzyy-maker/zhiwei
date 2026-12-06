/* 链接巡检：判断「这条溯源链接还能不能打开、是不是原帖」
   设计原则：
     1) 宁慢不炸 —— 串行 + 间隔，避免被知乎限流（会被判爬虫）
     2) 抽样轮转 —— 每天只查一小批，按「最久没查过」优先，一周轮完一轮
     3) 只报告不删除 —— 失效先降级报警，连续失效 + 人工确认才下架
*/
"use strict";

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

/* 链接类型：只有 answer / article 才算「原帖」，search 是搜索页，不能当溯源用 */
function classify(url) {
  const u = String(url || "");
  if (!u) return "none";
  if (/\/search\?|\/search\/|\/topic\//.test(u)) return "search";
  if (/zhihu\.com\/question\/\d+\/answer\/\d+/.test(u)) return "answer";
  if (/zhihu\.com\/answer\/\d+/.test(u)) return "answer";
  if (/zhuanlan\.zhihu\.com\/p\/\d+/.test(u)) return "article";
  if (/zhihu\.com\/question\/\d+/.test(u)) return "question";
  return "other";
}

/* ---------------------------------------------------------------------------
   实测结论（2026-11，本机验证）：
     知乎对所有「脚本式」请求一律返回 403 —— 真实问题 URL 和根本不存在的 404 URL
     都是 403。也就是说：**用 HTTP 状态码判断知乎链接失效，行不通**，403 会掩盖 404。
   因此知乎链接的存活判断必须走「官方 API 是否还能检索到」，或者交给人工抽检。
   --------------------------------------------------------------------------- */

/* 从 URL 取 question / answer id */
function ids(url) {
  const u = String(url || "");
  const a = u.match(/\/answer\/(\d+)/);
  const q = u.match(/\/question\/(\d+)/);
  const p = u.match(/zhuanlan\.zhihu\.com\/p\/(\d+)/);
  return { answer: a ? a[1] : null, question: q ? q[1] : null, article: p ? p[1] : null };
}

/**
 * 用知乎官方 API 判断原帖是否还在（推荐方式，不会被 403 骗）
 * 思路：能从这个问题的回答列表里找到这个 answer token → 还在；翻到底也没有 → 大概率已删。
 * @param {string} url 原帖地址
 * @param {Object} opt { secret, timeoutMs }
 * @returns {{state,note,http,via}}
 */
async function apiCheck(url, opt) {
  const o = Object.assign({ timeoutMs: 10000 }, opt || {});
  const id = ids(url);
  if (!o.secret) return { state: "unverified", note: "没有 Access Secret，无法用官方 API 校验", http: 0, via: "api" };
  if (!id.question) return { state: "unverified", note: "不是知乎问题/回答链接，跳过 API 校验", http: 0, via: "api" };

  const qUrl = "https://www.zhihu.com/question/" + id.question;
  const api = "https://developer.zhihu.com/api/v1/content/question_answers?Limit=50&Offset=0&QuestionUrl=" +
    encodeURIComponent(qUrl);
  try {
    const res = await fetch(api, {
      signal: AbortSignal.timeout(o.timeoutMs),
      headers: {
        Authorization: "Bearer " + o.secret,
        "X-Request-Timestamp": String(Math.floor(Date.now() / 1000))
      }
    });
    const body = await res.json().catch(() => null);
    if (!body || (body.Code !== undefined && body.Code !== 0)) {
      return { state: "unverified", note: "API 返回 Code=" + (body && body.Code) + " " + (body && body.Message || ""), http: res.status, via: "api" };
    }
    const items = ((body.Data || {}).Items) || [];
    const found = items.some((x) => String(x.Url || "").indexOf("/answer/" + id.answer) !== -1);
    if (id.answer) {
      return found
        ? { state: "ok", note: "官方 API 仍能取到该回答（" + items.length + " 条）", http: res.status, via: "api" }
        : { state: "dead", note: "该问题下已取不到这个回答（可能已删除/折叠）", http: res.status, via: "api" };
    }
    return items.length
      ? { state: "ok", note: "问题仍可访问（" + items.length + " 条回答）", http: res.status, via: "api" }
      : { state: "unknown", note: "问题存在但无回答摘要", http: res.status, via: "api" };
  } catch (e) {
    return { state: "error", note: "API 请求失败：" + String((e && e.message) || e), http: 0, via: "api" };
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function probe(url, timeoutMs) {
  const t = timeoutMs || 8000;
  const opts = {
    redirect: "follow",
    signal: AbortSignal.timeout(t),
    headers: { "User-Agent": UA, Accept: "text/html,application/xhtml+xml" }
  };

  /* 先 HEAD：省流量；很多站点不支持 HEAD，失败再 GET */
  for (const method of ["HEAD", "GET"]) {
    try {
      const res = await fetch(url, Object.assign({ method }, opts));
      return {
        ok: res.status >= 200 && res.status < 300,
        status: res.status,
        final_url: res.url || url,
        method
      };
    } catch (e) {
      const msg = String((e && e.message) || e);
      if (method === "GET") {
        return { ok: false, status: 0, error: msg };
      }
      /* HEAD 失败（方法不支持/网络抖动）→ 继续试 GET */
    }
  }
  return { ok: false, status: 0, error: "unreachable" };
}

/* 状态分类：把 HTTP 结果翻成人话 */
function verdict(r, kind) {
  if (kind === "search") return { state: "not_original", note: "搜索页，不是原帖，不能作为溯源依据" };
  if (kind === "none") return { state: "missing", note: "没有链接（团队资料可接受）" };
  if (r.status >= 200 && r.status < 300) return { state: "ok", note: "可访问" };
  if (r.status === 404 || r.status === 410) return { state: "dead", note: "已删除或不存在" };
  if (r.status === 401 || r.status === 403) return { state: "blocked", note: "拒绝访问（可能需登录/反爬），不等于失效" };
  if (r.status === 429) return { state: "rate_limited", note: "被限流，稍后重查" };
  if (r.status >= 300 && r.status < 400) return { state: "redirect", note: "跳转，需人工确认落地页" };
  if (r.status >= 500) return { state: "error", note: "对方服务器错误，重试" };
  if (r.status === 0) return { state: "error", note: "连不上：" + (r.error || "") };
  return { state: "unknown", note: "HTTP " + r.status };
}

/**
 * 巡检一批链接
 * @param {Array} targets [{ id, url }]
 * @param {Object} opt { gapMs: 1200, timeoutMs: 8000, onEach }
 */
async function checkAll(targets, opt) {
  const o = Object.assign({ gapMs: 1200, timeoutMs: 8000, apiSecret: process.env.ZHIHU_ACCESS_SECRET || "" }, opt || {});
  const out = [];
  for (let i = 0; i < targets.length; i++) {
    const t = targets[i];
    const kind = classify(t.url);
    let r;
    let v;

    if (kind === "search" || kind === "none") {
      /* 不用打网络：直接在本地判定 */
      r = { status: 0 };
      v = verdict(r, kind);
    } else if (o.apiSecret && /zhihu\.com/.test(t.url)) {
      /* 有 Secret 时优先用官方 API：否则 403 会把「已删除」骗成「还活着」 */
      const a = await apiCheck(t.url, { secret: o.apiSecret, timeoutMs: o.timeoutMs });
      r = { status: a.http || 0 };
      v = { state: a.state, note: a.note };
      if (i < targets.length - 1) await sleep(o.gapMs);
    } else {
      r = await probe(t.url, o.timeoutMs);
      v = verdict(r, kind);
      if (v.state === "blocked") v = { state: "unverified", note: "403 反爬，无法据此判断失效（建议配 Secret 走官方 API）" };
      if (i < targets.length - 1) await sleep(o.gapMs);
    }

    const row = {
      id: t.id,
      url: t.url,
      kind,
      state: v.state,
      note: v.note,
      http: r.status,
      final_url: r.final_url || null,
      checked_at: new Date().toISOString()
    };
    out.push(row);
    if (o.onEach) o.onEach(row, i, targets.length);
  }
  return out;
}

/**
 * 抽样轮转：按「最久没查」排序，取前 n 条
 * @param {Array} all [{id,url}]
 * @param {Object} history { url: lastCheckedISO }
 */
function pickSample(all, history, n) {
  return all
    .map((x) => ({ x, last: (history && history[x.url]) || "" }))
    .sort((a, b) => (a.last < b.last ? -1 : a.last > b.last ? 1 : 0))
    .slice(0, n)
    .map((y) => y.x);
}

module.exports = { classify, ids, probe, apiCheck, verdict, checkAll, pickSample };
