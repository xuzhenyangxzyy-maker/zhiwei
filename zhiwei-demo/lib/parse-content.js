/* =========================================================================
   知味 ZhiWei · 内容解析器（浏览器 / Node 共用）
   文字格式：# 病症 / ## 方向 / 标签: 内容
   用法：
     const P = ZWParse.create(window.ZW);                       // 浏览器
     const P = require("../shared/parse-content").create(ZW);   // Node
     P.parseInput(text) → { payload } | { errors: [...] }
     P.validate(payload, cleared) → string[]
     P.serialize(payload, "ZW_ADMIN") → "window.ZW_ADMIN = ...;"
   ========================================================================= */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.ZWParse = factory();
})(typeof window !== "undefined" ? window : this, function () {
  "use strict";

  var BANNED = ["治疗", "治愈", "根治", "包治", "药到病除", "疗效", "有效率",
    "处方", "开方", "药方", "剂量", "替代药物", "替代西药",
    "cure", "prescription", "dosage", "guaranteed"];

  var splitSemi = function (s) {
    return String(s || "").split(/[;；]/).map(function (x) { return x.trim(); }).filter(Boolean);
  };
  var splitWords = function (s) {
    return String(s || "").split(/[,，、;；]/).map(function (x) { return x.trim(); }).filter(Boolean);
  };
  var normName = function (s) { return String(s).replace(/\s+/g, "").toLowerCase(); };
  var slug = function (s) {
    return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 32);
  };

  function create(base) {
    var BASE_IDS = base.conditions.map(function (c) { return c.id; });
    var ING_INDEX = null;

    function ingIndex() {
      if (ING_INDEX) return ING_INDEX;
      ING_INDEX = {};
      Object.keys(base.ingredients).forEach(function (id) {
        var ing = base.ingredients[id];
        if (ing.zh) ING_INDEX[normName(ing.zh)] = id;
        if (ing.en) ING_INDEX[normName(ing.en)] = id;
      });
      return ING_INDEX;
    }

    function resolveIng(name) {
      var idx = ingIndex(), key = normName(name);
      if (idx[key]) return idx[key];
      var best = null;
      Object.keys(idx).forEach(function (k) {
        if (k.length >= 2 && (key.indexOf(k) !== -1 || k.indexOf(key) !== -1)) {
          if (!best || k.length > best.length) best = k;
        }
      });
      return best ? idx[best] : null;
    }

    function parseItems(value, lineNo, errs) {
      var out = [];
      splitSemi(value).forEach(function (tok) {
        var m = tok.match(/^(.+?)\s+(\d.*|适量|少许|可选|to taste|a pinch|some)$/);
        if (!m) {
          errs.push("第 " + lineNo + " 行：食材「" + tok + "」格式不对，应为「名称 数量」，例如：生姜 15 g");
          return;
        }
        var name = m[1].trim(), qty = m[2].trim();
        var id = resolveIng(name);
        if (!id) {
          errs.push("第 " + lineNo + " 行：找不到食材「" + name + "」。可换成现有食材名，或用 CSV 流程添加新食材");
          return;
        }
        var parts = qty.split("/");
        out.push({ id: id, q: (parts[1] || qty).trim(), q_zh: parts[0].trim() });
      });
      return out;
    }

    function blankCond(zh, line) {
      return { id: "", zh: zh, en: "", pattern_zh: "", pattern_en: "", read_zh: "", read_en: "", keywords: [], directions: [], _line: line };
    }
    function blankDir(title, line) {
      return {
        title_zh: title, title_en: "", mood_zh: "", mood_en: "", why_zh: "", why_en: "",
        items: [], steps_zh: [], steps_en: [], freq_zh: "", freq_en: "",
        cautions_zh: [], cautions_en: [], sources: [], _src: "", _line: line
      };
    }

    function applyCondLabel(c, label, value, lineNo, errs) {
      switch (label) {
        case "id": case "ID": c.id = value; break;
        case "名称": case "中文名": c.zh = value; break;
        case "英文名": c.en = value; break;
        case "判定": c.pattern_zh = value; break;
        case "判定英文": c.pattern_en = value; break;
        case "关键词": case "触发词": c.keywords = splitWords(value); break;
        case "解读": case "说明": c.read_zh = value; break;
        case "解读英文": case "说明英文": c.read_en = value; break;
        default: errs.push("第 " + lineNo + " 行：病症部分不认识标签「" + label + "」");
      }
    }

    function applyDirLabel(d, label, value, lineNo, errs) {
      switch (label) {
        case "英文名": d.title_en = value; break;
        case "定位": d.mood_zh = value; break;
        case "定位英文": d.mood_en = value; break;
        case "为什么": d.why_zh = value; break;
        case "为什么英文": d.why_en = value; break;
        case "食材": d.items = parseItems(value, lineNo, errs); break;
        case "做法": d.steps_zh = splitSemi(value); break;
        case "做法英文": d.steps_en = splitSemi(value); break;
        case "频次": d.freq_zh = value; break;
        case "频次英文": d.freq_en = value; break;
        case "注意": d.cautions_zh = splitSemi(value); break;
        case "注意英文": d.cautions_en = splitSemi(value); break;
        case "来源": d._src = value; break;
        case "知乎链接": case "链接": case "原文链接": case "来源链接": d._url = value; break;
        case "来源标题": case "链接标题": d._srcTitle = value; break;
        case "来源标题英文": case "链接标题英文": d._srcTitleEn = value; break;
        case "来源作者": case "链接作者": d._srcAuthor = value; break;
        default: errs.push("第 " + lineNo + " 行：方向部分不认识标签「" + label + "」");
      }
    }

    function parseText(text) {
      var lines = String(text).split(/\r?\n/);
      var errs = [], conds = [], cur = null, curDir = null, usedTeam = false;

      for (var i = 0; i < lines.length; i++) {
        var raw = lines[i].trim();
        if (!raw || raw.indexOf("//") === 0) continue;

        if (/^##\s+/.test(raw)) {
          if (!cur) { errs.push("第 " + (i + 1) + " 行：方向必须写在某个 # 病症下面"); continue; }
          curDir = blankDir(raw.replace(/^##\s+/, ""), i + 1);
          cur.directions.push(curDir);
          continue;
        }
        if (/^#\s+/.test(raw)) {
          cur = blankCond(raw.replace(/^#\s+/, ""), i + 1);
          curDir = null;
          conds.push(cur);
          continue;
        }

        var m = raw.match(/^([^:：]{1,14})[:：]\s*(.*)$/);
        if (!m) {
          errs.push("第 " + (i + 1) + " 行：看不懂这一行，应为「标签：内容」");
          continue;
        }
        if (!cur) {
          errs.push("第 " + (i + 1) + " 行：内容要写在某个 # 病症下面");
          continue;
        }
        var label = m[1].trim(), value = m[2].trim();
        if (curDir) applyDirLabel(curDir, label, value, i + 1, errs);
        else applyCondLabel(cur, label, value, i + 1, errs);
      }

      if (!conds.length) errs.push("至少要有 1 个病症，用「# 病症名」开头");

      var seen = {};
      var linkSeq = 0, linkMap = {}, linkSources = {};

      function makeLink(url, title, author, titleEn) {
        if (linkMap[url]) return linkMap[url];
        var id = "lnk_" + (++linkSeq);
        linkMap[url] = id;
        linkSources[id] = {
          kind: "zhihu",
          title_zh: title || "知乎原帖",
          title_en: titleEn || title || "Zhihu thread",
          author: author || "知乎用户",
          meta_zh: "知乎链接 · 导入",
          meta_en: "Zhihu link · imported",
          url: url,
          excerpt_zh: "（导入时未附摘要，点击打开原帖）",
          excerpt_en: "(No excerpt added — open the thread)",
          tags_zh: ["知乎", "导入"],
          tags_en: ["zhihu", "imported"]
        };
        return id;
      }

      function collectLinks(raw, title, author, titleEn) {
        var ids = [];
        String(raw || "").split(/[\s,，;；]+/).forEach(function (u) {
          if (/^https?:\/\//i.test(u)) ids.push(makeLink(u, title, author, titleEn));
        });
        return ids;
      }

      conds.forEach(function (c, idx) {
        var explicit = !!c.id;
        if (!explicit) {
          c.id = slug(c.en) || ("c" + (idx + 1));
          var id0 = c.id, n = 2;
          while (BASE_IDS.indexOf(c.id) !== -1 || seen[c.id]) { c.id = id0 + "_" + n; n++; }
        } else if (seen[c.id]) {
          errs.push("id「" + c.id + "」在同一份内容里重复了，请改成不同的 id");
        }
        seen[c.id] = 1;

        c.directions.forEach(function (d, j) {
          d.id = c.id + "_d" + (j + 1);
          var src = (d._src || "").trim();
          var explicitUrl = (d._url || "").trim();
          var linkTitle = (d._srcTitle || "").trim();
          var linkTitleEn = (d._srcTitleEn || "").trim();
          var linkAuthor = (d._srcAuthor || "").trim();
          delete d._src; delete d._url; delete d._srcTitle; delete d._srcTitleEn; delete d._srcAuthor;

          /* 知乎链接优先：写了「知乎链接」或「来源: https://…」就走真实链接 */
          var linkIds = [];
          if (explicitUrl) linkIds = collectLinks(explicitUrl, linkTitle, linkAuthor, linkTitleEn);
          else if (/https?:\/\//i.test(src)) linkIds = collectLinks(src, linkTitle, linkAuthor, linkTitleEn);

          if (linkIds.length) {
            d.sources = linkIds;
          } else if (!src || /团队|team/i.test(src)) {
            d.sources = ["t_admin"];
            usedTeam = true;
          } else {
            d.sources = src.split(/[,，;；\s]+/).filter(Boolean);
          }
        });
      });

      var payload = { conditions: conds };
      var sourcesOut = {};
      if (usedTeam) {
        sourcesOut.t_admin = {
          kind: "team",
          title_zh: "内容后台补录",
          title_en: "Added from the admin page",
          author: "内容团队",
          meta_zh: "团队资料 · 后台导入",
          meta_en: "Team material · added in admin",
          url: "",
          excerpt_zh: "本条目由后台手工补录，未溯源到知乎原帖，仅作饮食文化参考。",
          excerpt_en: "Added by hand in the admin page; not traced to a Zhihu thread.",
          tags_zh: ["团队资料", "后台补录"],
          tags_en: ["team", "admin"]
        };
      }
      Object.keys(linkSources).forEach(function (k) { sourcesOut[k] = linkSources[k]; });
      if (Object.keys(sourcesOut).length) payload.sources = sourcesOut;

      return errs.length ? { errors: errs } : { payload: payload };
    }

    function normalize(data) {
      if (Array.isArray(data)) return { conditions: data };
      if (data && data.conditions) return data;
      if (data && data.id && data.directions) return { conditions: [data] };
      return null;
    }

    function parseInput(text) {
      var t = String(text).trim();
      if (t.charAt(0) === "{" || t.charAt(0) === "[") {
        var data;
        try { data = JSON.parse(t); }
        catch (e) { return { errors: ["JSON 解析失败：" + e.message] }; }
        var p = normalize(data);
        return p ? { payload: p } : { errors: ["格式不对：需要 { conditions: [...] } 或一个病症数组。"] };
      }
      return parseText(t);
    }

    function validate(payload, cleared) {
      var errs = [];
      var list = payload.conditions || [];
      if (!list.length) errs.push("conditions 是空的，至少要有一个病症。");

      var knownIng = {};
      Object.keys(base.ingredients).forEach(function (k) { knownIng[k] = 1; });
      Object.keys(payload.ingredients || {}).forEach(function (k) { knownIng[k] = 1; });
      var knownSrc = {};
      Object.keys(base.sources).forEach(function (k) { knownSrc[k] = 1; });
      Object.keys(payload.sources || {}).forEach(function (k) { knownSrc[k] = 1; });

      list.forEach(function (c, i) {
        var at = c && c._line ? ("第 " + c._line + " 行") : ("第 " + (i + 1) + " 个病症");
        if (!c || typeof c !== "object") { errs.push(at + "：不是对象"); return; }
        ["id", "zh", "en", "pattern_zh", "pattern_en", "read_zh", "read_en"].forEach(function (f) {
          if (!c[f] || !String(c[f]).trim()) errs.push(at + "：缺少字段 " + f);
        });
        if (c.id && !/^[a-z][a-z0-9_]*$/.test(c.id)) errs.push(at + "：id 只能用小写字母/数字/下划线：" + c.id);
        if (c.id && !cleared && BASE_IDS.indexOf(c.id) !== -1) {
          errs.push(at + "：id「" + c.id + "」和内置内容重名。换一个 id，或先点「清空所有病症」再导入。");
        }
        if (!Array.isArray(c.keywords) || !c.keywords.filter(function (k) { return String(k).trim().length >= 2; }).length) {
          errs.push(at + "：keywords 至少一个（2 字以上）");
        }
        if (!Array.isArray(c.directions) || !c.directions.length) errs.push(at + "：至少要有一个 directions（食疗方向）");

        (c.directions || []).forEach(function (d, j) {
          var dat = d && d._line ? ("第 " + d._line + " 行") : (at + " 的第 " + (j + 1) + " 个方向");
          ["title_zh", "title_en", "why_zh", "why_en", "mood_zh", "mood_en", "freq_zh", "freq_en"].forEach(function (f) {
            if (!d[f] || !String(d[f]).trim()) errs.push(dat + "：缺少字段 " + f);
          });
          if (!Array.isArray(d.steps_zh) || d.steps_zh.length < 2) errs.push(dat + "：steps_zh 至少 2 步");
          if (!Array.isArray(d.steps_en) || d.steps_en.length < 2) errs.push(dat + "：steps_en 至少 2 步");
          if (!Array.isArray(d.cautions_zh) || !d.cautions_zh.length) errs.push(dat + "：cautions_zh 至少 1 条（安全边界）");
          if (!Array.isArray(d.cautions_en) || !d.cautions_en.length) errs.push(dat + "：cautions_en 至少 1 条");
          if (!Array.isArray(d.items) || !d.items.length) errs.push(dat + "：items（食材）不能为空");
          (d.items || []).forEach(function (it) {
            if (!it || !it.id) { errs.push(dat + "：食材缺少 id"); return; }
            if (!knownIng[it.id]) errs.push(dat + "：食材 id「" + it.id + "」不存在（可加在 payload.ingredients 里）");
            if (!it.q && !it.q_zh) errs.push(dat + "：食材「" + it.id + "」缺少数量 q");
          });
          if (!Array.isArray(d.sources) || !d.sources.length) errs.push(dat + "：sources 不能为空");
          (d.sources || []).forEach(function (s) {
            if (!knownSrc[s]) errs.push(dat + "：来源「" + s + "」不存在（可用 s1–s10 / t1 / t2）");
          });
        });

        var blob = JSON.stringify(c).toLowerCase();
        BANNED.forEach(function (w) {
          if (blob.indexOf(w.toLowerCase()) !== -1) errs.push(at + "：出现合规禁词「" + w + "」，请改写");
        });
      });

      return errs;
    }

    function clean(payload) {
      var out = JSON.parse(JSON.stringify(payload));
      (out.conditions || []).forEach(function (c) {
        delete c._line;
        (c.directions || []).forEach(function (d) { delete d._line; });
      });
      return out;
    }

    function serialize(payload, varName) {
      return "/* 由内容后台生成 · " + new Date().toISOString().slice(0, 16).replace("T", " ") +
        " · 勿手改 */\nwindow." + (varName || "ZW_ADMIN") + " = " + JSON.stringify(payload, null, 2) + ";\n";
    }

    return {
      parseInput: parseInput,
      parseText: parseText,
      validate: validate,
      normalize: normalize,
      clean: clean,
      serialize: serialize,
      resolveIng: resolveIng,
      baseIds: BASE_IDS
    };
  }

  return { create: create, BANNED: BANNED };
});
