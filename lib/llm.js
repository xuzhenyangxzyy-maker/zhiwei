/* =========================================================================
   知味 ZhiWei · 统一模型调用（可切换供应商）
   ------------------------------------------------------------------
   分工原则：
     · 知乎 API（zhihu_search / question_answers）→ 只做「只有知乎能做」的事：
       站内检索、原帖是否还存在
     · 另一个 LLM（任意 OpenAI 兼容端点）→ 做判断类任务：
       抽取结构化、六项复核、去重判断

   为什么这么分：
     知乎直答有频率限制（实测 429），而且额度 100 次/天；判断类任务批多量大，
     用另一个模型更稳，把知乎额度省给「查原帖」这种不可替代的能力。

   配置（probe/.env）：
     LLM_BASE_URL=https://api.deepseek.com/v1
     LLM_API_KEY=sk-xxx
     LLM_MODEL=deepseek-chat
   没配 LLM_* 时自动退回知乎直答。
   ========================================================================= */
"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const ENV = path.join(ROOT, "probe", ".env");

/* __llmCache 回答缓存：成功存一份，失败（限流）时拿旧的顶上 */
const CRYPTO = require("crypto");
const CACHE_DIR = path.join(ROOT, "data", "llm-cache");
function cacheKey(provider, model, messages) {
  return CRYPTO.createHash("sha1")
    .update(provider + "|" + model + "|" + JSON.stringify(messages))
    .digest("hex");
}
function cacheGet(k) {
  try { return fs.readFileSync(path.join(CACHE_DIR, k + ".txt"), "utf8"); } catch (e) { return null; }
}
function cachePut(k, content) {
  try {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
    fs.writeFileSync(path.join(CACHE_DIR, k + ".txt"), content, "utf8");
  } catch (e) { }
}

/* ------------------------------------------------------------------ 配置 */
function loadEnv() {
  if (!fs.existsSync(ENV)) return;
  fs.readFileSync(ENV, "utf8").split(/\r?\n/).forEach((l) => {
    const s = l.trim();
    if (!s || s.startsWith("#")) return;
    const i = s.indexOf("=");
    if (i < 1) return;
    const k = s.slice(0, i).trim(), v = s.slice(i + 1).trim();
    if (!process.env[k] && v) process.env[k] = v;
  });
}
loadEnv();

function cfg() {
  const base = (process.env.LLM_BASE_URL || "").replace(/\/+$/, "");
  const key = process.env.LLM_API_KEY || "";
  const model = process.env.LLM_MODEL || "";
  const zhihu = process.env.ZHIHU_ACCESS_SECRET || "";
  const hasLLM = !!(base && key && model);
  return {
    provider: hasLLM ? "llm" : (zhihu ? "zhida" : "none"),
    base, key, model,
    zhihu,
    zhidaModel: process.env.ZHIDA_MODEL || "zhida-fast-1p5"
  };
}

function describe() {
  const c = cfg();
  if (c.provider === "llm") return "LLM（" + c.model + " @ " + c.base.replace(/^https?:\/\//, "") + "）";
  if (c.provider === "zhida") return "知乎直答（" + c.zhidaModel + "）";
  return "未配置";
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ------------------------------------------------------------------ 调用 */
/**
 * @param {Array} messages [{role, content}]
 * @param {Object} opt { json:boolean, temperature:number, model:string, timeoutMs:number }
 * @returns {Promise<string>} 模型返回的正文
 */
async function chat(messages, opt) {
  const o = Object.assign({ json: false, temperature: 0.2, timeoutMs: 120000 }, opt || {});
  const c = cfg();
  if (c.provider === "none") throw new Error("没有可用的模型：请在 probe/.env 配 LLM_* 或 ZHIHU_ACCESS_SECRET");

  const isLLM = c.provider === "llm";
  const url = isLLM ? (c.base + "/chat/completions") : "https://developer.zhihu.com/v1/chat/completions";

  const headers = { "Content-Type": "application/json" };
  if (isLLM) headers.Authorization = "Bearer " + c.key;
  else {
    headers.Authorization = "Bearer " + c.zhihu;
    headers["X-Request-Timestamp"] = String(Math.floor(Date.now() / 1000));
  }

  const body = {
    model: o.model || (isLLM ? c.model : c.zhidaModel),
    messages,
    stream: false
  };
  if (o.temperature !== undefined) body.temperature = o.temperature;
  /* OpenAI 兼容端点的 JSON 模式；知乎直答不认这个参数，别传 */
  if (isLLM && o.json) body.response_format = { type: "json_object" };

  /* __llmCache */
  const _modelName = o.model || (isLLM ? c.model : c.zhidaModel);
  const _ckey = cacheKey(c.provider, _modelName, messages);
  const _cached = cacheGet(_ckey);

  const RETRY = [8000, 25000];
  let lastErr = null;

  for (let attempt = 0; attempt <= RETRY.length; attempt++) {
    let res;
    try {
      res = await fetch(url, {
        method: "POST",
        signal: AbortSignal.timeout(o.timeoutMs),
        headers, body: JSON.stringify(body)
      });
    } catch (e) {
      lastErr = new Error("网络失败：" + ((e && e.message) || e));
      if (_cached) { console.log("[llm] 网络失败，改用缓存答案"); return _cached; }
      if (attempt < RETRY.length) { await sleep(RETRY[attempt]); continue; }
      throw lastErr;
    }

    if (res.status === 429 || res.status >= 500) {
      lastErr = new Error("限流/服务端 " + res.status);
      /* 有旧答案就直接顶上，不再傻等重试 */
      if (_cached) { console.log("[llm] 429，改用缓存答案"); return _cached; }
      if (o.failFast) throw lastErr;   /* __failFast 没额度就立刻报，不干等 */
      if (attempt < RETRY.length) { await sleep(RETRY[attempt]); continue; }
      throw lastErr;
    }
    if (!res.ok) {
      const t = await res.text().catch(() => "");
      throw new Error("HTTP " + res.status + " " + t.slice(0, 160));
    }

    const json = await res.json().catch(() => null);
    if (!json) throw new Error("无 JSON 响应");
    if (json.Code !== undefined && json.Code !== 0) throw new Error("Code=" + json.Code + " " + (json.Message || ""));

    const msg = ((json.choices || [])[0] || {}).message || {};
    const _out = String(msg.content || "");
    cachePut(_ckey, _out);   /* __llmCache 成功就存一份 */
    return _out;
  }
  throw lastErr || new Error("调用失败");
}

/** 从正文里捞第一个 JSON 数组或对象 */
function parseJson(text) {
  const s = String(text || "");
  const a = s.indexOf("["), b = s.lastIndexOf("]");
  if (a !== -1 && b > a) {
    try { return JSON.parse(s.slice(a, b + 1)); } catch (e) { }
  }
  const c = s.indexOf("{"), d = s.lastIndexOf("}");
  if (c !== -1 && d > c) {
    try { return JSON.parse(s.slice(c, d + 1)); } catch (e) { }
  }
  return null;
}

module.exports = { chat, parseJson, cfg, describe, loadEnv };
