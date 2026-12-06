/* =========================================================================
   知味 ZhiWei · 评论合规滤镜（前台评论过一遍再入库）
   ------------------------------------------------------------------
   拦四类，其余放行：
     ① 联系方式 / 导流：微信、QQ、电话、扫码、代购、下单、淘宝、私信
     ② 疗效承诺：根治、治愈、包好、一定有效、替代就医
     ③ 医疗建议：开方、剂量、吃什么药
     ④ 过长 / 空白 / 纯广告

   设计原则：**拦住要说清为什么**，不静默丢弃。返回 reason 给前端展示。
   ========================================================================= */
"use strict";

const RULES = [
  {
    key: "contact",
    label: "不能留联系方式",
    label_en: "No contact details",
    re: /微信|weixin|wechat|vx|薇信|QQ群?|扣扣|加我|扫码|二维码|电话|手机号|@[\w.]+\.|私信我|联系我|代购|下单|拍下|淘宝|闲鱼|拼多多|旗舰店|链接在|小黄车|whatsapp|telegram|dm me|message me|call me|my email|my number|i sell|for sale|link in bio/i
  },
  {
    key: "cure",
    label: "不能承诺疗效",
    label_en: "No promises of a cure",
    re: /根治|治愈|包好|包治|药到病除|一定有效|百分百|100%|立刻好|马上好|不用去医院|替代就医|吃了就好|\bcures?\b|\bcured\b|permanent fix|guaranteed|will fix you|never need (a )?doctor|instead of seeing a doctor/i
  },
  {
    key: "prescribe",
    label: "不能开方或给剂量",
    label_en: "No prescriptions or dosages",
    re: /开方|处方|剂量|每次服\s*\d|克数|吃什么药|吃哪味药|几片药|dosage|\d+\s*mg|prescription|prescribe/
  }
];

function check(text) {
  const raw = String(text == null ? "" : text);
  const s = raw.trim();

  if (!s) return { ok: false, reason: "写点什么再发吧。", reason_en: "Write something first." };
  if (s.length < 4) return { ok: false, reason: "太短了，多说一句别人才能参考。", reason_en: "Too short — one more sentence helps others." };
  if (s.length > 200) return { ok: false, reason: "超过 200 字了，精简一下。", reason_en: "Over 200 characters — please trim it." };

  for (let i = 0; i < RULES.length; i++) {
    const r = RULES[i];
    if (r.re.test(s)) {
      var zhReason = r.label + "。" + (r.key === "contact"
        ? "这个页面不导流、不卖货，只留经验。"
        : (r.key === "cure"
          ? "食疗不承诺效果，可以写「我喝了觉得舒服些」。"
          : "具体用药请找医生，这里只聊吃什么。"));
      var enReason = (r.label_en || r.label) + ". " + (r.key === "contact"
        ? "This page does not sell anything or take contacts — just shared experience."
        : (r.key === "cure"
          ? "Food therapy makes no promises; try 'it felt gentler on my stomach'."
          : "Ask a clinician about medication — here we only talk about food."));
      return { ok: false, rule: r.key, reason: zhReason, reason_en: enReason };
    }
  }

  /* 纯符号 / 纯数字 */
  if (!/[\u4e00-\u9fa5a-zA-Z]/.test(s)) return { ok: false, reason: "得写点字。", reason_en: "Please use some words." };

  return { ok: true, text: s };
}

module.exports = { check, RULES };
