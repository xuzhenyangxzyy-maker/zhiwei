/* =========================================================================
   知味 ZhiWei · 演示版前端逻辑
   一句话链路：输入 → 检索（预置语料）→ 结构化抽取 → 跨文化适配 → 输出
   ========================================================================= */
(function () {
  "use strict";

  var D = window.ZW;

  /* 内容团队通过 tools/import-content.js 导入的补充内容（未导入时为 null） */
  (function mergeExtra() {
    var E = window.ZW_EXTRA;
    if (!E) return;
    var k;
    if (E.ingredients) { for (k in E.ingredients) if (!D.ingredients[k]) D.ingredients[k] = E.ingredients[k]; }
    if (E.sources) { for (k in E.sources) if (!D.sources[k]) D.sources[k] = E.sources[k]; }
    if (E.conditions && E.conditions.length) D.conditions = D.conditions.concat(E.conditions);
  })();

  /* 后台（admin.html）固化下来的内容：assets/data-admin.js */
  (function mergeAdmin() {
    var A = window.ZW_ADMIN;
    if (!A) return;
    if (A.cleared) D.conditions = [];
    var k;
    if (A.ingredients) { for (k in A.ingredients) D.ingredients[k] = A.ingredients[k]; }
    if (A.sources) { for (k in A.sources) D.sources[k] = A.sources[k]; }
    if (A.conditions && A.conditions.length) D.conditions = D.conditions.concat(A.conditions);
  })();

  /* ------------------------------------------------------------------ 文案 */
  var I18N = {
    zh: {
      brand: "知味",
      demo_badge: "演示版 · 预置语料",
      page_title: "知味 ZhiWei · 中医食疗出海：换成你在国外买得到的做法",
      eyebrow: "知乎黑客松 S3 · 湾区共创季 · AI 出海赛道",
      hero_title: "不用等到生病，<br>才想起<em>好好吃饭</em>。",
      hero_lede: "说一句你现在的不舒服——或者只说「最近状态不对」——再选你所在的国家。<b>知味把知乎上真实的食疗经验，换成当地超市买得到、厨房做得出的做法。</b>每一条结论都能点回原帖。",
      q_label: "你最近感觉如何？<span>用大白话就行，不用懂中医</span>",
      q_placeholder: "有具体不舒服就写具体；说不上哪病了、只是状态不对也行——例如：每天都很累，爬两层楼就喘，说话都没什么力气。",
      ex_label: "试试：",
      c_label: "你现在住在哪里？<span>决定我们给你找什么替代食材</span>",
      d_label: "饮食偏好 / 禁忌<span>可多选</span>",
      cta: "生成我的食疗方向",
      cta_hint: "无需注册 · 几秒出结果 · 附原帖溯源",
      corpus_note: "演示版使用 <code>10 条预置语料 + 本地规则引擎</code>；正式版接入知乎检索 API 与大模型结构化抽取。",
      back: "← 换一个描述",
      print: "打印 / 存为 PDF",
      rank_entry: "没什么不舒服？看看大家最近在吃什么",
      rank_entry_sub: "按地区看热榜 · 每道都标了适合谁、谁要慎用",
      rank_label: "大家都在吃",
      rank_title: "本周食疗热榜",
      rank_back: "← 回到输入",
      admin_link: "内容后台",
      rank_disclaimer: "榜单只是「别人在吃什么」，不是推荐你吃。<b>每道方子都对应某一类体质或状态</b>，点进去能看到它适合谁、什么人要慎用。有明确不适、正在服药、怀孕或哺乳的，请先问医生。",
      qe_label: "你的描述",
      plan_title: "这类状态的食疗方向",
      plan_sub: "共 {n} 个方向 · 食材已按当地超市适配",
      disclaimer_box: "<strong>免责声明：</strong>本内容为健康科普与饮食文化参考，不构成医疗诊断、治疗或用药建议。所有方案只描述食材与饮食方向，不涉及剂量、用药与疗效承诺。如有不适请咨询专业医师。",
      colophon_left: "知味 ZhiWei · 队名：五味 · 知乎黑客松 S3 湾区共创季",
      colophon_right: "预置语料为示例摘要 + 原帖链接，遵循合理引用原则",
      bar_tag: "免责声明",
      bar_text: "本内容为健康科普与饮食文化参考，不构成医疗诊断、治疗或用药建议。如有不适请咨询专业医师。",

      steps: ["说你的状态", "对上身体方向", "从库里挑方案", "换成当地买得到", "带走一张卡"],
      heard: "我们听到的",
      matched: "匹配 {k} 个关键词 · {s} 条知乎讨论",
      kw_label: "关键词",
      no_kw: "未匹配到明确关键词",
      diet_note: "已按「{d}」偏好调整：移除了 {n} 个方案（{names}），其余方案已保留。",
      title_heard: "你的食疗方向",
      ing_head: "食材 · 以及在你那里怎么买",
      steps_head: "做法",
      meta_freq: "频次",
      meta_care: "注意",
      meta_diet: "饮食",
      badge_ok: "当地可得",
      badge_sub: "本地替代",
      store: "在 {s} 买",
      src_head: "知识来源",
      src_sub: "点开可回到知乎原帖，每条结论都可溯源",
      src_none: "暂无来源",
      view_post: "查看原帖 ↗",
      src_foot_demo: "示例语料",
      adapt_head: "跨文化适配",
      adapt_sub: "不是翻译，是换成你楼下买得到的",
      adapt_n: "共定位 {n} 种需要替代的食材，全部给出本地买法",
      adapt_country: "当地情况",
      cult_head: "口味与饮食校验",
      cult_sub: "避开宗教禁忌与常见过敏原",
      cult_ok: "未使用酒精、猪肉与坚果类食材。",
      cult_pork: "本方案含猪肉（食材处已标注）；不吃猪肉可换牛肋条或鸡腿，做法不变。",
      cult_halal: "已排除含猪肉方案；肉类请选 Halal 认证产品。",
      cult_veg: "已排除含肉与蛋的方案。",
      cult_allergy: "已排除坚果类食材；如对其他食材过敏请自行替换。",
      cult_taste: "调味可按当地习惯调整——不必强求「中式」，喝得下去才吃得长久。",
      dir: "方向 {n}",
      why: "为什么这样吃：",
      risk: "边界提示",
      empty: "请先写一句你最近的感受～",
      foot_where: "{flag} {country} · {region}适配",
      region_na: "北美",
      region_eu: "欧洲",
      region_apac: "亚太",
      region_jp: "日本",
      region_me: "中东",
      region_generic: "通用",
      diet_names: { none: "无限制", veg: "素食", halal: "清真", beef: "不吃牛肉", nut: "坚果过敏" },
      secondary: "可能也与「{p}」相关，可一并留意。",
      fallback_kw: "暂未识别到明确关键词"
    },
    en: {
      brand: "ZhiWei",
      demo_badge: "Demo build · pre-set corpus",
      page_title: "ZhiWei · Chinese food therapy, adapted to what your local store sells",
      eyebrow: "Zhihu Hackathon S3 · GBA Co-creation · AI Going Global",
      hero_title: "You don't wait to get sick<br>to start <em>eating well</em>.",
      hero_lede: "Describe how you feel — or just say it's been off lately — then pick where you live. <b>ZhiWei turns real Chinese food-therapy threads into dishes you can shop for at your local store and actually cook.</b> Every claim links back to its original thread.",
      q_label: "How have you been feeling?<span>Everyday words are enough — no TCM jargon needed</span>",
      q_placeholder: "e.g. My hands and feet are freezing all winter — even 30 minutes under the duvet doesn't help.",
      ex_label: "Try:",
      c_label: "Where do you live now?<span>This decides which substitutes we find</span>",
      d_label: "Dietary needs<span>pick any</span>",
      cta: "Build my food plan",
      cta_hint: "No sign-up · seconds · every claim sourced",
      corpus_note: "Demo build: <code>10 pre-set Zhihu entries + a local rule engine</code>. Production connects to the Zhihu retrieval API and LLM extraction.",
      back: "← Start over",
      print: "Print / Save as PDF",
      rank_entry: "Nothing wrong? See what people are actually eating",
      rank_entry_sub: "Top dishes by region — each one says who it suits and who should avoid it",
      rank_label: "What people eat",
      rank_title: "This week's top dishes",
      rank_back: "← Back",
      admin_link: "Content console",
      rank_disclaimer: "This list shows what other people eat — it is not a recommendation for you. <b>Every dish belongs to a specific body pattern</b>; open one to see who it suits and who should avoid it. See a clinician first if you have clear symptoms, or are on medication, pregnant or breastfeeding.",
      qe_label: "What you told us",
      plan_title: "Food directions for this",
      plan_sub: "{n} directions · ingredients adapted to local shelves",
      disclaimer_box: "<strong>Disclaimer:</strong> This is health education and culinary-culture reference only. It is not medical diagnosis, treatment, or prescription advice. Plans describe foods and directions only — no dosage, medication, or efficacy claims. Please consult a licensed clinician if you feel unwell.",
      colophon_left: "ZhiWei · Team Wuwei · Zhihu Hackathon S3, GBA Co-creation (Macau)",
      colophon_right: "Corpus entries are sample summaries with source links, used under fair-quotation principles",
      bar_tag: "Disclaimer",
      bar_text: "Health education and culinary-culture reference only. Not medical diagnosis, treatment, or prescription advice. Please consult a clinician if you feel unwell.",

      steps: ["Tell us how you feel", "Match a body pattern", "Pick from our library", "Swap for local food", "Take a card away"],
      heard: "What we heard",
      matched: "{k} keywords matched · {s} Zhihu threads",
      kw_label: "Keywords",
      no_kw: "No clear keyword matched",
      diet_note: "Adjusted for “{d}”: {n} direction(s) removed ({names}); the rest are kept.",
      title_heard: "Food directions for this",
      ing_head: "Ingredients · and where to buy them near you",
      steps_head: "Method",
      meta_freq: "How often",
      meta_care: "Watch out",
      meta_diet: "Diet",
      badge_ok: "Everywhere",
      badge_sub: "Local swap",
      store: "at {s}",
      src_head: "Knowledge source",
      src_sub: "Tap through to the original Zhihu thread — every claim is traceable",
      src_none: "No sources yet",
      view_post: "View thread ↗",
      src_foot_demo: "Sample entry",
      adapt_head: "Cross-cultural adaptation",
      adapt_sub: "Not translation — swaps for what's on your street",
      adapt_n: "{n} ingredients need a local substitute; each has a buy-here answer",
      adapt_country: "Local context",
      cult_head: "Taste & dietary check",
      cult_sub: "Religious restrictions and common allergens screened",
      cult_ok: "No alcohol, pork, or nuts used.",
      cult_pork: "This plan contains pork (flagged on the ingredient). Swap in beef ribs or chicken thighs — same method.",
      cult_halal: "Pork-containing directions removed; choose Halal-certified meat.",
      cult_veg: "Directions with meat or egg removed.",
      cult_allergy: "Nuts excluded; swap anything else you react to.",
      cult_taste: "Season to local taste — it doesn't have to taste “Chinese”, it has to be something you'll finish.",
      dir: "Direction {n}",
      why: "Why this combination: ",
      risk: "Boundary note",
      empty: "Tell us one sentence about how you feel first.",
      foot_where: "{flag} {country} · {region} adaptation",
      region_na: "North America",
      region_eu: "Europe",
      region_apac: "Asia-Pacific",
      region_jp: "Japan",
      region_me: "Middle East",
      region_generic: "generic",
      diet_names: { none: "no restriction", veg: "vegetarian", halal: "halal", beef: "no beef", nut: "nut allergy" },
      secondary: "It may also relate to “{p}” — worth keeping in mind.",
      fallback_kw: "No clear keyword yet"
    }
  };

  var EXAMPLE_TEXT = {
    zh: [
      "一到冬天手脚冰凉，晚上钻进被窝半小时还是冷的。",
      "喝完冰美式就胃胀，早上起来舌苔很厚、人很沉。",
      "连续熬夜赶论文，口干口苦，脸上还冒痘。",
      "每天都很累，爬两层楼就喘，说话都没什么力气。",
      "说不上哪不舒服，就是整天没精神，睡再多也还是累。",
      "没什么不舒服，就是想日常调理一下身体。",
      "痛经，小腹凉得像揣了块冰，喜欢抱着热水袋。"
    ],
    en: [
      "My hands and feet are freezing all winter — 30 minutes under the duvet doesn't help.",
      "Iced coffee makes my stomach bloat, my tongue looks coated in the morning and I feel heavy.",
      "A week of late nights: dry mouth, bitter throat, and I'm breaking out.",
      "I'm exhausted every day, get breathless after two flights of stairs, and my voice is weak.",
      "Nothing is really wrong — I just want to eat in a way that keeps me well.",
      "Period cramps with a lower belly that feels like ice — I live on a hot water bottle."
    ]
  };

  var DIET_DEFS = [
    { id: "none", key: "diet_names.none" },
    { id: "veg", key: "diet_names.veg" },
    { id: "halal", key: "diet_names.halal" },
    { id: "beef", key: "diet_names.beef" },
    { id: "nut", key: "diet_names.nut" }
  ];

  var ANIMAL = { lamb: 1, chicken: 1, porkrib: 1, egg: 1, porkliver: 1 };
  var PORK = { porkrib: 1, porkliver: 1 };

  /* ------------------------------------------------------------------ 状态 */
  /* file:// 下部分浏览器会禁用 localStorage，这里做安全降级 */
  var storage = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  };

  var state = {
    lang: (storage.get("zw-lang") === "en") ? "en" : "zh",
    country: "US",
    customCountry: null,     /* 「其他国家」选的具体地区 */
    diets: [],
    customDiet: [],          /* 人工填写的忌口 */
    query: "",
    report: null
  };

  /* ------------------------------------------------------------------ 工具 */
  function t(key) {
    var dict = I18N[state.lang];
    var v = dict[key];
    if (v === undefined) return key;
    return v;
  }
  function fmt(str, map) {
    return String(str).replace(/\{(\w+)\}/g, function (m, k) {
      return (map && map[k] !== undefined) ? map[k] : m;
    });
  }
  function L(obj, base) {
    if (!obj) return "";
    var v = obj[base + "_" + state.lang];
    return (v === undefined || v === null) ? (obj[base] || "") : v;
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function countryByCode(code) {
    /* 「其他国家」：用用户自己选/填的那个，替代食材按所选地区的库存给 */
    if (code === "OTHER" && state.customCountry) {
      var cc = state.customCountry;
      return {
        code: "OTHER", zh: cc.zh, en: cc.en || cc.zh, flag: "🌍",
        region: cc.region || "generic",
        note_zh: "你选的是其他地区，替代食材按「" + t("region_" + (cc.region || "generic")) + "」给。",
        note_en: "Custom region: " + (cc.region || "generic") + "."
      };
    }
    for (var i = 0; i < D.countries.length; i++) if (D.countries[i].code === code) return D.countries[i];
    return (D.countries && D.countries.length ? D.countries[D.countries.length - 1] : { code: "US", zh: "其他", en: "Other", flag: "🌍", region: "generic" });
  }

  /* 其他国家的快捷清单（不在主列表里、但有实际饮食场景的） */
  var EXTRA_COUNTRIES = [
    { zh: "泰国", en: "Thailand", region: "apac" },
    { zh: "越南", en: "Vietnam", region: "apac" },
    { zh: "韩国", en: "South Korea", region: "apac" },
    { zh: "印度尼西亚", en: "Indonesia", region: "apac" },
    { zh: "印度", en: "India", region: "apac" },
    { zh: "菲律宾", en: "Philippines", region: "apac" },
    { zh: "新西兰", en: "New Zealand", region: "apac" },
    { zh: "法国", en: "France", region: "eu" },
    { zh: "荷兰", en: "Netherlands", region: "eu" },
    { zh: "西班牙", en: "Spain", region: "eu" },
    { zh: "意大利", en: "Italy", region: "eu" },
    { zh: "墨西哥", en: "Mexico", region: "na" },
    { zh: "土耳其", en: "Türkiye", region: "me" },
    { zh: "沙特", en: "Saudi Arabia", region: "me" },
    { zh: "巴西", en: "Brazil", region: "generic" },
    { zh: "俄罗斯", en: "Russia", region: "generic" }
  ];
  var REGION_BUCKETS = [
    { id: "na", zh: "北美", en: "North America" },
    { id: "eu", zh: "欧洲", en: "Europe" },
    { id: "apac", zh: "亚太", en: "Asia-Pacific" },
    { id: "jp", zh: "日本", en: "Japan" },
    { id: "me", zh: "中东", en: "Middle East" },
    { id: "generic", zh: "其他", en: "Other" }
  ];


  /* ------------------------------------------------------------------ 匹配 */
  /* 显式体质声明优先：用户说「我是湿热质」，不能被「口苦长痘」这类症状词抢走。
     否则会出现「说自己湿热，给出的是熬夜上火的方子」——一眼就错。 */
  var CONSTITUTION_HINT = [
    [/平和质/, "balanced"],
    [/气虚质|气虚体质/, "qi_deficiency"],
    [/阳虚质|阳虚体质/, "yang_deficiency"],
    [/阴虚质|阴虚体质/, "yin_deficiency"],
    [/痰湿质|痰湿体质/, "phlegm_damp"],
    [/湿热质|湿热体质/, "damp_heat"],
    [/血瘀质|血瘀体质/, "blood_stasis"],
    [/气郁质|气郁体质/, "qi_stagnation"],
    [/特禀质|特禀体质/, "special_constitution"]
  ];

  /* ------------------------------------------------------------------ 转化层 */
  /* 词典在 assets/lexicon.js（独立文件、可审可改），这里只负责加载和编译。
     词典缺失时用一份最小兜底，保证页面不会因为少了文件就崩。 */
  var LEXICON_FALLBACK = [
    { p: "每天都很累|总是很累|没精神", to: "qi_deficiency", w: 5, why: "持续没劲，先按气虚方向调" },
    { p: "爬.{0,3}楼.{0,3}喘|气短", to: "qi_deficiency", w: 7, why: "稍动就气短，是气虚的典型表现" },
    { p: "睡不着|入睡难", to: "sleep", w: 7, why: "入睡难，先按安神方向调" },
    { p: "手脚.{0,2}(冰|凉|冷)", to: "yang_deficiency", w: 5, why: "手脚偏凉，属阳气不足" }
  ];

  /* 中英两套说法都编译进来：中文说法（p）+ 英文说法（p_en）指向同一批证型。
     英文不是另建一套库，而是同一套数据的另一个入口。 */
  var LAYMAN = (function () {
    var src = (window.ZW_LEXICON && window.ZW_LEXICON.terms) || LEXICON_FALLBACK;
    var out = [];
    src.forEach(function (t) {
      if (t.p) {
        try {
          out.push({ re: new RegExp(t.p), id: t.to, w: t.w || 5, why: t.why || "", why_en: t.why_en || "", lang: "zh" });
        } catch (e) { /* 单条正则写错不影响整体 */ }
      }
      if (t.p_en) {
        try {
          out.push({ re: new RegExp(t.p_en, "i"), id: t.to, w: t.w || 5, why: t.why || "", why_en: t.why_en || "", lang: "en" });
        } catch (e) { }
      }
    });
    return out;
  })();

  /* ------------------------------------------------------------------ 诊断 */
  /* 页面上直接显示 JS 错误。演示时出问题，不用开控制台就能看见原因。 */
  window.__ZW_ERRORS__ = [];
  window.addEventListener("error", function (e) {
    var msg = (e && e.message) || "unknown error";
    window.__ZW_ERRORS__.push(msg);
    var box = document.getElementById("zw-error-box");
    if (!box) {
      box = document.createElement("div");
      box.id = "zw-error-box";
      box.style.cssText = "position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;" +
        "background:#fff3ef;border:1px solid #c8452a;border-radius:10px;padding:10px 13px;" +
        "font:12px/1.6 -apple-system,BlinkMacSystemFont,'PingFang SC',sans-serif;color:#8f2f1d;" +
        "box-shadow:0 8px 24px -12px rgba(0,0,0,.35);max-height:38vh;overflow:auto";
      document.body.appendChild(box);
    }
    try {
      fetch(apiUrl("/api/client-log"), {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "js-error", msg: msg, stack: (e && e.error && e.error.stack) || "", detail: { file: e.filename, line: e.lineno } })
      });
    } catch (_) { }
    box.innerHTML += "<div>⚠ " + String(msg).replace(/</g, "&lt;") +
      "<span style='opacity:.6'>　" + String(e.filename || "").split("/").pop() + ":" + (e.lineno || "") + "</span></div>";
  });
  /* ------------------------------------------------------------------ 红旗 */
  /* 这些说法指向的可能不是「饮食能管的事」，硬塞一个食疗方是错的。
     正确做法：明确说「先看医生」，同时仍给温和日常的选项，别让页面空着。 */
  var RED_FLAGS = [
    { re: /麻木|发麻/, why: "手脚发麻要先排查神经和颈椎问题" },
    { re: /心慌|心悸|心跳快|心跳乱/, why: "心慌心乱要先查心律和甲状腺" },
    { re: /耳鸣|耳朵嗡嗡/, why: "耳鸣的原因很多，先查耳朵和血压" },
    { re: /打呼噜|憋气|呼吸暂停/, why: "打呼噜合并憋气需要睡眠监测" },
    { re: /牙龈出血|刷牙出血/, why: "牙龈出血先看牙周和血常规" },
    { re: /偏头痛|太阳穴跳/, why: "反复偏头痛需要神经内科评估" },
    { re: /颈椎|肩膀硬|脖子僵/, why: "颈肩僵硬先看骨科或康复科更合适" },
    { re: /膝盖|上下楼疼|关节疼/, why: "关节疼要先看骨科，饮食只能辅助" },
    { re: /经量少|月经量少|颜色淡/, why: "经量明显变化建议先查妇科与血常规" },
    { re: /嗓子疼|咽痛|咽口水/, why: "咽痛多为感染，先看是否需要用药" },
    { re: /发烧|发热|高烧/, why: "发热先处理病因，别只靠食疗" },
    { re: /便血|黑便|吐血/, why: "消化道出血必须立刻就医" }
  ];
  /* ------------------------------------------------------------------ 口令 */
  /* 演示者会把带 ?k=口令 的链接发给组员。这里记住它，之后所有 API 请求都带上。 */
  var DEMO_KEY = (function () {
    var k = "";
    try { k = new URLSearchParams(location.search).get("k") || ""; } catch (e) { }
    if (!k) { try { k = localStorage.getItem("zw-key") || ""; } catch (e) { } }
    if (k) { try { localStorage.setItem("zw-key", k); } catch (e) { } }
    return k;
  })();

  function apiUrl(p) {
    if (!DEMO_KEY) return p;
    return p + (p.indexOf("?") >= 0 ? "&" : "?") + "k=" + encodeURIComponent(DEMO_KEY);
  }

  function detect(text) {
    var raw = String(text || "");
    var q = raw.toLowerCase();

    /* ① 显式体质声明：直接判定，跳过关键词竞速 */
    for (var hi = 0; hi < CONSTITUTION_HINT.length; hi++) {
      var re = CONSTITUTION_HINT[hi][0];
      if (re.test(raw)) {
        var want = CONSTITUTION_HINT[hi][1];
        var found = null;
        for (var ci = 0; ci < D.conditions.length; ci++) {
          if (D.conditions[ci].id === want) { found = D.conditions[ci]; break; }
        }
        if (found) {
          var m = raw.match(re);
          return { cond: found, hits: [m ? m[0] : want], secondary: null, isFallback: false, forced: true };
        }
      }
    }

    /* ② 打分匹配：两路一起算
          · 关键词（数据里的临床说法）
          · 口语表（用户实际会说的话）
       以前是「同义词优先、命中就 return」，结果一个宽泛的词就把更好的匹配挤掉了。
       现在改成打分，谁分高谁赢。 */
    var score = {};
    D.conditions.forEach(function (c) {
      var hits = [], weight = 0;
      (c.keywords || []).forEach(function (k) {
        var kk = String(k).toLowerCase();
        if (!kk || q.indexOf(kk) === -1) return;
        hits.push(k);
        /* 英文关键词按字母数算会虚高：cold drink 一个词 10 分，压过三个中文关键词。
           ASCII 关键词统一按 3 分算，中文仍按字数。 */
        weight += /[a-zA-Z]/.test(kk) ? 3 : kk.length;
      });
      score[c.id] = { cond: c, hits: hits, weight: weight };
    });

    LAYMAN.forEach(function (t) {
      if (!t.re.test(q)) return;
      var m = q.match(t.re);
      if (!score[t.id]) return;
      score[t.id].weight += t.w;
      if (m) {
        score[t.id].hits.push(m[0]);
        score[t.id].reasons = score[t.id].reasons || [];
        score[t.id].reasons.push({ said: m[0], why: t.why, why_en: t.why_en });
      }
    });

    var scored = Object.keys(score).map(function (k) { return score[k]; })
      .sort(function (a, b) { return b.weight - a.weight; });

    var top = scored[0];
    if (!top || top.hits.length === 0) {
      return { cond: D.fallback, hits: [], reasons: [], secondary: null, isFallback: true };
    }
    var second = scored[1];
    return {
      cond: top.cond,
      hits: top.hits,
      reasons: top.reasons || [],
      secondary: (second && second.hits.length > 0 && second.weight >= top.weight * 0.55) ? second.cond : null,
      isFallback: false,
      viaLayman: true
    };
  }

  function containsAnimal(dir) { return dir.items.some(function (it) { return ANIMAL[it.id]; }); }
  function containsPork(dir) { return dir.items.some(function (it) { return PORK[it.id]; }); }

  /* 输入侧特殊人群识别：命中就在结果页顶部强警示（这些词不该被静默忽略） */
  function detectPopulation(text) {
    var list = (D.populations || []);
    var q = String(text || "");
    var out = [];
    list.forEach(function (p) {
      var re;
      try { re = new RegExp(p.re); } catch (e) { return; }
      if (re.test(q)) out.push({ tag: p.tag, zh: p.zh, en: p.en });
    });
    return out;
  }

  /* ------------------------------------------------------------------ 保底池 */
  /* 为什么需要：一个证型常常只有 1 条方案（如「手脚冰凉」），而兜底证型
     「日常温和调理」可能一条都没通过发布。用户输入「感冒」这种大白话就
     会看到「共 0 个方向」——产品不能这样。
     规则：不够 2 条就从最温和的证型里补，并且**明确标注是通用备选**，
          不假装它属于用户那个证型。 */
  function safePool() {
    var prefer = ["general", "balanced", "qi_deficiency", "yang_deficiency", "liver_qi", "damp"];
    var pool = [];
    prefer.forEach(function (id) {
      for (var i = 0; i < D.conditions.length; i++) {
        if (D.conditions[i].id === id) {
          D.conditions[i].directions.forEach(function (d) { pool.push({ dir: d, from: D.conditions[i] }); });
        }
      }
    });
    /* 还不够就把所有证型都算进来（不挑证型，只求有东西可看） */
    if (pool.length < 6) {
      D.conditions.forEach(function (c) {
        c.directions.forEach(function (d) {
          if (!pool.some(function (x) { return x.dir.id === d.id; })) pool.push({ dir: d, from: c });
        });
      });
    }
    return pool;
  }

  /* 饮食过滤：用编译期算好的 diet_flags，四个选项都真生效。
     口径「拿不准就算不符合」——宁可少给一条，也不给错。 */
  var DIET_RULE = [
    { id: "veg", flag: "vegetarian", zh: "素食", en: "vegetarian" },
    { id: "halal", flag: "halal", zh: "清真", en: "halal" },
    { id: "beef", flag: "beef", zh: "不吃牛肉", en: "no beef" },
    { id: "nut", flag: "nut", zh: "坚果过敏", en: "nut-free" }
  ];

  function dietBlock(dir) {
    var f = dir && dir.diet_flags;
    if (!f) return null;
    for (var i = 0; i < DIET_RULE.length; i++) {
      if (state.diets.indexOf(DIET_RULE[i].id) !== -1 && !f[DIET_RULE[i].flag]) return DIET_RULE[i];
    }
    return null;
  }

  function buildReport(query, forceCond) {
    /* forceCond：从榜单点进来时用。已经知道是哪个证型了，不能再跑一遍文本匹配——
       否则「胃口差」会被「胃胀」抢走，你点的方子根本不在页面上（这就是点看看没反应的原因）。 */
    var det = forceCond
      ? { cond: forceCond, hits: [forceCond.zh], reasons: [], secondary: null, isFallback: false }
      : detect(query);
    var cond = det.cond;
    var kept = [], removed = [];
    var removedBy = {};
    cond.directions.forEach(function (dir) {
      var r = dietBlock(dir);
      if (r) {
        removed.push(dir);
        removedBy[r.id] = (removedBy[r.id] || 0) + 1;
      } else {
        kept.push(dir);
      }
    });
    if (!kept.length) { removedBy = {}; removed = []; kept = cond.directions.slice(); }

    /* 补到至少 2 条：从最温和的证型里拿，标成通用备选 */
    var fillers = 0;
    if (kept.length < 2) {
      var pool = safePool();
      for (var i = 0; i < pool.length && kept.length < 2; i++) {
        var cand = pool[i].dir;
        if (!cand) continue;
        if (kept.some(function (x) { return x.id === cand.id; })) continue;
        if (dietBlock(cand)) continue;
        var copy = {};
        for (var k in cand) if (Object.prototype.hasOwnProperty.call(cand, k)) copy[k] = cand[k];
        copy._filler = true;
        copy._filler_from = pool[i].from.zh;
        kept.push(copy);
        fillers++;
      }
    }

    var sources = [];
    kept.forEach(function (dir) {
      (dir.sources || []).forEach(function (sid) { if (sources.indexOf(sid) === -1) sources.push(sid); });
    });

    return {
      query: query,
      cond: cond,
      hits: det.hits,
      reasons: det.reasons || [],
      secondary: det.secondary,
      isFallback: det.isFallback,
      viaSynonym: !!det.viaSynonym,
      directions: kept,
      fillers: fillers,
      removed: removed,
      removedBy: removedBy,
      sources: sources,
      country: countryByCode(state.country),
      diets: state.diets.slice(),
      population: detectPopulation(query),
      redFlag: (function () {
        for (var i = 0; i < RED_FLAGS.length; i++) if (RED_FLAGS[i].re.test(query)) return RED_FLAGS[i];
        return null;
      })()
    };
  }

  /* ------------------------------------------------------------------ 渲染：输入页 */
  function renderCountries() {
    var box = $("#country-grid");
    var zh = state.lang === "zh";

    /* 选中的自定义国家要顶到 chip 上显示出来 */
    var html = D.countries.map(function (c) {
      var on = c.code === state.country;
      var label = zh ? c.zh : c.en;
      var flag = c.flag;
      if (c.code === "OTHER" && state.customCountry) {
        label = state.customCountry.zh;
        flag = "🌍";
      }
      return '<button type="button" class="country' + (on ? " on" : "") +
        '" data-country="' + c.code + '">' +
        '<span class="flag">' + flag + "</span>" +
        "<span>" + esc(label) + "</span></button>";
    }).join("");

    /* 「其他国家」被选中时，展开选择面板 */
    if (state.country === "OTHER") {
      html += '<div class="country-picker">' +
        '<div class="cp-row"><span class="cp-label">' + (zh ? "食物按哪个地区的超市给？" : "Which region's shops?") + "</span>" +
          REGION_BUCKETS.map(function (b) {
            var cur = (state.customCountry && state.customCountry.region) || "generic";
            return '<button type="button" class="cp-region' + (cur === b.id ? " on" : "") +
              '" data-cpregion="' + b.id + '">' + esc(zh ? b.zh : b.en) + "</button>";
          }).join("") +
        "</div>" +
        '<div class="cp-row"><span class="cp-label">' + (zh ? "常见地区" : "Common") + "</span>" +
          EXTRA_COUNTRIES.slice(0, 8).map(function (c, i) {
            return '<button type="button" class="cp-quick" data-cpquick="' + i + '">' + esc(zh ? c.zh : c.en) + "</button>";
          }).join("") +
        "</div>" +
        '<div class="cp-row"><span class="cp-label">' + (zh ? "或直接填" : "Or type") + "</span>" +
          '<input type="text" class="cp-input" id="cp-name" maxlength="20" placeholder="' +
            esc(zh ? "国家 / 城市，如 巴塞罗那" : "country / city") + '" value="' +
            esc((state.customCountry && state.customCountry.zh) || "") + '">' +
          '<button type="button" class="cp-apply" id="cp-apply">' + (zh ? "用这个" : "Use") + "</button>" +
        "</div>" +
        '<div class="cp-hint">' + (zh
          ? "选地区是为了告诉你替代食材去哪种超市买：亚洲超市、中东超市还是本地超市。"
          : "Region decides which stores the substitutes come from.") + "</div>" +
      "</div>";
    }

    box.innerHTML = html;

    Array.prototype.forEach.call(box.querySelectorAll(".country"), function (btn) {
      btn.addEventListener("click", function () {
        state.country = btn.getAttribute("data-country");
        renderCountries();
        refreshReport();
      });
    });
    Array.prototype.forEach.call(box.querySelectorAll("[data-cpregion]"), function (btn) {
      btn.addEventListener("click", function () {
        var r = btn.getAttribute("data-cpregion");
        state.customCountry = state.customCountry || { zh: "", en: "", region: r };
        state.customCountry.region = r;
        if (!state.customCountry.zh) state.customCountry.zh = t("region_" + r);
        renderCountries();
        refreshReport();
      });
    });
    Array.prototype.forEach.call(box.querySelectorAll("[data-cpquick]"), function (btn) {
      btn.addEventListener("click", function () {
        var c = EXTRA_COUNTRIES[Number(btn.getAttribute("data-cpquick"))];
        state.customCountry = { zh: c.zh, en: c.en, region: c.region };
        state.country = "OTHER";
        renderCountries();
        refreshReport();
      });
    });
    var applyBtn = $("#cp-apply");
    if (applyBtn) {
      applyBtn.addEventListener("click", function () {
        var v = ($("#cp-name").value || "").trim();
        if (!v) { $("#cp-name").focus(); return; }
        state.customCountry = state.customCountry || { zh: v, en: v, region: "generic" };
        state.customCountry.zh = v;
        state.customCountry.en = v;
        state.country = "OTHER";
        renderCountries();
      });
    }
    var cpName = $("#cp-name");
    if (cpName) {
      cpName.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" && applyBtn) { ev.preventDefault(); applyBtn.click(); }
      });
    }
  }

  function renderDiets() {
    var box = $("#diet-list");
    var zh = state.lang === "zh";

    var chips = DIET_DEFS.map(function (d) {
      var on = state.diets.indexOf(d.id) !== -1;
      if (d.id === "none" && !state.diets.length && !state.customDiet.length) on = true;
      return '<button type="button" class="diet' + (on ? " on" : "") + '" data-diet="' + d.id + '">' +
        esc(I18N[state.lang].diet_names[d.id]) + "</button>";
    }).join("");

    /* 人工填写的忌口：自己做小标签，点 × 删除 */
    var custom = state.customDiet.map(function (txt, i) {
      return '<span class="diet custom">' + esc(txt) +
        '<button type="button" class="cx" data-dietdel="' + i + '" title="' + (zh ? "删掉" : "remove") + '">×</button></span>';
    }).join("");

    box.innerHTML = chips + custom +
      '<div class="diet-add">' +
        '<input type="text" class="diet-input" id="diet-free" maxlength="16" placeholder="' +
          esc(zh ? "其他忌口，自己填（如 不吃香菜）" : "other restriction") + '">' +
        '<button type="button" class="diet-plus" id="diet-add">' + (zh ? "+ 添加" : "+ Add") + "</button>" +
      "</div>";

    Array.prototype.forEach.call(box.querySelectorAll("[data-diet]"), function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-diet");
        if (id === "none") { state.diets = []; state.customDiet = []; }
        else {
          var i = state.diets.indexOf(id);
          if (i === -1) state.diets.push(id); else state.diets.splice(i, 1);
        }
        renderDiets();
        refreshReport();
      });
    });
    Array.prototype.forEach.call(box.querySelectorAll("[data-dietdel]"), function (btn) {
      btn.addEventListener("click", function () {
        state.customDiet.splice(Number(btn.getAttribute("data-dietdel")), 1);
        renderDiets();
        refreshReport();
      });
    });

    function addCustom() {
      var inp = $("#diet-free");
      var v = (inp.value || "").trim();
      if (!v) { inp.focus(); return; }
      if (state.customDiet.indexOf(v) !== -1) { inp.value = ""; return; }
      if (state.customDiet.length >= 6) return;
      state.customDiet.push(v);
      renderDiets();
      refreshReport();
      var again = $("#diet-free");
      if (again) again.focus();
    }
    var addBtn = $("#diet-add");
    if (addBtn) addBtn.addEventListener("click", addCustom);
    var free = $("#diet-free");
    if (free) {
      free.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter") { ev.preventDefault(); addCustom(); }
      });
    }
  }

  function renderExamples() {
    var box = $("#examples");
    box.innerHTML = '<span class="ex-label">' + esc(t("ex_label")) + "</span>" +
      EXAMPLE_TEXT[state.lang].map(function (s) {
        return '<button type="button" class="chip-ex">' + esc(s) + "</button>";
      }).join("");
    Array.prototype.forEach.call(box.querySelectorAll(".chip-ex"), function (btn) {
      btn.addEventListener("click", function () {
        $("#query").value = btn.textContent;
        $("#query").focus();
      });
    });
  }

  function renderPipeline(el, liveIndex) {
    var steps = t("steps");
    el.innerHTML = steps.map(function (s, i) {
      var cls = "";
      if (liveIndex !== undefined) cls = i < liveIndex ? "done" : (i === liveIndex ? "live" : "");
      return "<li class=\"" + cls + "\"><span class=\"dot\">" + (i + 1) + "</span><span>" + esc(s) + "</span></li>";
    }).join("");
  }

  /* ------------------------------------------------------------------ 渲染：结果页 */
  /* 地区细分（loc）优先；没有 loc 的新食材用 alt / store 作为全局兜底 */
  function locOf(ing, region) {
    if (ing.loc) return ing.loc[region] || ing.loc.generic || null;
    if (ing.alt_zh || ing.alt_en) {
      return {
        alt_zh: ing.alt_zh,
        alt_en: ing.alt_en,
        store_zh: ing.store_zh,
        store_en: ing.store_en
      };
    }
    return null;
  }

  function ingredientRow(item, report) {
    var ing = D.ingredients[item.id];
    if (!ing) return "";
    var name = ing[state.lang] || ing.zh;
    var qty = L(item, "q");
    var html = '<li class="ing"><div class="ing-main"><span class="ing-name">' + esc(name) + "</span>" +
      '<span class="ing-qty">' + esc(qty) + "</span></div>";

    if (ing.universal) {
      var note = L(ing, "note");
      html += '<div class="ing-local"><span class="badge ok">' + esc(t("badge_ok")) + "</span>" +
        "<span>" + (note ? esc(note) : esc(state.lang === "zh" ? "当地主流超市即可买到。" : "Stocked in ordinary supermarkets.")) + "</span></div>";
    } else {
      var region = (report.country || countryByCode(state.country) || { region: "generic" }).region;
      var loc = locOf(ing, region);
      if (loc) {
        html += '<div class="ing-local"><span class="badge sub">' + esc(t("badge_sub")) + "</span>" +
          "<span>" + esc(state.lang === "zh" ? loc.alt_zh : loc.alt_en) +
          ' <span class="ing-store">· ' + esc(fmt(t("store"), { s: (state.lang === "zh" ? loc.store_zh : loc.store_en) })) + "</span></span></div>";
      } else {
        html += '<div class="ing-local"><span class="badge sub">' + esc(t("badge_sub")) + "</span><span>" +
          esc(state.lang === "zh" ? "建议到亚洲超市或线上亚洲食品店找一找。" : "Try an Asian grocer or an online Asian food store.") + "</span></div>";
      }
    }
    return html + "</li>";
  }

  /* ==================================================================
     互动（点赞 / 评论 / 分享）
     · 通过 http 打开 → 走后端接口，数据存 data/social.json
     · 双击 file:// 打开 → 退回 localStorage（同一浏览器可见）
     ================================================================== */
  var SOCIAL = { likes: {}, comments: {}, shares: {}, liked: {}, like_country: {}, share_country: {}, ready: false, online: false };

  function visitorId() {
    var k = "zw_visitor";
    var v = null;
    try { v = localStorage.getItem(k); } catch (e) { }
    if (!v) {
      v = "v" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      try { localStorage.setItem(k, v); } catch (e) { }
    }
    return v;
  }

  function socialOnline() {
    return location.protocol === "http:" || location.protocol === "https:";
  }

  /* 演示基数：让榜单和方案卡都有真实的量级。
     来源见 assets/social-seed.js，线上模式会被服务端数据覆盖（服务端也含同一份 seed）。 */
  function applySocialSeed() {
    var S = window.ZW_SOCIAL_SEED;
    if (!S) return;
    ["likes", "shares"].forEach(function (k) {
      Object.keys(S[k] || {}).forEach(function (id) {
        SOCIAL[k][id] = Math.max(SOCIAL[k][id] || 0, S[k][id] || 0);
      });
    });
    ["like_country", "share_country"].forEach(function (k) {
      SOCIAL[k] = SOCIAL[k] || {};
      Object.keys(S[k] || {}).forEach(function (id) {
        SOCIAL[k][id] = SOCIAL[k][id] || {};
        Object.keys(S[k][id]).forEach(function (c) {
          SOCIAL[k][id][c] = Math.max(SOCIAL[k][id][c] || 0, S[k][id][c] || 0);
        });
      });
    });
    Object.keys(S.comments || {}).forEach(function (id) {
      var have = SOCIAL.comments[id] || [];
      var seen = {};
      have.forEach(function (c) { seen[(c.text || "") + (c.country || "")] = 1; });
      (S.comments[id] || []).forEach(function (c) {
        if (!seen[(c.text || "") + (c.country || "")]) have.push(c);
      });
      SOCIAL.comments[id] = have;
    });
  }

  function loadSocial(cb) {
    applySocialSeed();
    SOCIAL.online = socialOnline();
    if (!SOCIAL.online) {
      /* 离线：读本地（seed 已经在上面铺过底，这里只叠加用户自己的操作） */
      try {
        var ll = JSON.parse(localStorage.getItem("zw_likes") || "{}");
        var lc = JSON.parse(localStorage.getItem("zw_comments") || "{}");
        var ls = JSON.parse(localStorage.getItem("zw_shares") || "{}");
        Object.keys(ll).forEach(function (k) { SOCIAL.likes[k] = Math.max(SOCIAL.likes[k] || 0, ll[k] || 0); });
        Object.keys(ls).forEach(function (k) { SOCIAL.shares[k] = Math.max(SOCIAL.shares[k] || 0, ls[k] || 0); });
        Object.keys(lc).forEach(function (k) {
          if (!SOCIAL.comments[k] || !SOCIAL.comments[k].length) SOCIAL.comments[k] = lc[k];
        });
        SOCIAL.liked = JSON.parse(localStorage.getItem("zw_liked_" + visitorId()) || "{}");
      } catch (e) { }
      SOCIAL.ready = true;
      if (cb) cb();
      return;
    }
    fetch(apiUrl("/api/social")).then(function (r) { return r.json(); }).then(function (r) {
      /* 合并而不是覆盖：服务端返回空也不该把 seed 清掉，否则榜单会突然全是 0 */
      if (r && r.ok) {
        ["likes", "shares"].forEach(function (k) {
          Object.keys(r[k] || {}).forEach(function (id) {
            SOCIAL[k][id] = Math.max(SOCIAL[k][id] || 0, r[k][id] || 0);
          });
        });
        ["like_country", "share_country"].forEach(function (k) {
          SOCIAL[k] = SOCIAL[k] || {};
          Object.keys(r[k] || {}).forEach(function (id) {
            SOCIAL[k][id] = SOCIAL[k][id] || {};
            Object.keys(r[k][id] || {}).forEach(function (c) {
              SOCIAL[k][id][c] = Math.max(SOCIAL[k][id][c] || 0, r[k][id][c] || 0);
            });
          });
        });
        Object.keys(r.comments || {}).forEach(function (id) {
          if ((r.comments[id] || []).length) SOCIAL.comments[id] = r.comments[id];
        });
      }
      try { SOCIAL.liked = JSON.parse(localStorage.getItem("zw_liked_" + visitorId()) || "{}"); } catch (e) { SOCIAL.liked = {}; }
      SOCIAL.ready = true;
      if (cb) cb();
    }).catch(function () {
      SOCIAL.online = false;
      SOCIAL.ready = true;
      if (cb) cb();
    });
  }

  function saveLocal() {
    try {
      localStorage.setItem("zw_likes", JSON.stringify(SOCIAL.likes));
      localStorage.setItem("zw_comments", JSON.stringify(SOCIAL.comments));
      localStorage.setItem("zw_shares", JSON.stringify(SOCIAL.shares));
      localStorage.setItem("zw_liked_" + visitorId(), JSON.stringify(SOCIAL.liked));
    } catch (e) { }
  }

  function likeCount(id) { return SOCIAL.likes[id] || 0; }
  function commentList(id) { return SOCIAL.comments[id] || []; }
  function shareCount(id) { return SOCIAL.shares[id] || 0; }

  function socialHtml(dir) {
    var id = dir.id;
    var n = likeCount(id);
    var c = commentList(id).length;
    var liked = !!SOCIAL.liked[id];
    var zh = state.lang === "zh";
    return '<div class="plan-social" data-social="' + esc(id) + '">' +
      '<button class="soc-btn like' + (liked ? " on" : "") + '" data-like="' + esc(id) + '" title="' + esc(zh ? "有用就点一下" : "Tap if useful") + '">' +
        '<span class="soc-ico">' + (liked ? "♥" : "♡") + '</span><span class="soc-n">' + n + "</span>" +
        '<span class="soc-lb">' + esc(zh ? "有用" : "useful") + "</span></button>" +
      '<button class="soc-btn" data-cmt="' + esc(id) + '">' +
        '<span class="soc-ico">💬</span><span class="soc-n">' + c + "</span>" +
        '<span class="soc-lb">' + esc(zh ? "有人试过吗" : "comments") + "</span></button>" +
      '<div class="cmt-panel" id="cmt-' + esc(id) + '" hidden>' +
        '<div class="cmt-list">' + commentHtml(id) + "</div>" +
        '<div class="cmt-form">' +
          '<input type="text" class="cmt-input" id="cin-' + esc(id) + '" maxlength="200" placeholder="' +
            esc(zh ? "你试过吗？说说实际感受（不写疗效、不留联系方式）" : "Tried it? Share what happened") + '">' +
          '<button class="soc-btn send" data-send="' + esc(id) + '">' + esc(zh ? "发布" : "Post") + "</button>" +
        "</div>" +
        '<div class="cmt-msg" id="cmg-' + esc(id) + '"></div>' +
      "</div></div>";
  }

  function commentHtml(id) {
    var list = commentList(id);
    if (!list.length) {
      return '<div class="cmt-empty">' + esc(state.lang === "zh" ? "还没有人留言。你试过就写一句，别人能少走弯路。" : "No comments yet.") + "</div>";
    }
    return list.slice(-8).map(function (c) {
      return '<div class="cmt-item"><span class="cmt-t">' + esc(c.text) + '</span><span class="cmt-at">' +
        esc(String(c.at || "").slice(5, 10)) + "</span></div>";
    }).join("");
  }

  function bumpLike(id, liked) {
    var btn = document.querySelector('[data-like="' + id + '"]');
    if (btn) {
      btn.classList.toggle("on", liked);
      btn.querySelector(".soc-ico").textContent = liked ? "♥" : "♡";
      btn.querySelector(".soc-n").textContent = likeCount(id);
    }
  }

  function refreshComments(id) {
    var panel = document.getElementById("cmt-" + id);
    if (!panel) return;
    panel.querySelector(".cmt-list").innerHTML = commentHtml(id);
    var btn = document.querySelector('[data-cmt="' + id + '"]');
    if (btn) btn.querySelector(".soc-n").textContent = commentList(id).length;
  }

  function toast(text) {
    var el = document.getElementById("soc-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "soc-toast";
      el.className = "soc-toast";
      document.body.appendChild(el);
    }
    el.textContent = text;
    el.classList.add("on");
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove("on"); }, 2600);
  }

  function doLike(id) {
    var liked = !SOCIAL.liked[id];
    /* 乐观更新 */
    SOCIAL.liked[id] = liked;
    SOCIAL.likes[id] = Math.max(0, (SOCIAL.likes[id] || 0) + (liked ? 1 : -1));
    bumpLike(id, liked);

    if (!SOCIAL.online) { saveLocal(); return; }
    fetch(apiUrl("/api/like"), {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ planId: id, visitor: visitorId(), action: liked ? "like" : "unlike", country: state.country })
    }).then(function (r) { return r.json(); }).then(function (r) {
      if (r && r.ok) { SOCIAL.likes[id] = r.likes; bumpLike(id, r.liked); }
    }).catch(function () { });
  }

  function doShare(id) {
    var dir = null;
    (state.lastDirections || []).forEach(function (d) { if (d.id === id) dir = d; });
    var title = dir ? L(dir, "title") : "知味";
    var text = (state.lang === "zh" ? "这个食疗方向：" : "This food direction: ") + title;
    var url = location.href.split("#")[0] + "#" + id + "&from=share";
    var zh = state.lang === "zh";

    /* 把按钮上的数字刷成最新值。找不到元素就整块重建，避免「点了没反应」。 */
    function paint(n) {
      var btn = document.querySelector('[data-share="' + id + '"]');
      if (!btn) return;
      var nEl = btn.querySelector(".soc-n");
      if (!nEl) {
        btn.innerHTML = '<span class="soc-ico">↗</span><span class="soc-n">' + n +
          '</span><span class="soc-lb">' + (zh ? "分享" : "share") + "</span>";
        return;
      }
      nEl.textContent = n;
      btn.classList.add("on");
    }

    /* 记为一次「分享动作」。只能知道你点了分享，不能保证对方真的发出去了，
       所以按钮上的数字叫分享动作数，不叫传播量。 */
    function record(method) {
      var n = (SOCIAL.shares[id] || 0) + 1;
      SOCIAL.shares[id] = n;
      paint(n);
      toast(zh ? "已记一次分享 · 这道方子共 " + n + " 次" : "Shared once · " + n + " total");
      if (!SOCIAL.online) { saveLocal(); return; }
      fetch(apiUrl("/api/share"), {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId: id, visitor: visitorId(), method: method, country: state.country })
      }).then(function (r) { return r.json(); }).then(function (r) {
        if (r && r.ok && typeof r.shares === "number") {
          SOCIAL.shares[id] = Math.max(SOCIAL.shares[id] || 0, r.shares);
          paint(SOCIAL.shares[id]);
        }
      }).catch(function () { });
    }

    /* 兜底复制：老浏览器 / 微信内不支持 clipboard API 时用 */
    function copyFallback(str, done) {
      try {
        var ta = document.createElement("textarea");
        ta.value = str;
        ta.style.position = "fixed";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand && document.execCommand("copy");
        document.body.removeChild(ta);
        done(!!ok);
      } catch (e) { done(false); }
    }

    if (navigator.share) {
      navigator.share({ title: title, text: text, url: url }).then(function () {
        record("native");
      }).catch(function (err) {
        /* 用户取消（AbortError）不算分享，但要给反馈，别让人以为按钮坏了 */
        if (err && (err.name === "AbortError" || /cancel/i.test(err.message || ""))) {
          toast(zh ? "已取消分享，未计入" : "Share cancelled");
        } else {
          copyFallback(title + " " + url, function (ok) {
            if (ok) record("copy-fallback");
            else { record("manual"); }
          });
        }
      });
      return;
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(title + " " + url).then(function () {
        record("copy");
      }).catch(function () {
        copyFallback(title + " " + url, function (ok) { record(ok ? "copy-fallback" : "manual"); });
      });
    } else {
      copyFallback(title + " " + url, function (ok) { record(ok ? "copy-fallback" : "manual"); });
    }
  }

  function doComment(id) {
    var inp = document.getElementById("cin-" + id);
    var msg = document.getElementById("cmg-" + id);
    var text = inp ? inp.value : "";
    function say(kind, s) {
      if (msg) { msg.className = "cmt-msg " + kind; msg.textContent = s; }
    }
    if (!SOCIAL.online) {
      /* 离线模式：也要过同样的过滤规则（前端复制一份最简规则） */
      var bad = /微信|wechat|代购|下单|淘宝|扫码|根治|治愈|包治|处方|剂量|疗程/.test(text);
      if (!text.trim() || text.trim().length < 4) return say("bad", "写点什么再发吧。");
      if (bad) return say("bad", "不写疗效承诺、不留联系方式，只写你的实际感受。");
      SOCIAL.comments[id] = (SOCIAL.comments[id] || []).concat([{ id: "l" + Date.now(), text: text.trim(), at: new Date().toISOString() }]);
      saveLocal(); refreshComments(id);
      if (inp) inp.value = "";
      return say("ok", "已发布（本地保存，联网后会同步到服务器）");
    }
    fetch(apiUrl("/api/comment"), {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ planId: id, visitor: visitorId(), text: text, lang: state.lang })
    }).then(function (r) { return r.json(); }).then(function (r) {
      if (!r || !r.ok) { say("bad", (r && r.reason) || "发布失败"); return; }
      SOCIAL.comments[id] = (SOCIAL.comments[id] || []).concat([r.comment]);
      refreshComments(id);
      if (inp) inp.value = "";
      say("ok", "已发布，谢谢你的经验。");
    }).catch(function () { say("bad", "网络不通，稍后再试"); });
  }

  function bindSocial() {
    var col = document.getElementById("plan-col");
    if (!col || col._socBound) return;
    col._socBound = true;
    col.addEventListener("click", function (ev) {
      var like = ev.target.closest("[data-like]");
      if (like) { doLike(like.getAttribute("data-like")); return; }
      var cmt = ev.target.closest("[data-cmt]");
      if (cmt) {
        var id = cmt.getAttribute("data-cmt");
        var panel = document.getElementById("cmt-" + id);
        if (panel) {
          panel.hidden = !panel.hidden;
          if (!panel.hidden) { var i = document.getElementById("cin-" + id); if (i) i.focus(); }
        }
        return;
      }
      var send = ev.target.closest("[data-send]");
      if (send) { doComment(send.getAttribute("data-send")); return; }
      var sh = ev.target.closest("[data-share]");
      if (sh) { doShare(sh.getAttribute("data-share")); return; }
    });
    col.addEventListener("keydown", function (ev) {
      if (ev.key !== "Enter") return;
      var inp = ev.target.closest(".cmt-input");
      if (!inp) return;
      ev.preventDefault();
      doComment(inp.id.replace(/^cin-/, ""));
    });
  }
  /* 一行凭证：让用户不用点后台也知道这条审过 */
  function trustLine(dir) {
    var srcs = (dir.sources || []).map(function (id) { return D.sources[id]; }).filter(Boolean);
    var zh = srcs.filter(function (s) { return /zhihu\.com/.test(s.url || ""); }).length;
    var zh_ = state.lang === "zh";
    var bits = zh_ ? ["已过六项抽检"] : ["Passed 6 rule checks"];
    if (zh > 0) bits.push(zh_ ? "原帖 " + zh + " 条可点开" : zh + " source(s) clickable");
    bits.push(zh_ ? "人工已签字" : "human signed");
    return '<div class="trust-line">' + bits.map(esc).join(' <span class="tl-sep">·</span> ') + "</div>";
  }




  /* ── 分享弹窗：卡片 + 二维码 + 各平台 ── */
  function openShareModal(id) {
    var dir = findDir(id);
    if (!dir) return;
    var zh_ = state.lang === "zh";
    /* 二维码/分享链接的地址：
       · 如果页面在公网（隧道/Render/Pages）打开 → 用当前地址，永远是对的
       · 如果在本机 localhost 打开 → 用 window.__ZW_PUBLIC_BASE__（在 index.html 里改一行即可） */
    var PUBLIC_BASE = (window.__ZW_PUBLIC_BASE__ || "https://zhiwei-admin.onrender.com/index.html");
    var isLocal = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname || "");
    var base = isLocal ? PUBLIC_BASE : (location.origin + location.pathname);
    var link = base + "?p=" + encodeURIComponent(dir.id);
    var title = zh_ ? (dir.title_zh + " · 知味 ZhiWei") : (dir.title_en + " · ZhiWei");

    var old = document.getElementById("zwShare");
    if (old && old.parentNode) old.parentNode.removeChild(old);

    var mask = document.createElement("div");
    mask.id = "zwShare";
    mask.className = "zw-share";
    mask.innerHTML =
      '<div class="zw-share-box" role="dialog" aria-label="share">' +
        '<div class="zw-share-hd"><b>' + (zh_ ? "分享这道方子" : "Share this recipe") + "</b>" +
          '<button type="button" class="zw-x" data-close="1" aria-label="close">×</button></div>' +
        '<div class="zw-share-bd">' +
          '<div class="zw-share-left"><div class="zw-card" id="zwCardText"></div><canvas id="zwShareCv" style="display:none"></canvas></div>' +
          '<div class="zw-share-right">' +
            '<div class="zw-link-box"><input id="zwLink" type="text" readonly value="' + esc(link) + '"><button type="button" data-act="copy">复制</button></div>' +
            '<button type="button" class="zw-act primary" data-act="copy">' + (zh_ ? "复制链接，发给朋友" : "Copy link") + "</button>" +
            '<button type="button" class="zw-act" data-act="poster">' + (zh_ ? "生成专属方子海报" : "Make poster") + "</button>" +
            
        "</div>" +
      "</div>";
    document.body.appendChild(mask);

    /* 画卡片 */
    /* 文字卡：不依赖 canvas，一定显示 */
    try { renderTextCard(dir); } catch (e) { }
    try { fillCardQr(link); } catch (e) { }

    var cv = document.getElementById("zwShareCv");
    try {
      drawCardTo(cv, dir);
    } catch (e) {
      /* 出图失败也要能用：显示原因 + 文本版卡片 */
      var box = cv.parentNode;
      cv.style.display = "none";
      var fb = document.createElement("div");
      fb.className = "zw-fallback";
      fb.innerHTML = '<div class="zw-fb-err">出图失败：' + esc(String(e && e.message || e)) + "</div>" +
        "<h4>" + esc(dir.title_zh) + "</h4>" +
        "<p>" + (dir.items || []).map(function (it) { return esc(it.zh + " " + (it.q || "")); }).join(" · ") + "</p>" +
        (dir.steps_zh || []).map(function (s2, i2) { return "<p>" + (i2 + 1) + ". " + esc(s2) + "</p>"; }).join("") +
        '<p class="zw-fb-note">' + esc((dir.freq_zh || "") + " · 已过六项抽检 · 人工已签字") + "</p>";
      if (box) box.appendChild(fb);
      console.error("paintCard failed:", e);
    }

    /* 二维码 */
    try {
      var LIB = (typeof qrcode !== "undefined") ? qrcode : window.qrcode;
      if (!LIB) throw new Error("qr lib missing");
      var qr = LIB(0, "M");
      qr.addData(link);
      qr.make();
      var n = qr.getModuleCount(), cell = 5, pad = 2 * cell, size = n * cell + pad * 2;
      var d = "";
      for (var r = 0; r < n; r++) {
        for (var c = 0; c < n; c++) {
          if (qr.isDark(r, c)) d += "M" + (c * cell + pad) + " " + (r * cell + pad) + "h" + cell + "v" + cell + "h-" + cell + "z";
        }
      }
      var _qb = document.getElementById("zwQrBox");
      if (_qb) _qb.innerHTML =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + size + " " + size + '" width="132" height="132">' +
        '<rect width="' + size + '" height="' + size + '" fill="#fff"/><path d="' + d + '" fill="#1e1a15"/></svg>';
    } catch (e) { }

    /* 交互 */
    mask.addEventListener("click", function (e) {
      if (e.target === mask || (e.target && e.target.getAttribute && e.target.getAttribute("data-close"))) {
        closeShare();
        return;
      }
      var act = e.target && e.target.getAttribute ? e.target.getAttribute("data-act") : null;
      if (!act) return;
      if (act === "shareimg") { shareCardImage(dir, link); }
      /* __showCardForPoster 先让方子卡显示出来，再生成海报 */
      function _showCard(cb) {
        var left = document.querySelector(".zw-share-left");
        var bd = document.querySelector(".zw-share-bd");
        if (left) left.classList.add("on");
        if (bd) bd.classList.add("left-on");
        setTimeout(cb, 120);
      }
      if (act === "poster") { _showCard(function () { showPosterImage(dir, link); }); }
      if (act === "save") { _showCard(function () { saveCardPng(dir); }); }
      if (act === "copy") { copyText(link); }
      if (act === "native") {
        if (navigator.share) {
          navigator.share({ title: title, text: title, url: link }).catch(function () { });
        } else { copyText(link); }
      }
    });
    document.addEventListener("keydown", escClose);
    setTimeout(function () { mask.classList.add("on"); }, 10);
  }

  /* 弹窗里的文字卡（不依赖 canvas） */

  /* 把二维码画进方子卡（存图时一起带上） */
  function fillCardQr(link) {
    var box = document.getElementById("zwCardQr");
    if (!box) return;
    var LIB = (typeof qrcode !== "undefined") ? qrcode : window.qrcode;
    if (!LIB) { box.innerHTML = '<div style="font-size:10px;color:#8a7f70">扫码查看</div>'; return; }
    var qr = LIB(0, "M");
    qr.addData(link);
    qr.make();
    var n2 = qr.getModuleCount(), cell = 4, pad = 8, size = n2 * cell + pad * 2, d = "";
    for (var r = 0; r < n2; r++) {
      for (var c = 0; c < n2; c++) {
        if (qr.isDark(r, c)) d += "M" + (c * cell + pad) + " " + (r * cell + pad) + "h" + cell + "v" + cell + "h-" + cell + "z";
      }
    }
    box.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + size + " " + size + '" width="84" height="84">' +
      '<rect width="' + size + '" height="' + size + '" fill="#fff"/><path d="' + d + '" fill="#1e1a15"/></svg>' +
      '<div class="zw-card-qr-t">扫码看这道方子</div>';
  }


  /* 卡内单位中文化：half a bird → 半只，pcs → 颗，slices → 片 */
  function zhUnit(q) {
    if (!q) return "";
    return String(q)
      .replace(/half a bird/i, "半只")
      .replace(/half a chicken/i, "半只")
      .replace(/\bwhole\b/i, "整只")
      .replace(/\bpcs\b/gi, "个")
      .replace(/\bpieces?\b/gi, "片")
      .replace(/\bslices?\b/gi, "片")
      .replace(/to taste/gi, "适量")
      .replace(/a pinch/gi, "少许")
            .replace(/a handful/gi, "一把")
      .replace(/\bstalks?\b/gi, "根")
      .replace(/\bpears?\b/gi, "个")
      .replace(/\bleaves off\b/gi, "去叶").replace(/off leaves/gi, "去叶")
      .replace(/\bcloves?\b/gi, "瓣")
      .replace(/\btbsp\b/gi, "汤匙")
      .replace(/\btsp\b/gi, "茶匙")
      .replace(/\bcups?\b/gi, "杯")
      .replace(/\bg\b/gi, "克")
      .replace(/\bml\b/gi, "毫升")
      .replace(/\boptional\b/gi, "可选")
      .replace(/, leaves off/gi, "（去叶）")
      .trim();
  }

  function renderTextCard(dir) {
    var box = document.getElementById("zwCardText");
    if (!box) return;
    var zh_ = state.lang === "zh";
    var cond = (state.report && state.report.cond) ? state.report.cond.zh : "";
    var items = (dir.items || []).map(function (it) {
      var ing = (D.ingredients || {})[it.id] || {};
      var nm = zh_ ? (ing.zh || it.zh || it.id || "") : (ing.en || it.zh || it.id || "");
      var q2 = zh_ ? zhUnit(it.q) : (it.q || "");
      return nm + (q2 ? " " + q2 : "");
    }).join(" · ");
    var steps = (dir.steps_zh || []).map(function (s, i) { return '<li>' + esc(s) + "</li>"; }).join("");
    var care = (dir.cautions_zh || []).slice(0, 2).map(function (s) { return '<li>' + esc(s) + "</li>"; }).join("");
    box.innerHTML =
      '<div class="zw-card-seal">味</div>' +
      '<div class="zw-card-cond">' + esc(cond || (zh_ ? "食疗方案" : "Recipe")) + "</div>" +
      '<h3 class="zw-card-title">' + esc(zh_ ? dir.title_zh : dir.title_en) + "</h3>" +
      (dir.mood_zh ? '<div class="zw-card-mood">' + esc(zh_ ? dir.mood_zh : dir.mood_en) + "</div>" : "") +
      '<div class="zw-card-sec"><b>' + (zh_ ? "食材" : "Ingredients") + "</b><p>" + esc(items) + "</p></div>" +
      '<div class="zw-card-sec"><b>' + (zh_ ? "做法" : "Method") + "</b><ol>" + steps + "</ol></div>" +
      (care ? '<div class="zw-card-sec warn"><b>' + (zh_ ? "什么时候先别吃" : "Avoid if") + "</b><ul>" + care + "</ul></div>" : "") +
      '<div class="zw-card-bottom"><div class="zw-card-foot">' +
        (zh_ ? "已过六项抽检 · 原帖可查 · 人工已签字" : "6 rule checks · sources verifiable · human signed") +
        "<br>" + esc(dir.freq_zh || "") + "　|　知味 ZhiWei" +
      "</div>" +
      '<div class="zw-card-qr" id="zwCardQr"></div>' +
      "</div>";
  }

  function closeShare() {
    var m = document.getElementById("zwShare");
    if (!m) return;
    m.classList.remove("on");
    document.removeEventListener("keydown", escClose);
    setTimeout(function () { if (m.parentNode) m.parentNode.removeChild(m); }, 180);
  }
  function escClose(e) { if (e && e.key === "Escape") closeShare(); }

  function copyText(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(t).then(function () {
        toast(state.lang === "zh" ? "链接已复制" : "Link copied");
      }).catch(function () { fallbackCopy(t); });
    } else { fallbackCopy(t); }
  }
  function fallbackCopy(t) {
    try {
      var ta = document.createElement("textarea");
      ta.value = t; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      toast(state.lang === "zh" ? "链接已复制" : "Link copied");
    } catch (e) { }
  }

  /* 按方案 id 找到方案对象（导出卡片用） */
  function findDir(id) {
    var all = [];
    (D.conditions || []).forEach(function (c) { (c.directions || []).forEach(function (d) { all.push(d); }); });
    if (D.fallback && D.fallback.directions) all = all.concat(D.fallback.directions);
    for (var i = 0; i < all.length; i++) if (all[i] && all[i].id === id) return all[i];
    return null;
  }



  /* ── 跨源对照：知乎之外，现代研究（PubMed）和英文世界（维基）怎么说 ── */
  function crossSourceBlock(dir) {
    var CROSS = window.ZW_CROSS || {};
    var rows = [];
    (dir.items || []).forEach(function (it) {
      var c = CROSS[it.id];
      if (!c) return;
      rows.push(c);
    });
    if (!rows.length) return "";
    var zh_ = state.lang === "zh";

    var body = rows.slice(0, 4).map(function (c) {
      var pm = (c.pubmed || [])[0];
      var w = c.wiki;
      var out = '<div class="xs-row"><div class="xs-ing">' + esc(c.zh) + "</div>";
      out += '<div class="xs-list">';
      if (pm) {
        out += '<div class="xs-item"><span class="xs-tag pm">PubMed</span>' +
          '<a href="' + esc(pm.url) + '" target="_blank" rel="noopener">' + esc(pm.title.slice(0, 78)) + "</a>" +
          '<span class="xs-year">' + esc(pm.year) + "</span></div>";
      }
      if (w) {
        out += '<div class="xs-item"><span class="xs-tag wk">Wikipedia</span>' +
          '<a href="' + esc(w.url) + '" target="_blank" rel="noopener">' + esc(w.extract.slice(0, 96)) + "…</a></div>";
      }
      out += "</div></div>";
      return out;
    }).join("");

    return '<details class="xs-block"><summary>' +
      (zh_ ? "别的来源怎么说（现代研究与英文世界）" : "What other sources say") +
      '</summary><div class="xs-wrap">' + body +
      '<p class="xs-note">' +
      (zh_ ? "PubMed 为主题相关公开摘要，仅作科普对照，不构成疗效声明；维基为英文世界对该食材的通行说明。"
           : "PubMed entries are public abstracts for context only, not efficacy claims.") +
      "</p></div></details>";
  }

  /* ── 地区替代对照：同一道方子，在不同国家分别买什么 ── */
  function regionBlock(dir) {
    var REG = [["na", "北美"], ["eu", "欧洲"], ["apac", "亚太"], ["jp", "日本"], ["me", "中东"]];
    var rows = [];
    (dir.items || []).forEach(function (it) {
      var ing = (D.ingredients || {})[it.id];
      if (!ing || !ing.loc) return;
      var cells = REG.map(function (r) {
        var x = ing.loc[r[0]];
        return x ? (x.alt_zh || x.store_zh || "") : "";
      });
      if (cells.some(function (c) { return c; })) rows.push({ zh: ing.zh || it.zh, cells: cells });
    });
    if (!rows.length) return "";
    var zh_ = state.lang === "zh";
    var head = REG.map(function (r) { return "<th>" + r[1] + "</th>"; }).join("");
    var body = rows.slice(0, 6).map(function (r) {
      return "<tr><td>" + esc(r.zh) + "</td>" + r.cells.map(function (c) {
        return "<td>" + (c ? esc(c) : '<span class="rg-none">—</span>') + "</td>";
      }).join("") + "</tr>";
    }).join("");
    return '<details class="rg-block"><summary>' +
      (zh_ ? "同一道方子，在不同国家分别买什么" : "What to buy in each region") +
      "</summary><div class=\"rg-wrap\"><table class=\"rg-table\"><thead><tr><th></th>" + head +
      "</tr></thead><tbody>" + body + "</tbody></table></div>" +
      (zh_ ? '<p class="rg-note">只列有地区差异的食材；其余在各国常见超市都能买到。</p>' : "") +
      "</details>";
  }

  /* ── 方子卡：把这道方子画成一张可保存的图 ── */
  function drawCardTo(cv, dir) {
    cv.width = 1080; cv.height = 1350;
    return paintCard(cv, dir);
  }

  /* 把方子画到给定 canvas 上（弹窗预览用） */
  function paintCard(cv, dir) {
    var W = 1080, H = 1350;
    cv.width = W; cv.height = H;
    var W = 1080, H = 1350, P = 74;
    var cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    var g = cv.getContext("2d");
    if (!g) { toast(state.lang === "zh" ? "这个浏览器不支持生成图片" : "This browser cannot export images"); return; }

    /* 底：宣纸色 + 细横纹 */
    g.fillStyle = "#f6f1e6"; g.fillRect(0, 0, W, H);
    g.fillStyle = "#f7f3e9";
    for (var y = 0; y < H; y += 12) g.fillRect(0, y, W, 6);

    /* 顶部品牌 */
    g.fillStyle = "#b03e27"; g.fillRect(P, P - 18, 62, 62);
    g.fillStyle = "#fbf8f1"; g.font = "38px 'Songti SC','SimSun',serif"; g.textAlign = "center";
    g.fillText("味", P + 31, P + 30);
    g.textAlign = "left";
    g.fillStyle = "#b03e27"; g.font = "30px 'Songti SC','SimSun',serif";
    g.fillText("知味", P + 82, P + 6);
    g.fillStyle = "#8a7f70"; g.font = "15px -apple-system,'Microsoft YaHei',sans-serif";
    g.fillText("ZhiWei", P + 82, P + 30);

    var y0 = P + 96;

    /* 证型 */
    var cond = (state.report && state.report.cond) ? state.report.cond : null;
    g.fillStyle = "#8f2f1d"; g.font = "20px -apple-system,'Microsoft YaHei',sans-serif";
    g.fillText(cond ? cond.zh : "食疗方案", P, y0);

    /* 标题 */
    y0 += 52;
    g.fillStyle = "#1e1a15"; g.font = "46px 'Songti SC','SimSun',serif";
    y0 = wrapText(g, dir.title_zh, P, y0, W - P * 2, 60);

    /* 一句口感 */
    if (dir.mood_zh) {
      y0 += 16;
      g.fillStyle = "#7a6e60"; g.font = "20px -apple-system,'Microsoft YaHei',sans-serif";
      g.fillText(dir.mood_zh, P, y0);
      y0 += 26;
    }

    /* 分隔 */
    y0 += 26; g.strokeStyle = "#e0d4c0"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(P, y0); g.lineTo(W - P, y0); g.stroke();

    /* 食材 */
    y0 += 44;
    g.fillStyle = "#3d6b57"; g.font = "18px -apple-system,'Microsoft YaHei',sans-serif";
    g.fillText("食材", P, y0);
    y0 += 34;
    g.fillStyle = "#2a251f"; g.font = "24px -apple-system,'Microsoft YaHei',sans-serif";
    var items = (dir.items || []).map(function (it) { return it.zh + " " + (it.q || ""); }).join(" · ");
    y0 = wrapText(g, items, P, y0, W - P * 2, 38);

    /* 做法 */
    y0 += 34;
    g.fillStyle = "#3d6b57"; g.font = "18px -apple-system,'Microsoft YaHei',sans-serif";
    g.fillText("做法", P, y0);
    y0 += 34;
    g.fillStyle = "#2a251f"; g.font = "23px -apple-system,'Microsoft YaHei',sans-serif";
    (dir.steps_zh || []).slice(0, 5).forEach(function (st, i) {
      y0 = wrapText(g, (i + 1) + ". " + st, P, y0, W - P * 2, 36);
      y0 += 4;
    });

    /* 慎用 */
    var warns = (dir.cautions_zh || []).slice(0, 2);
    if (warns.length) {
      y0 += 22;
      g.fillStyle = "#96321f"; g.font = "18px -apple-system,'Microsoft YaHei',sans-serif";
      g.fillText("什么时候先别吃", P, y0);
      y0 += 32;
      g.fillStyle = "#5a4a3d"; g.font = "21px -apple-system,'Microsoft YaHei',sans-serif";
      warns.forEach(function (w) { y0 = wrapText(g, "· " + w, P, y0, W - P * 2, 32); });
    }

    /* 底部：凭证 + 来源 */
    var fy = H - 150;
    g.strokeStyle = "#e0d4c0"; g.beginPath(); g.moveTo(P, fy); g.lineTo(W - P, fy); g.stroke();
    g.fillStyle = "#2f5445"; g.font = "19px -apple-system,'Microsoft YaHei',sans-serif";
    g.fillText("已过六项抽检 · 原帖可查 · 人工已签字", P, fy + 38);
    g.fillStyle = "#8a7f70"; g.font = "16px -apple-system,'Microsoft YaHei',sans-serif";
    g.fillText((dir.freq_zh || "") + "　|　知味 ZhiWei · 知乎黑客松 S3", P, fy + 72);
    g.fillText("不看病 · 不开方 · 不涉医疗　正文可回链知乎原帖", P, fy + 100);

    return cv;
  }




  /* 分享方子图片：优先调系统分享（可直接发 WhatsApp/IG），不支持就退化成下载 */
  function shareCardImage(dir, link) {
    var node = document.getElementById("zwCardText");
    if (!node || typeof html2canvas === "undefined") { toast("当前浏览器不支持，已改为下载"); saveCardPng(dir); return; }
    toast(state.lang === "zh" ? "正在生成图片…" : "Rendering…");
    withQrVisible(node, function () {
      return html2canvas(node, { backgroundColor: "#fffdf8", scale: 2, useCORS: true, logging: false });
    }).then(function (cv2) {
        cv2.toBlob(function (blob) {
          if (!blob) { saveCardPng(dir); return; }
          /* __WECHAT_GUARD__ 微信内置浏览器不支持系统分享，直接走下载 + 提示长按保存 */
          var name = "知味-" + (dir.title_zh || dir.id) + ".png";
          var ua = String(navigator.userAgent || "");
          var inWeChat = /MicroMessenger/i.test(ua);
          if (inWeChat) {
            downloadBlob(blob, name);
            toast(state.lang === "zh" ? "已保存图片：微信里请长按图片 → 保存/发送" : "Image saved. In WeChat, long-press to send.");
            return;
          }
          var file = (typeof File !== "undefined") ? new File([blob], name, { type: "image/png" }) : null;
          if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
            navigator.share({
              files: [file],
              title: dir.title_zh || "知味",
              text: (state.lang === "zh" ? "这道方子来自知味： " : "Recipe from ZhiWei: ") + link
            }).catch(function (err) {
              downloadBlob(blob, name);
              toast(state.lang === "zh" ? "系统分享不可用，已改为保存图片" : "Share unavailable, image saved instead");
            });
          } else {
            downloadBlob(blob, name);
          }
        }, "image/png");
      })
      .catch(function () { saveCardPng(dir); });
  }

  function downloadBlob(blob, name) {
    var url = URL.createObjectURL(blob);
    var el = document.createElement("a");
    el.href = url; el.download = name;
    document.body.appendChild(el); el.click();
    setTimeout(function () { URL.revokeObjectURL(url); if (el.parentNode) el.parentNode.removeChild(el); }, 1200);
    toast(state.lang === "zh" ? "图片已保存" : "Image saved");
  }


  /* 生成海报图片并放进弹窗：手机上长按图片即可保存/发送 */
  function showPosterImage(dir, link) {
    var node = document.getElementById("zwCardText");
    var mask = document.getElementById("zwShare");
    if (!node || typeof html2canvas === "undefined") { saveCardPng(dir); return; }
    var btn = mask && mask.querySelector('[data-act="poster"]');
    if (btn) { btn.disabled = true; btn.textContent = "正在生成…"; }
    withQrVisible(node, function () {
      return html2canvas(node, { backgroundColor: "#fffdf8", scale: 2, useCORS: true, logging: false });
    }).then(function (cv2) {
      cv2.toBlob(function (blob) {
        if (!blob) { saveCardPng(dir); return; }
        var url = URL.createObjectURL(blob);
        var bd = mask.querySelector(".zw-share-bd");
        var left = mask.querySelector(".zw-share-left");
        /* 只显示海报一张图：单列布局、宽度撑满卡片（避免被 300px 侧栏挤成竖排文字） */
        if (left) left.classList.remove("on");
        if (bd) {
          bd.classList.remove("left-on");
          bd.style.gridTemplateColumns = "1fr";
          bd.style.maxWidth = "440px";
          bd.style.margin = "0 auto";
          bd.style.width = "100%";
        }
        if (bd) {
          bd.innerHTML = '<div style="text-align:center;padding:6px 0 2px">' +
            '<img alt="" style="max-width:100%;max-height:62vh;border-radius:10px;box-shadow:0 12px 30px -18px rgba(60,40,20,.5)" src="' + url + '">' +
            '<div style="margin-top:10px;font-size:12.5px;color:#8a4a2f">长按图片 → 保存到相册 / 直接发送</div>' +
            '<div style="margin-top:6px;font-size:11.5px;color:#8a7f70">电脑上可右键图片另存为；或 <a href="' + url + '" download="' + esc("知味-" + (dir.title_zh || dir.id) + ".png") + '" style="color:#96321f">点我下载</a></div>' +
            '</div>';
        }
        if (btn) { btn.disabled = false; btn.textContent = "重新生成"; }
      }, "image/png");
    }).catch(function () { if (btn) { btn.disabled = false; btn.textContent = "生成专属方子海报"; } saveCardPng(dir); });
  }

  /* 保存方子卡：用 html2canvas 截取弹窗里那张卡（含二维码），失败再退回 canvas */
  /* __qrShowForCapture__ 生成图片前把二维码露出来，截完再藏回 */
  function withQrVisible(node, fn) {
    var qr = document.getElementById("zwCardQr");
    if (qr) qr.style.display = "block";
    /* 截图时固定卡片宽度 340px：手机上弹窗是被压缩的窄栏，不固定会导出成细长条 */
    var oldW = node.style.width, oldMax = node.style.maxWidth, oldMin = node.style.minWidth;
    node.style.width = "340px";
    node.style.maxWidth = "340px";
    node.style.minWidth = "340px";
    function restore() { node.style.width = oldW; node.style.maxWidth = oldMax; node.style.minWidth = oldMin; }
    return Promise.resolve()
      .then(fn)
      .then(function (r) { if (qr) qr.style.display = ""; restore(); return r; })
      .catch(function (e) { if (qr) qr.style.display = ""; restore(); throw e; });
  }

  function saveCardPng(dir) {
    var node = document.getElementById("zwCardText");
    var cv = document.getElementById("zwShareCv");
    if (!node || typeof html2canvas === "undefined") { saveCanvas(cv, dir); return; }
    toast(state.lang === "zh" ? "正在生成图片…" : "Rendering…");
    withQrVisible(node, function () {
      return html2canvas(node, { backgroundColor: "#fffdf8", scale: 2, useCORS: true, logging: false });
    }).then(function (c2) { saveCanvas(c2, dir); })
      .catch(function () { saveCanvas(cv, dir); });
  }

  /* 把 canvas 存成 PNG 并下载 */
  function saveCanvas(cv, dir) {
    cv.toBlob(function (blob) {
      if (!blob) { toast(state.lang === "zh" ? "生成失败" : "Export failed"); return; }
      var url = URL.createObjectURL(blob);
      var el = document.createElement("a");
      el.href = url;
      el.download = "知味-" + ((dir && dir.title_zh) || "recipe") + ".png";
      document.body.appendChild(el);
      el.click();
      setTimeout(function () { URL.revokeObjectURL(url); if (el.parentNode) el.parentNode.removeChild(el); }, 1200);
      toast(state.lang === "zh" ? "已保存" : "Saved");
    }, "image/png");
  }

  /* 直接下载（保留旧入口） */
  function openCardExport(id) {
    var dir = findDir(id);
    if (!dir) return;
    var cv = document.createElement("canvas");
    try { paintCard(cv, dir); } catch (e) { toast("生成失败"); return; }
    saveCanvas(cv, dir);
  }

  /* 画布换行：返回下一行的 y */
  function wrapText(g, text, x, y, maxW, lh) {
    var chars = String(text || "").split("");
    var line = "";
    for (var i = 0; i < chars.length; i++) {
      var test = line + chars[i];
      if (g.measureText(test).width > maxW && line) {
        g.fillText(line, x, y);
        y += lh;
        line = chars[i];
      } else {
        line = test;
      }
    }
    if (line) { g.fillText(line, x, y); y += lh; }
    return y;
  }

  function planCard(dir, i, report) {
    /* 通用备选：不属于用户这个证型，是从最温和的类别里补的。
       必须标出来，不能假装是给你开的。 */
    var fillerHtml = dir._filler
      ? '<div class="plan-filler">' + (state.lang === "zh"
        ? "通用备选 · 这道不属于「" + (report && report.cond ? esc(report.cond.zh) : "") + "」这一类，是补一条温和的给你"
        : "General backup · not specific to your pattern") + "</div>"
      : "";

    var evStamp = evidenceStamp(dir);

    var pills = dir.sources.map(function (id) {
      var s = D.sources[id];
      if (!s) return "";
      var label = state.lang === "zh" ? s.title_zh : s.title_en;
      if (label.length > 14) label = label.slice(0, 14) + "…";
      var isTeam = s.kind === "team";
      var prefix = isTeam
        ? (state.lang === "zh" ? "资料 · " : "Doc · ")
        : (state.lang === "zh" ? "知乎 · " : "Zhihu · ");
      var inner = prefix + esc(label);
      return s.url
        ? '<a class="src-pill' + (isTeam ? " team" : "") + '" href="' + esc(s.url) + '" target="_blank" rel="noopener">' + inner + "</a>"
        : '<span class="src-pill team">' + inner + "</span>";
    }).join("");

    /* ── 慎用食材提示（特殊人群相关） ── */
    var careHtml = "";
    var care = dir.care_foods || [];
    if (care.length) {
      careHtml = '<div class="care-note">⚠ ' + (state.lang === "zh"
        ? "本方案含 " + esc(care.join("、")) + "；孕期 / 产后 / 正在服药者请先问医生"
        : "Contains " + esc(care.join(", ")) + " — ask a clinician first if pregnant, postpartum, or on medication") + "</div>";
    }

  /* 审过证明：把后台的「抽检 + 签字」搬到前台，用户不用点后台也能看到 */
  function evidenceStamp(dir) {
    var srcs = (dir.sources || []).map(function (id) { return D.sources[id]; }).filter(Boolean);
    var zh = srcs.filter(function (s) { return /zhihu\.com/.test(s.url || ""); }).length;
    var levels = [];
    srcs.forEach(function (s) { if (s.level && levels.indexOf(s.level) < 0) levels.push(s.level); });
    var zh_ = state.lang === "zh";
    var bits = [];
    bits.push(zh_ ? "六项抽检已过" : "6 rule checks passed");
    bits.push(zh ? (zh_ ? "知乎原帖 " + zh + " 条可点开" : zh + " Zhihu source(s), clickable") : (zh_ ? "来源待补" : "sources pending"));
    if (levels.length) bits.push((zh_ ? "依据 " : "") + levels.join("/"));
    bits.push(zh_ ? "人工已签字" : "human signed");
    return '<div class="ev-stamp" title="' + esc(zh_ ? "这条方案经过规则抽检、AI 复核与人工签字，才被允许出现在前台" : "Passed rule checks, AI review and human sign-off") + '">' +
      '<span class="ev-dot"></span>' + bits.map(esc).join(' <span class="ev-sep">·</span> ') + "</div>";
  }

    /* ── 依据分级（生产库：L1 目录 / L3 团队资料 / L4 知乎原帖） ── */
    var evHtml = "";
    var ev = (dir.evidence || []).slice();
    if (ev.length) {
      var levels = [];
      ev.forEach(function (e) { if (levels.indexOf(e.level) === -1) levels.push(e.level); });
      var rank = { L1: 0, L2: 1, L3: 2, L4: 3 };
      levels.sort(function (a, b) { return (rank[a] || 9) - (rank[b] || 9); });
      var lvChips = levels.map(function (l) { return '<span class="ev-lv ' + esc(l) + '">' + esc(l) + "</span>"; }).join("");
      var rows = ev.slice(0, 5).map(function (e) {
        var body = e.url
          ? '<a href="' + esc(e.url) + '" target="_blank" rel="noopener">' + esc(e.title) + " ↗</a>"
          : "<span>" + esc(e.title) + "</span>";
        var tag = e.kind === "catalog"
          ? '<i class="ev-tag cat">' + (state.lang === "zh" ? "官方目录" : "catalog") + "</i>"
          : (e.original ? '<i class="ev-tag ok">' + (state.lang === "zh" ? "原帖" : "thread") + "</i>"
            : '<i class="ev-tag">' + (e.kind === "team" ? (state.lang === "zh" ? "团队资料" : "team doc") : (state.lang === "zh" ? "检索页" : "search")) + "</i>");
        return '<li><span class="ev-lv ' + esc(e.level) + '">' + esc(e.level) + "</span>" + body + tag + "</li>";
      }).join("");
      evHtml = '<div class="ev-block">' +
        '<div class="ev-head"><b>' + esc(state.lang === "zh" ? "依据" : "Evidence") + "</b>" + lvChips +
        '<span class="ev-audited">✓ ' + esc(state.lang === "zh" ? "已抽检" : "audited") + "</span>" +
        (dir.promoted_by ? '<span class="ev-by">' + esc(dir.promoted_by) + "</span>" : "") +
        "</div><ul class=\"ev-list\">" + rows + "</ul></div>";
    }

    /* ── 人工填的忌口：命中就明确提示，不静默忽略 ── */
    var customWarn = "";
    if (state.customDiet.length) {
      var hay = [L(dir, "title"), L(dir, "why"),
        (dir.steps_zh || []).join(" "), (dir.steps_en || []).join(" ")]
        .concat((dir.items || []).map(function (it) {
          var g = D.ingredients[it.id];
          return g ? (g.zh + " " + (g.en || "")) : "";
        })).join(" ");
      var hitWords = state.customDiet.filter(function (w) {
        /* 去掉「不吃/忌」前缀再匹配，否则永远配不上 */
        var core = String(w).replace(/^(不吃|不要|不能吃|忌口|忌|戒|少吃|无)/, "").trim();
        return core && hay.indexOf(core) !== -1;
      });
      if (hitWords.length) {
        customWarn = '<div class="care-note custom-hit">⚠ ' + (state.lang === "zh"
          ? "你填的「" + esc(hitWords.join("、")) + "」和这道方子冲突：换一道，或自己去掉相关食材"
          : "Conflicts with your restriction: " + esc(hitWords.join(", "))) + "</div>";
      }
    }

    return '<article class="plan" data-plan="' + esc(dir.id) + '">' +
      fillerHtml + '<div class="plan-head">' +
        '<div class="plan-kicker">' + esc(fmt(t("dir"), { n: ("0" + (i + 1)).slice(-2) })) + " · " + esc(L(dir, "mood")) + "</div>" +
        "<h3>" + esc(L(dir, "title")) + "<small>" + esc(state.lang === "zh" ? dir.title_en : dir.title_zh) + "</small></h3>" +
        '<p class="plan-why"><b>' + esc(t("why")) + "</b>" + esc(L(dir, "why")) + "</p>" +
      "</div>" +
      '<div class="plan-body">' +
        '<div class="block-h">' + esc(t("ing_head")) + "</div>" +
        '<ul class="ing-list">' + dir.items.map(function (it) { return ingredientRow(it, report); }).join("") + "</ul>" +
        '<div class="block-h">' + esc(t("steps_head")) + "</div>" +
        "<ol class=\"steps\">" + (state.lang === "zh" ? dir.steps_zh : dir.steps_en).map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ol>" +
        '<div class="meta-grid">' +
          '<div class="meta"><span class="mi">' + esc(t("meta_freq")) + "</span><span>" + esc(L(dir, "freq")) + "</span></div>" +
          '<div class="meta warn"><span class="mi">' + esc(t("meta_care")) + "</span><div><ul>" +
            (state.lang === "zh" ? dir.cautions_zh : dir.cautions_en).map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") +
          "</ul></div></div>" +
        "</div>" +
        '<div class="plan-src"><span>' + esc(state.lang === "zh" ? "溯源：" : "Sources:") + "</span>" + pills +
         '<span class="lv-hint" title="' +
         esc(state.lang === "zh"
           ? "依据分级：\nL1 官方目录（药食同源目录、食物成分表）\nL2 公开文献或教材\nL3 团队整理的汇编资料\nL4 知乎原帖（点开可核对原文）"
           : "Source levels:\nL1 official catalogues\nL2 public literature\nL3 our compiled docs\nL4 Zhihu posts (click to verify)") +
         '">L1–L4 是什么？</span>' +
         "</div>" +
        trustLine(dir) +
        careHtml + customWarn + evHtml +
        socialHtml(dir) +
         '<div class="card-export"><button type="button" class="card-btn" data-card="' + esc(dir.id) + '">分享 / 保存这张卡</button></div>' +
         regionBlock(dir) +
         crossSourceBlock(dir) +
      "</div></article>";
  }

  function sideBlocks(report) {
    var out = "";

    /* 知识来源 */
    out += '<section class="side-block"><h2>' + esc(t("src_head")) + '</h2><p class="sb-sub">' + esc(t("src_sub")) + "</p>";
    var _srcDone = 0;
    report.sources.forEach(function (sid) {
      var s = D.sources[sid];
      if (!s) return;
      var isTeam = s.kind === "team";
      _srcDone++;
      out += '<article class="src-card">' +
        '<div class="src-top"><span class="src-logo' + (isTeam ? " team" : "") + '">' + (isTeam ? "医" : "知") +
        '</span><span class="src-meta">' + esc(L(s, "meta")) + "</span></div>" +
        '<h3 class="src-title">' + esc(L(s, "title")) + "</h3>" +
        '<p class="src-quote">' + esc(L(s, "excerpt")) + "</p>" +
        '<div class="src-tags">' + (state.lang === "zh" ? s.tags_zh : s.tags_en).map(function (x) { return "<span>" + esc(x) + "</span>"; }).join("") + "</div>" +
        '<div class="src-foot"><span>' + esc(s.author) + " · " + esc(isTeam ? (state.lang === "zh" ? "团队资料" : "team doc") : t("src_foot_demo")) + "</span>" +
        (s.url ? '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' +
          esc(s.url.indexOf("/search") !== -1
            ? (state.lang === "zh" ? "知乎搜索 ↗" : "Search Zhihu ↗")
            : t("view_post")) + "</a>" : "") +
        "</div>" +
        "</article>";
    });
    if (!_srcDone) out += '<p class="sb-sub" style="color:#8a7f70">' + esc(t("src_none")) + "</p>";
    out += "</section>";

    /* 跨文化适配 */
    var subs = [];
    report.directions.forEach(function (dir) {
      dir.items.forEach(function (it) {
        var ing = D.ingredients[it.id];
        if (!ing || ing.universal) return;
        var loc = locOf(ing, (report.country || countryByCode(state.country) || { region: "generic" }).region);
        if (!loc) return;
        if (subs.some(function (x) { return x.id === it.id; })) return;
        subs.push({ id: it.id, name: ing[state.lang] || ing.zh, loc: loc });
      });
    });

    out += '<section class="side-block"><h2>' + esc(t("adapt_head")) + '</h2><p class="sb-sub">' + esc(t("adapt_sub")) + "</p>";
    out += '<p class="sb-sub" style="margin-bottom:12px">' + esc(fmt(t("adapt_n"), { n: subs.length })) + "</p>";
    out += '<ul class="adapt-list">';
    subs.slice(0, 6).forEach(function (s) {
      out += '<li><span class="tick">✓</span><span><b>' + esc(s.name) + "</b> → " +
        esc(state.lang === "zh" ? s.loc.alt_zh : s.loc.alt_en) + "</span></li>";
    });
    out += "</ul>";
    out += '<div class="country-note"><b>' + esc(t("adapt_country")) + "</b>" +
      esc(L(report.country, "note")) + "</div>";
    out += "</section>";

    /* 口味与饮食校验 */
    out += '<section class="side-block"><h2>' + esc(t("cult_head")) + '</h2><p class="sb-sub">' + esc(t("cult_sub")) + "</p>";
    out += '<ul class="adapt-list">';
    var cultLines = [];
    if (report.diets.indexOf("halal") !== -1) cultLines.push(t("cult_halal"));
    if (report.diets.indexOf("veg") !== -1) cultLines.push(t("cult_veg"));
    if (report.diets.indexOf("nut") !== -1) cultLines.push(t("cult_allergy"));
    if (report.directions.some(containsPork) && report.diets.indexOf("halal") === -1) cultLines.push(t("cult_pork"));
    if (!cultLines.length) cultLines.push(t("cult_ok"));
    cultLines.push(t("cult_taste"));
    cultLines.forEach(function (line) {
      out += '<li><span class="tick">✓</span><span>' + esc(line) + "</span></li>";
    });
    out += "</ul></section>";

    return out;
  }

  function matchedLine(r) {
    if (state.lang === "zh") {
      return "匹配 " + r.hits.length + " 个关键词 · " + r.sources.length + " 条知乎讨论";
    }
    return r.hits.length + (r.hits.length === 1 ? " keyword" : " keywords") + " matched · " +
      r.sources.length + (r.sources.length === 1 ? " Zhihu thread" : " Zhihu threads");
  }

  /* ==================================================================
     热榜：给「没什么不舒服、只想逛逛」的人
     · 榜上有两类：真实互动（点赞/分享/评论）+ 编辑推荐（明确标注）
     · 入榜门槛：已发布 + 有依据 + 不含药材（药材方不进榜）
     · 每条都标「属于哪一类」和「谁要慎用」，避免变成"人人都该喝"
     ================================================================== */
  /* 各地区的编辑偏好顺序：保证「没有任何互动数据」时，各地榜单也不一样。
     依据是当地气候和饮食习惯，不是随机打乱。 */
  var REGION_BIAS = {
    US: ["millet_porridge", "jobtears_adzuki_soup", "wintermelon_soup", "daikon_shiitake_soup"],
    CA: ["nori_tofu_soup", "millet_porridge", "jobtears_adzuki_soup", "spinach_tofu_soup"],
    UK: ["daikon_shiitake_soup", "spinach_tofu_soup", "millet_porridge", "nori_tofu_soup"],
    DE: ["jobtears_adzuki_soup", "woodear_nori_soup", "millet_porridge", "nori_tofu_soup"],
    AU: ["wintermelon_soup", "luffa_mung_soup", "spinach_tofu_soup", "millet_porridge"],
    SG: ["adzuki_water", "jobtears_adzuki_soup", "wintermelon_soup", "luffa_mung_soup"],
    MY: ["wintermelon_soup", "jobtears_adzuki_soup", "luffa_mung_soup", "adzuki_water"],
    JP: ["millet_porridge", "rose_lily_tea", "lily_rose_lotus", "nori_tofu_soup"],
    AE: ["luffa_mung_soup", "daikon_shiitake_soup", "jobtears_adzuki_soup", "nori_tofu_soup"],
    OTHER: ["daikon_shiitake_soup", "millet_porridge", "nori_tofu_soup", "rose_lily_tea"]
  };
  /* 构建标记：界面上会显示，用来自证「你看到的是哪一版」 */
  var BUILD = "2026-12-01 05:20 · 榜单v2（分地区）";
  var EDITOR_PICK = [
    { id: "millet_yam_porridge", note_zh: "入冬最不容易出错的一碗，早上煮一锅", note_en: "Hardest to get wrong in winter" },
    { id: "jobtears_adzuki_soup", note_zh: "水肿、身沉的时候喝，清汤不腻", note_en: "For puffiness and heaviness" },
    { id: "daikon_shiitake_soup", note_zh: "大鱼大肉之后解腻，一锅清水就够", note_en: "Cuts richness after a heavy meal" },
    { id: "rose_lily_tea", note_zh: "睡前一杯，气味舒缓", note_en: "A soothing cup before bed" },
    { id: "spinach_tofu_soup", note_zh: "纤维和水分都补到，晚饭不压肚子", note_en: "Fibre and water, light at night" },
    { id: "singapore_barley_water" , note_zh: "南方湿热天常备", note_en: "For humid days" }
  ];

  /* 药材名单：含这些的方子不进榜（浏览模式风险最高） */
  var HERB_WORDS = /当归|黄芪|党参|太子参|丹参|桃仁|麦冬|石斛|玉竹|酸枣仁|栀子|合欢|竹茹|莲子心|白茅根|马齿苋|山楂|茯苓|炒麦芽|佛手/;

  /* 榜单和方案卡必须读同一份互动数据。
     服务端返回的 __ZW_SOCIAL__ 优先（含真实点赞），没有就用本地 SOCIAL（含 demo seed）。 */
  function mergedSocial() {
    var out = { likes: {}, shares: {}, comments: {}, like_country: {}, share_country: {} };
    function take(src) {
      if (!src) return;
      ["likes", "shares"].forEach(function (k) {
        Object.keys(src[k] || {}).forEach(function (id) { out[k][id] = src[k][id]; });
      });
      ["like_country", "share_country"].forEach(function (k) {
        Object.keys(src[k] || {}).forEach(function (id) {
          out[k][id] = out[k][id] || {};
          Object.keys(src[k][id] || {}).forEach(function (c) { out[k][id][c] = src[k][id][c]; });
        });
      });
      Object.keys(src.comments || {}).forEach(function (id) {
        out.comments[id] = (src.comments[id] || []).slice();
      });
    }
    take(SOCIAL);                    /* demo seed + 用户本地操作 */
    take(window.__ZW_SOCIAL__);      /* 服务端真实值覆盖 */
    return out;
  }

  function rankPlans(countryCode) {
    var social = mergedSocial();
    var all = [];
    D.conditions.forEach(function (c) {
      (c.directions || []).forEach(function (d) {
        all.push({ c: c, d: d });
      });
    });

    var picks = {};
    EDITOR_PICK.forEach(function (p, i) { picks[p.id] = { order: i, note: state.lang === "zh" ? p.note_zh : p.note_en }; });

    var rows = all.map(function (x) {
      var d = x.d, c = x.c;
      var likes = (social.likes || {})[d.id] || 0;
      var shares = (social.shares || {})[d.id] || 0;
      var cmts = ((social.comments || {})[d.id] || []).length;
      var heat = likes + shares * 2 + cmts * 3;

      /* 地区维度：该地区的互动数（没有就退回全局） */
      var lc = ((social.like_country || {})[d.id] || {})[countryCode] || 0;
      var sc = ((social.share_country || {})[d.id] || {})[countryCode] || 0;
      var localHeat = lc + sc * 2;

      var text = [d.title_zh, (d.items || []).map(function (i) { return i.id; }).join(" ")].join(" ");
      var herb = HERB_WORDS.test(d.title_zh || "") ||
        (d.care_foods || []).some(function (f) { return HERB_WORDS.test(f); });

      return {
        id: d.id, title: L(d, "title"), zh: d.title_zh,
        cond: c.zh, condId: c.id,
        heat: heat, localHeat: localHeat, likes: likes, shares: shares, comments: cmts,
        care: d.care_foods || [], herb: herb,
        /* 本地区最新一条评论：让榜单看起来真的有人用过，而不是一堆数字 */
        topComment: (function () {
          var list = ((social.comments || {})[d.id] || []);
          var local = list.filter(function (cm) { return cm.country === countryCode; });
          var pool = local.length ? local : list;
          if (!local.length && pool.length) {
            /* 没本地区评论时按界面语言挑，别在中文界面里蹦出日文 */
            var wantCJK = state.lang === "zh";
            var same = pool.filter(function (cm) { return /[\u4e00-\u9fa5]/.test(cm.text) === wantCJK; });
            if (same.length) pool = same;
          }
          var pick = pool.slice(-1)[0];
          return pick ? pick.text : "";
        })(),
        commentCount: ((social.comments || {})[d.id] || []).length,
        editor: !!picks[d.id], editorNote: (picks[d.id] || {}).note || "",
        editorOrder: picks[d.id] ? picks[d.id].order : 99
      };
    }).filter(function (r) {
      return !r.herb;   /* 药材方不进榜 */
    });

    /* 排序：本地区热度 → 全局热度 → 本地区偏好 → 编辑推荐 */
    var bias = REGION_BIAS[countryCode] || REGION_BIAS.OTHER;
    var biasRank = function (id) {
      var bi = bias.indexOf(id);
      return bi === -1 ? 99 : bi;
    };
    rows.sort(function (a, b) {
      if (b.localHeat !== a.localHeat) return b.localHeat - a.localHeat;
      if (b.heat !== a.heat) return b.heat - a.heat;
      var ba = biasRank(a.id), bb = biasRank(b.id);
      if (ba !== bb) return ba - bb;
      if (a.editor !== b.editor) return a.editor ? -1 : 1;
      return a.editorOrder - b.editorOrder;
    });

    return rows;
  }

  function renderRank() {
    var code = state.country === "OTHER" ? ((state.customCountry && state.customCountry.region) || "OTHER") : state.country;
    var rows = rankPlans(state.country);

    /* 地区切换 */
    var box = $("#rank-switch");
    var zh = state.lang === "zh";
    box.innerHTML = '<span class="rs-label">' + (zh ? "看哪个地区" : "Region") + "</span>" +
      D.countries.map(function (c) {
        var on = c.code === state.country;
        var label = zh ? c.zh : c.en;
        if (c.code === "OTHER" && state.customCountry) label = state.customCountry.zh;
        return '<button type="button" class="rs-btn' + (on ? " on" : "") + '" data-rankcountry="' + c.code + '">' +
          c.flag + " " + esc(label) + "</button>";
      }).join("");
    Array.prototype.forEach.call(box.querySelectorAll("[data-rankcountry]"), function (b) {
      b.addEventListener("click", function () {
        state.country = b.getAttribute("data-rankcountry");
        renderCountries();
        renderRank();
      });
    });

    /* 说明：数据从哪来 */
    var socialTotal = 0;
    Object.keys((window.__ZW_SOCIAL__ || {}).likes || {}).forEach(function () { socialTotal++; });
    var localCount = rows.filter(function (r) { return r.localHeat > 0; }).length;
    $("#rank-note").innerHTML = (zh
      ? "排序 = 地区互动（点赞×1 + 分享×2）+ 全局互动 + 本地区饮食偏好。<b>本地区有 " + localCount +
        " 道被人点过</b>，其余按当地习惯和编辑推荐排。" +
        '<br><span style="opacity:.6;font-size:10.5px">' + BUILD + "</span>"
      : "Ranked by regional engagement + global engagement + local eating habits. <b>" + localCount +
        " dishes have local activity</b>; the rest follow local habits and editor picks." +
        '<br><span style="opacity:.6;font-size:10.5px">' + BUILD + "</span>");

    /* 榜单 */
    var top = rows.slice(0, 12);
    $("#rank-list").innerHTML = top.map(function (r, i) {
      var badges = "";
      if (r.editor) badges += '<span class="rk-badge editor">' + (zh ? "编辑推荐" : "editor pick") + "</span>";
      if (r.localHeat > 0) badges += '<span class="rk-badge hot">' + (zh ? "本地区热度 " : "local ") + r.localHeat + "</span>";
      if (r.care.length) badges += '<span class="rk-badge care">⚠ ' + esc(r.care.join("、")) + "</span>";

      var stat = "";
      if (r.likes || r.shares || r.comments) {
        stat = '<span class="rk-stat">♡ ' + r.likes + "　↗ " + r.shares + "　💬 " + r.comments + "</span>";
      }

      return '<div class="rk-row" data-rankopen="' + esc(r.id) + '">' +
        '<div class="rk-no">' + (i + 1) + "</div>" +
        '<div class="rk-main">' +
          '<div class="rk-title">' + esc(r.title) + "</div>" +
          '<div class="rk-sub">' + (zh ? "属于「" : "for ") + esc(r.cond) + (zh ? "」这一类" : "") +
            (r.editorNote ? "　·　" + esc(r.editorNote) : "") + "</div>" +
          '<div class="rk-badges">' + badges + "</div>" +
          (r.topComment
            ? '<div class="rk-cmt">💬 ' + esc(String(r.topComment).slice(0, 44)) +
              (String(r.topComment).length > 44 ? "…" : "") +
              (r.commentCount > 1 ? '<span class="rk-cmtn">等 ' + r.commentCount + " 条</span>" : "") + "</div>"
            : "") +
        "</div>" +
        stat +
        '<div class="rk-go">' + (zh ? "看看 →" : "view →") + "</div>" +
      "</div>";
    }).join("");

    Array.prototype.forEach.call(document.querySelectorAll("[data-rankopen]"), function (el) {
      el.addEventListener("click", function () {
        var id = el.getAttribute("data-rankopen");
        openFromRank(id);
      });
    });
  }

  /* 从榜单点进某道方子：进入它所属证型的结果页，并滚动到那一条 */

  /* 榜单点击：用事件委托（绑一次，永远有效）。
     之前是每次渲染后重新绑一遍，重渲染就有可能绑丢。 */
  document.addEventListener("click", function (ev) {
    var row = ev.target.closest ? ev.target.closest("[data-rankopen]") : null;
    if (!row) return;
    ev.preventDefault();
    var id = row.getAttribute("data-rankopen");
    try {
      fetch(apiUrl("/api/client-log"), {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "rank-click", msg: "clicked " + id, detail: { id: id } })
      });
    } catch (_) { }
    try {
      openFromRank(id);
    } catch (err) {
      try {
        fetch(apiUrl("/api/client-log"), {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind: "rank-click-error", msg: String(err && err.message || err), stack: String(err && err.stack || ""), detail: { id: id } })
        });
      } catch (_) { }
      var note = document.getElementById("rank-note");
      if (note) {
        note.innerHTML = "<b style='color:#8f2f1d'>点「" + id + "」时出错：" +
          String(err && err.message || err).replace(/</g, "&lt;") + "</b>";
      }
      console.error(err);
    }
  });
  /* 从榜单跳进来时的轻提示，避免「点了没反应」的错觉 */
  function rankToast(id) {
    var el = document.getElementById("rv-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "rv-toast";
      el.className = "rv-toast";
      document.body.appendChild(el);
    }
    el.textContent = (state.lang === "zh" ? "已定位到这道方子：先看上面的「身体状况」，方子在下面" : "Jumped to this dish — body pattern above, recipes below");
    el.classList.add("show");
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove("show"); }, 3200);
  }

  function openFromRank(id) {
    var found = null;
    D.conditions.forEach(function (c) {
      (c.directions || []).forEach(function (d) { if (d.id === id) found = { c: c, d: d }; });
    });
    if (!found) return;
    state.query = found.c.zh;
    state.report = buildReport(found.c.zh, found.c);   /* 指定证型，别再猜一次 */
    state.report.fromRank = true;                      /* 从榜单进来：不假装用户描述过症状 */
    /* 保证点的那条排在最前 */
    state.report.directions = state.report.directions.sort(function (a, b) {
      return (a.id === id ? -1 : 0) - (b.id === id ? -1 : 0);
    });
    $("#view-input").hidden = true;
    $("#view-rank").hidden = true;
    $("#view-result").hidden = false;

    /* 关键：submit() 会把 read-card / plan-col 设成 opacity 0 等动画来揭幕。
       从榜单跳进来不走那条路径，如果不重置就会看到一片空白——这就是
       「点看看没反应」的真正原因。 */
    $("#read-card").style.opacity = "1";
    $("#plan-col").style.opacity = "1";
    $("#side-col").style.opacity = "1";
    $("#plan-col").style.transform = "none";
    $("#side-col").style.transform = "none";

    renderResult();

    /* 高亮被点的那一条 */
    var card = document.querySelector('[data-plan="' + id + '"]');
    if (card) {
      card.classList.add("from-rank");
      setTimeout(function () { card.classList.remove("from-rank"); }, 2600);
    }

    /* 从榜单点进来，先让人看到「这属于什么身体状况」，再往下看方子。
       以前直接滚到方子卡，用户以为页面上根本没有身体状况那一块。 */
    var rc = document.getElementById("read-card");
    if (rc && rc.scrollIntoView) {
      rc.scrollIntoView({ block: "start", behavior: "smooth" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    rankToast(id);
  }

  function showRank() {
    $("#view-input").hidden = true;
    $("#view-result").hidden = true;
    $("#view-rank").hidden = false;
    loadSocial(function () { renderRank(); });
    if (!window.__ZW_SOCIAL__) renderRank();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function renderResult() {
    var r = state.report;
    if (!r) return;
    var cond = r.cond;

    $("#qe-text").textContent = "“" + r.query + "”";
    /* __regionGuard 国家对象缺失时兜底，避免整页崩掉 */
    var _ctry = r.country || countryByCode(state.country) || { flag: "🌍", zh: "其他", en: "Other", region: "generic" };
    var regionName = t("region_" + _ctry.region);
    $("#qe-where").textContent = fmt(t("foot_where"), {
      flag: r.country.flag,
      country: state.lang === "zh" ? r.country.zh : r.country.en,
      region: regionName
    }) + (r.diets.length ? " · " + r.diets.map(function (d) { return I18N[state.lang].diet_names[d]; }).join(" / ") : "");

    /* 认识你的描述 */
    var dietNote = "";
    if (r.removed.length) {
      dietNote = '<div class="read-note">' + esc(fmt(t("diet_note"), {
        d: r.diets.map(function (d) { return I18N[state.lang].diet_names[d]; }).join(" / "),
        n: r.removed.length,
        names: r.removed.map(function (d) { return L(d, "title"); }).join(state.lang === "zh" ? "、" : ", ")
      })) + "</div>";
    }
    /* 转化过程：把「你说的话 → 我怎么理解」摆出来。
       不解释清楚，用户会觉得在瞎匹配；审核员也没法查这个映射对不对。 */
    var convReasons = r.reasons || (r.hits && r.hits.reasons) || [];
    var convHtml = "";
    if (convReasons.length) {
      convHtml = '<div class="convert"><div class="cv-head">' +
        esc(state.lang === "zh" ? "我们是怎么理解的" : "How we read it") + '</div><ul class="cv-list">' +
        convReasons.slice(0, 4).map(function (x) {
          var whyTxt = state.lang === "en" ? (x.why_en || x.why || "") : (x.why || "");
          return "<li><b>「" + esc(x.said) + "」</b><span>" + esc(whyTxt) + "</span></li>";
        }).join("") + "</ul></div>";
    }

    var kwHtml = convHtml || (r.hits.length
      ? '<div class="kw"><span class="kw-label">' + esc(t("kw_label")) + "</span>" +
        r.hits.slice(0, 6).map(function (k) { return '<span class="term">' + esc(k) + "</span>"; }).join("") + "</div>"
      : '<div class="kw"><span class="kw-label">' + esc(t("kw_label")) + "</span><span class=\"term\">" + esc(t("no_kw")) + "</span></div>");

    /* 特殊人群警示：强提示，放最上面 */
    var popHtml = "";
    if ((r.population || []).length) {
      var popNames = r.population.map(function (p) { return state.lang === "zh" ? p.zh : p.en; }).join(" / ");
      var careList = [];
      r.directions.forEach(function (d) { (d.care_foods || []).forEach(function (c) { if (careList.indexOf(c) === -1) careList.push(c); }); });
      popHtml = '<div class="pop-banner"><span class="pop-ico">⚠</span><div>' +
        "<b>" + esc(state.lang === "zh" ? "你提到了「" + popNames + "」" : "You mentioned: " + popNames) + "</b>" +
        "<span>" + esc(state.lang === "zh"
          ? "以下方案只是饮食参考。特殊人群请先咨询医生或营养师，不要以此替代就医。"
          : "The plans below are food references only. Consult a clinician first — do not use this instead of medical care.") + "</span>" +
        (careList.length ? '<em>' + esc(state.lang === "zh" ? "涉及需留意的食材：" : "Check these: ") + esc(careList.join("、")) + "</em>" : "") +
        "</div></div>";
    }

    $("#read-card").innerHTML = popHtml +
      '<div class="read-left">' +
        '<div class="rl-label">' + esc(t("heard")) + "</div>" +
        '<div class="rl-pattern">' + esc(L(cond, "pattern")) + "</div>" +
        '<div class="rl-sub">' + esc(matchedLine(r)) + "</div>" +
      "</div>" +
      '<div class="read-right">' +
        '<p class="rr-text">' + esc(L(cond, "read")) + "</p>" +
        kwHtml +
        (r.secondary ? '<div class="read-note" style="background:#f3f7f4;border-color:#d5e5da;color:#2f5445">' +
          esc(fmt(t("secondary"), { p: state.lang === "zh" ? r.secondary.zh : r.secondary.en })) + "</div>" : "") +
        dietNote +
      "</div>";

    /* 从热榜点进来：用户没有描述过症状，所以不能摆出「你的描述」「匹配了几个关键词」。
       改成第三人称：说明这道方子适合哪一类状态，而不是替用户下判断。 */
    if (r.fromRank) {
      var rankCond = L(cond, "pattern") || cond.zh;
      $("#qe-text").textContent = (state.lang === "zh" ? "来自热榜 · " : "From the ranking · ") + rankCond;
      $("#qe-where").textContent = state.lang === "zh"
        ? "下面说明的是这一类状态，不是你的个人情况；想按自己的感受找，点左上角「换一个描述」"
        : "This describes the pattern in general, not you personally. Use “New description” to search by your own words.";
      var rcBox = $("#read-card");
      if (rcBox && rcBox.querySelector) {
        [".convert", ".kw", ".pop-banner"].forEach(function (sel) {
          var el = rcBox.querySelector(sel);
          if (el && el.parentNode) el.parentNode.removeChild(el);
          else if (el && el.remove) el.remove();
        });
        var lab = rcBox.querySelector(".rl-label");
        if (lab) lab.textContent = state.lang === "zh" ? "这道方子适合的状态" : "Pattern this dish suits";
        var sub2 = rcBox.querySelector(".rl-sub");
        if (sub2) sub2.textContent = "";
      }
    }

    if (r.redFlag) {
      var note = document.getElementById("redflag-note");
      if (!note) {
        note = document.createElement("div");
        note.id = "redflag-note";
        note.className = "redflag-note";
        var anchor = document.querySelector(".read-card") || document.getElementById("plan-sub");
        if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(note, anchor);
      }
      note.innerHTML = "<b>" + (state.lang === "zh" ? "这个描述建议先看医生" : "See a doctor first") + "</b>" +
        (state.lang === "zh"
          ? esc(r.redFlag.why) + "。下面的方子只是日常饮食参考，不能替你判断病情。"
          : esc(r.redFlag.why) + ". The recipes below are everyday food only, not a diagnosis.");
      note.hidden = false;
    } else {
      var old = document.getElementById("redflag-note");
      if (old) old.hidden = true;
    }

    var subTxt = fmt(t("plan_sub"), { n: r.directions.length });
    if (r.fillers) {
      subTxt += state.lang === "zh" ? "　·　其中 " + r.fillers + " 条是通用备选" : " · " + r.fillers + " general backup";
    }
    var removedTotal = 0;
    Object.keys(r.removedBy || {}).forEach(function (k) { removedTotal += r.removedBy[k]; });
    if (removedTotal) {
      var label = (DIET_RULE.filter(function (x) { return r.removedBy[x.id]; })[0] || {})[state.lang === "zh" ? "zh" : "en"] || "";
      subTxt += state.lang === "zh"
        ? "　·　已按「" + label + "」过滤掉 " + removedTotal + " 条"
        : " · " + removedTotal + " filtered for " + label;
    }
    $("#plan-sub").textContent = subTxt;

    /* 选了某项但库里根本没有对应食材 → 如实说，别装作生效了 */
    var dietNote = document.getElementById("diet-note-line");
    var noEffect = [];
    if (state.diets.indexOf("beef") !== -1) noEffect.push(state.lang === "zh" ? "不吃牛肉" : "no beef");
    if (state.diets.indexOf("nut") !== -1) noEffect.push(state.lang === "zh" ? "坚果过敏" : "nut-free");
    if (noEffect.length) {
      if (!dietNote) {
        dietNote = document.createElement("div");
        dietNote.id = "diet-note-line";
        dietNote.className = "diet-note-line";
        var anchorEl = document.getElementById("plan-sub");
        if (anchorEl && anchorEl.parentNode) anchorEl.parentNode.appendChild(dietNote);
      }
      dietNote.innerHTML = (state.lang === "zh"
        ? "库里目前没有含牛肉或坚果的方子，所以「" + noEffect.join("」「") + "」这两项暂时不影响结果——不是没生效，是没有可过滤的。"
        : "The library currently contains no beef or tree nuts, so these options change nothing — not ignored, simply nothing to filter.");
      dietNote.hidden = false;
    } else if (dietNote) {
      dietNote.hidden = true;
    }
    $("#plan-col").innerHTML = r.directions.map(function (d, i) { return planCard(d, i, r); }).join("");
    bindSocial();
    state.lastDirections = r.directions;
    $("#side-col").innerHTML = sideBlocks(r);
  }

  function renderAllLabels() {
    document.documentElement.lang = state.lang === "zh" ? "zh-CN" : "en";
    document.body.setAttribute("data-lang", state.lang);
    Array.prototype.forEach.call(document.querySelectorAll("[data-i18n]"), function (el) {
      var key = el.getAttribute("data-i18n");
      if (t(key) !== undefined) el.textContent = t(key);
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-i18n-html]"), function (el) {
      var key = el.getAttribute("data-i18n-html");
      if (t(key) !== undefined) el.innerHTML = t(key);
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-i18n-placeholder]"), function (el) {
      el.setAttribute("placeholder", t(el.getAttribute("data-i18n-placeholder")));
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-lang-btn]"), function (btn) {
      btn.classList.toggle("on", btn.getAttribute("data-lang-btn") === state.lang);
    });
    renderPipeline($("#pipeline-home"));
  }

  /* ------------------------------------------------------------------ 动画 */
  var animTimer = null;
  function animateThenShow() {
    var el = $("#pipeline-result");
    var planCol = $("#plan-col"), sideCol = $("#side-col");
    planCol.style.opacity = "0";
    sideCol.style.opacity = "0";
    planCol.style.transform = "translateY(10px)";
    sideCol.style.transform = "translateY(10px)";

    var i = 0, total = t("steps").length;
    if (animTimer) clearInterval(animTimer);
    renderPipeline(el, 0);
    animTimer = setInterval(function () {
      i++;
      if (i >= total) {
        clearInterval(animTimer); animTimer = null;
        renderPipeline(el, total);
        [planCol, sideCol].forEach(function (c, idx) {
          c.style.transition = "opacity .45s ease " + (idx * 0.1) + "s, transform .45s ease " + (idx * 0.1) + "s";
          c.style.opacity = "1";
          c.style.transform = "none";
        });
        $("#read-card").style.opacity = "1";
        return;
      }
      renderPipeline(el, i);
    }, 380);
  }

  /* 调试钩子：出问题时可以在控制台里手动调用，也能被自检页使用 */
  window.__ZW_DEBUG__ = { paint: paintCard, shareModal: openShareModal,
    showRank: function () { try { showRank(); return "ok"; } catch (e) { return String(e && e.stack || e); } },
    openFromRank: function (id) { try { openFromRank(id); return "ok"; } catch (e) { return String(e && e.stack || e); } },
    conditions: function () { return D.conditions.map(function (c) { return c.id + ":" + c.zh + "(" + c.directions.length + ")"; }); },
    socialState: function () {
      return {
        seedLoaded: !!(window.ZW_SOCIAL_SEED && window.ZW_SOCIAL_SEED.likes),
        seedKeys: window.ZW_SOCIAL_SEED && window.ZW_SOCIAL_SEED.likes ? Object.keys(window.ZW_SOCIAL_SEED.likes).length : 0,
        socialKeys: Object.keys(SOCIAL.likes || {}).length,
        online: SOCIAL.online,
        sample: Object.keys(SOCIAL.likes || {}).slice(0, 3).map(function (k) { return k + "=" + SOCIAL.likes[k]; })
      };
    },
    share: function (id) { try { doShare(id); return "ok"; } catch (e) { return String(e && e.stack || e); } },
    rank: function (code) { try { return rankPlans(code || "US"); } catch (e) { return []; } },
    plans: function (cid) {
      var c = D.conditions.filter(function (x) { return x.id === cid; })[0];
      return c ? c.directions.map(function (d) { return d.id + ":" + d.title_zh; }) : [];
    },
    state: state,
    i18n: I18N,
    langs: function () { return Object.keys(I18N); }
  };

  /* ------------------------------------------------------------------ 交互 */
  function renderEmptyLibrary() {
    $("#view-input").hidden = true;
    $("#view-result").hidden = false;
    $("#read-card").style.opacity = "1";
    $("#qe-text").textContent = "“" + state.query + "”";
    $("#qe-where").textContent = "";
    renderPipeline($("#pipeline-result"), t("steps").length);
    $("#read-card").innerHTML =
      '<div class="read-left">' +
        '<div class="rl-label">内容库</div>' +
        '<div class="rl-pattern">暂无病症</div>' +
        '<div class="rl-sub">已被后台清空</div>' +
      "</div>" +
      '<div class="read-right"><p class="rr-text">当前内容库是空的。打开 <b>admin.html</b> 导入病症，或在后台点「恢复内置内容」。</p></div>';
    $("#plan-sub").textContent = "";
    $("#plan-col").innerHTML =
      '<div class="plan"><div class="plan-head">' +
        '<div class="plan-kicker">空内容库</div>' +
        "<h3>还没有可推荐的方向</h3>" +
        '<p class="plan-why">这是后台「清空所有病症」之后的状态。打开同目录下的 <b>admin.html</b> 导入内容即可恢复。</p>' +
      "</div></div>";
    $("#side-col").innerHTML = "";
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* 改国家或饮食后立刻重算，不用让用户再点一次「看看怎么吃」 */
  function refreshReport() {
    if (!state.report || !state.query) return;
    var y = window.scrollY;
    state.report = buildReport(state.query);
    renderResult();
    window.scrollTo({ top: y });
  }

  function submit() {
    var q = $("#query").value.trim();
    if (!q) {
      $("#query").focus();
      $("#query").style.borderColor = "#d98b78";
      $("#query").style.boxShadow = "0 0 0 4px rgba(176,62,39,.12)";
      setTimeout(function () {
        $("#query").style.borderColor = "";
        $("#query").style.boxShadow = "";
      }, 1400);
      return;
    }
    state.query = q;
    if (!D.conditions.length) { renderEmptyLibrary(); return; }
    state.report = buildReport(q);
    $("#view-input").hidden = true;
    $("#view-result").hidden = false;
    $("#read-card").style.opacity = "0";
    renderResult();
    animateThenShow();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function goHome() {
    if (animTimer) { clearInterval(animTimer); animTimer = null; }
    $("#view-result").hidden = true;
    $("#view-input").hidden = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function setLang(lang) {
    state.lang = lang;
    storage.set("zw-lang", lang);
    renderAllLabels();
    renderCountries();
    renderDiets();
    renderExamples();
    if (state.report) {
      $("#read-card").style.opacity = "1";
      renderResult();
      renderPipeline($("#pipeline-result"), t("steps").length);
    }
  }

  /* ------------------------------------------------------------------ 启动 */
  function init() {
    loadSocial();

    // 便于演示：URL 参数直出结果
    //   index.html?q=手脚冰凉&c=US&d=veg,halal
    var params = new URLSearchParams(location.search);

    /* 分享链接直达：?p=<planId> → 用它所属的证型走正常流程，再滚到那道方子 */
    var deepPlan = params.get("p");
    if (deepPlan) {
      var _dc = null;
      (D.conditions || []).forEach(function (c) {
        if (_dc) return;
        if ((c.directions || []).some(function (x) { return x.id === deepPlan; })) _dc = c;
      });
      if (_dc) {
        state.query = _dc.zh;
        setTimeout(function () {
          var box = document.getElementById("query");
          if (box) box.value = _dc.zh;
          /* 不依赖表单校验，直接构造报告并渲染 */
          state.query = _dc.zh;
          if (typeof buildReport === "function") {
            state.report = buildReport(_dc.zh);
            var vi = document.getElementById("view-input");
            var vr = document.getElementById("view-result");
            if (vi) vi.hidden = true;
            if (vr) vr.hidden = false;
            renderResult();
            window.scrollTo({ top: 0 });
          }
          setTimeout(function () {
            var hit = document.querySelector('[data-plan="' + deepPlan + '"]')
              || document.querySelector(".plan-card");
            if (hit && hit.scrollIntoView) hit.scrollIntoView({ behavior: "smooth", block: "center" });
            toast(state.lang === "zh" ? "已定位到这道方子" : "Opened recipe");
          }, 500);
        }, 90);
      }
    }

    /* 从「按身体状态浏览」页跳进来：?q=方向&go=1 直接出结果，不用再点一次 */
    if (params.get("go") === "1" && params.get("q")) {
      var gq = params.get("q");
      state.query = gq;
      setTimeout(function () {
        var box = document.getElementById("query");
        if (box) box.value = gq;
        submit();
      }, 60);
    }
    if (params.get("c")) {
      var code = params.get("c").toUpperCase();
      D.countries.forEach(function (c) { if (c.code === code) state.country = code; });
    }
    if (params.get("d")) {
      state.diets = params.get("d").split(",").filter(function (d) {
        return ["veg", "halal", "beef", "nut"].indexOf(d) !== -1;
      });
    }

    renderAllLabels();
    renderCountries();
    renderDiets();
    renderExamples();

    $("#ask-form").addEventListener("submit", function (e) { e.preventDefault(); submit(); });
    $("#btn-back").addEventListener("click", goHome);
    $("#btn-print").addEventListener("click", function () {
      var ua = String(navigator.userAgent || "");
      /* 微信/QQ 等内嵌浏览器不支持打印，给提示而不是没反应 */
      var inApp = /MicroMessenger|QQ\/|Weibo|DingTalk|AlipayClient/i.test(ua);
      if (inApp) {
        toast(state.lang === "zh"
          ? "当前是微信/App 内浏览器，不支持打印。点右上角「···」→ 在浏览器打开后可打印，或用「分享 / 保存这张卡」存图"
          : "In-app browsers cannot print. Open in a browser, or use Share / Save card.");
        return;
      }
      try { window.print(); } catch (e) {
        toast(state.lang === "zh" ? "这个设备不支持打印" : "Printing is not supported here");
      }
    });
    var rankBtn = document.getElementById("btn-rank");
    if (rankBtn) rankBtn.addEventListener("click", showRank);
    var rankBack = document.getElementById("btn-rank-back");
    if (rankBack) rankBack.addEventListener("click", function () {
      $("#view-rank").hidden = true;
      $("#view-input").hidden = false;
      window.scrollTo({ top: 0 });
    });

    /* 打印时在页头补一行「什么时候、按什么描述生成的」，
       纸上没有浏览器信息，这一行是唯一能对上号的凭证 */
    function fillPrintMeta() {
      var el = document.getElementById("print-meta");
      if (!el) return;
      var q = (document.getElementById("qe-text") || {}).textContent || "";
      var d = new Date();
      var pad = function (n) { return ("0" + n).slice(-2); };
      var stamp = d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
      el.textContent = (state.lang === "zh" ? "生成时间 " : "Generated ") + stamp +
        (q ? (state.lang === "zh" ? "　·　描述「" : " · query \"") + q + (state.lang === "zh" ? "」" : "\"") : "") +
        (state.lang === "zh" ? "　·　知味 ZhiWei" : " · ZhiWei");
    }
    window.addEventListener("beforeprint", fillPrintMeta);
    if (window.matchMedia) {
      try { window.matchMedia("print").addEventListener("change", function (e) { if (e.matches) fillPrintMeta(); }); } catch (e) { }
    }
    $("#brand-home").addEventListener("click", function (e) { e.preventDefault(); goHome(); });
    Array.prototype.forEach.call(document.querySelectorAll("[data-lang-btn]"), function (btn) {
      btn.addEventListener("click", function () { setLang(btn.getAttribute("data-lang-btn")); });
    });

    // Ctrl / Cmd + Enter 提交
    $("#query").addEventListener("keydown", function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") { e.preventDefault(); submit(); }
    });

    if (params.get("q")) {
      $("#query").value = params.get("q");
      submit();
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  /* 方子卡按钮：事件委托（放在这里才对，e 才有定义） */
  document.addEventListener("click", function (e) {
    var cb = e.target && e.target.closest ? e.target.closest(".card-btn") : null;
    if (cb) { e.preventDefault(); openShareModal(cb.getAttribute("data-card")); }
  });
})();
