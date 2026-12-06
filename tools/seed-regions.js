/* =========================================================================
   知味 ZhiWei · 补食材的地区替代（只补有把握的）
   ------------------------------------------------------------------
   现状：63 个食材里，22 个标了 universal（当地就有的通用货），16 个有地区替代，
        剩下 25 个什么都没有 —— 用户选了英国/日本，这些食材就只显示中文名。

   做法：只补「生产库实际用到」且缺数据的那 15 个。
        北美 / 欧洲 / 亚太 写具体店名（这些是公开信息，我有把握）；
        日本 / 中东 / 其他 写通用说法，并明确「买不到怎么办」；
        **没把握的一律不编店名。**

   跑法： node tools/seed-regions.js
   ========================================================================= */
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const store = require("../lib/store");

const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "dict", "imports");

/* 每个地区一句话：去哪买 · 买不到用什么 */
const L = (alt_zh, alt_en, store_zh, store_en) => ({ alt_zh, alt_en, store_zh, store_en });

const REGIONS = {
  rose: {
    na: L("亚洲超市花草茶区、或中东超市的 edible rose buds", "Asian tea aisle or edible rose buds at Middle Eastern grocers", "H Mart / 中东超市", "H Mart / Middle Eastern grocer"),
    eu: L("土耳其或中东超市的 edible rose buds（伊朗产常见）", "Edible rose buds at Turkish or Middle Eastern grocers", "Turkish grocer", "Turkish/Middle Eastern grocer"),
    apac: L("亚洲超市花茶区；港式药材铺也有", "Asian tea aisle; Chinese herb shops too", "亚洲超市/药材铺", "Asian grocer / herb shop"),
    jp: L("中華食材店の乾燥バラ", "Dried rose buds at Chinese grocers", "中華食材店", "Chinese grocer"),
    me: L("中东超市香料区最常见", "Common in Middle Eastern spice aisles", "中东超市", "Middle Eastern grocer"),
    generic: L("花草茶店或网购；买不到可省略", "Tea shops or online; omit if unavailable", "花草茶店", "Tea shop")
  },
  bergamot: {
    na: L("中药铺或亚洲超市的干佛手片；没有就用新鲜柠檬皮 1 小片代替", "Dried bergamot at herb shops; use a small strip of fresh lemon peel instead", "中药铺", "Herb shop"),
    eu: L("中药铺；替代用柠檬皮", "Herb shops; substitute lemon peel", "中药铺", "Herb shop"),
    apac: L("中药行/凉茶铺常见", "Common at Chinese herb shops", "中药行", "Chinese herb shop"),
    jp: L("中華食材店；なければレモンの皮で代用", "Chinese grocer; otherwise lemon peel", "中華食材店", "Chinese grocer"),
    me: L("不易买，直接用柠檬皮代替", "Rarely stocked; use lemon peel", "—", "—"),
    generic: L("买不到用柠檬皮少量代替", "Use a little lemon peel instead", "—", "—")
  },
  malt: {
    na: L("中药铺或亚洲超市的炒麦芽；替代用麦茶包", "Roasted malt at herb shops; barley tea bags work", "中药铺", "Herb shop"),
    eu: L("中药铺；替代用大麦茶", "Herb shops; barley tea as substitute", "中药铺", "Herb shop"),
    apac: L("中药行或杂货店", "Chinese herb shops or grocers", "中药行", "Chinese herb shop"),
    jp: L("中華食材店；代替は麦茶", "Chinese grocer; barley tea instead", "中華食材店", "Chinese grocer"),
    me: L("不易买，可省略", "Hard to find; can omit", "—", "—"),
    generic: L("买不到就省略", "Omit if unavailable", "—", "—")
  },
  poria: {
    na: L("中药铺的茯苓片；替代用山药 + 薏米", "Poria slices at herb shops; yam plus job's tears as substitute", "中药铺", "Herb shop"),
    eu: L("中药铺；替代用薏米", "Herb shops; job's tears as substitute", "中药铺", "Herb shop"),
    apac: L("中药行常见", "Common at Chinese herb shops", "中药行", "Chinese herb shop"),
    jp: L("中華食材店；代替はハトムギ", "Chinese grocer; job's tears instead", "中華食材店", "Chinese grocer"),
    me: L("不易买，省略即可", "Rarely stocked; omit", "—", "—"),
    generic: L("省略，用薏米代替", "Omit and use job's tears", "—", "—")
  },
  mulberry: {
    na: L("中东超市或健康食品店的 dried mulberry", "Dried mulberry at Middle Eastern grocers or health-food stores", "中东超市/健康食品店", "Middle Eastern grocer"),
    eu: L("土耳其超市的 dried mulberry（dut）", "Dried mulberry (dut) at Turkish grocers", "Turkish grocer", "Turkish grocer"),
    apac: L("亚洲超市干货区", "Asian dried-goods aisle", "亚洲超市", "Asian grocer"),
    jp: L("中華食材店の乾燥桑の実", "Dried mulberry at Chinese grocers", "中華食材店", "Chinese grocer"),
    me: L("中东超市很常见", "Very common in Middle Eastern shops", "中东超市", "Middle Eastern grocer"),
    generic: L("替代用葡萄干（偏甜，量减半）", "Use raisins instead, half the amount", "—", "—")
  },
  porkliver: {
    na: L("亚洲超市或拉美超市的 pork liver", "Pork liver at Asian or Latin grocers", "亚洲/拉美超市", "Asian or Latin grocer"),
    eu: L("肉铺 butcher 直接要 pig's liver（肝）", "Ask the butcher for pig's liver", "肉铺", "Butcher"),
    apac: L("菜市场或超市肉柜", "Wet market or supermarket counter", "菜市场", "Wet market"),
    jp: L("スーパーのレバーで可", "Supermarket liver is fine", "スーパー", "Supermarket"),
    me: L("不易买；换鸡肝", "Hard to find; use chicken liver", "—", "—"),
    generic: L("换鸡肝，做法一样", "Use chicken liver the same way", "—", "—")
  },
  codonopsis: {
    na: L("中药铺的党参；买不到用山药 + 红枣补甘味", "Codonopsis at herb shops; yam plus dates as substitute", "中药铺", "Herb shop"),
    eu: L("中药铺；替代用山药", "Herb shops; yam as substitute", "中药铺", "Herb shop"),
    apac: L("中药行/汤料档常见", "Common at Chinese herb shops", "中药行", "Chinese herb shop"),
    jp: L("中華食材店；代替は山芋とナツメ", "Chinese grocer; yam and dates instead", "中華食材店", "Chinese grocer"),
    me: L("不易买，可省略", "Rarely stocked; omit", "—", "—"),
    generic: L("省略，用山药红枣代替", "Omit; use yam and dates", "—", "—")
  },
  polygonatum: {
    na: L("中药铺的玉竹片；替代用百合 + 雪梨", "Polygonatum at herb shops; lily bulb plus pear instead", "中药铺", "Herb shop"),
    eu: L("中药铺；替代用百合", "Herb shops; lily bulb as substitute", "中药铺", "Herb shop"),
    apac: L("中药行/汤料档", "Chinese herb shops", "中药行", "Chinese herb shop"),
    jp: L("中華食材店；代替はユリ根", "Chinese grocer; lily bulb instead", "中華食材店", "Chinese grocer"),
    me: L("不易买，可省略", "Rarely stocked; omit", "—", "—"),
    generic: L("省略，用百合代替", "Omit; use lily bulb", "—", "—")
  },
  purslane: {
    na: L("中东超市的 dried purslane（与 mouloukhieh 同类）", "Dried purslane at Middle Eastern grocers", "中东超市", "Middle Eastern grocer"),
    eu: L("土耳其/中东超市的 dried purslane", "Dried purslane at Turkish or Middle Eastern grocers", "土耳其超市", "Turkish grocer"),
    apac: L("亚洲超市干货区的马齿苋干", "Dried purslane in Asian dried-goods aisles", "亚洲超市", "Asian grocer"),
    jp: L("中華食材店の干しスベリヒユ", "Dried purslane at Chinese grocers", "中華食材店", "Chinese grocer"),
    me: L("中东超市常见", "Common in Middle Eastern shops", "中东超市", "Middle Eastern grocer"),
    generic: L("买不到可省略", "Omit if unavailable", "—", "—")
  },
  luffa: {
    na: L("亚洲超市的 luffa / 丝瓜；替代用西葫芦", "Luffa at Asian grocers; courgette as substitute", "亚洲超市", "Asian grocer"),
    eu: L("亚洲超市的 luffa；替代用 courgette", "Luffa at Asian grocers; courgette instead", "亚洲超市", "Asian grocer"),
    apac: L("菜市场很常见", "Common in wet markets", "菜市场", "Wet market"),
    jp: L("スーパーのヘチマ（沖縄系）；代替はズッキーニ", "Okinawan loofah; courgette instead", "スーパー", "Supermarket"),
    me: L("替代用西葫芦，口感接近", "Use courgette; texture is close", "—", "—"),
    generic: L("用西葫芦代替", "Use courgette", "—", "—")
  },
  couchgrass: {
    na: L("中药铺的白茅根；替代用玉米须 + 薏米", "Couch grass root at herb shops; corn silk plus job's tears instead", "中药铺", "Herb shop"),
    eu: L("中药铺；替代用薏米", "Herb shops; job's tears instead", "中药铺", "Herb shop"),
    apac: L("中药行或凉茶铺常见", "Chinese herb shops or herbal tea shops", "中药行", "Chinese herb shop"),
    jp: L("中華食材店；代替はハトムギ", "Chinese grocer; job's tears instead", "中華食材店", "Chinese grocer"),
    me: L("不易买，可省略", "Hard to find; omit", "—", "—"),
    generic: L("省略，用薏米代替", "Omit; use job's tears", "—", "—")
  },
  woodear: {
    na: L("亚洲超市干货区的 wood ear / black fungus", "Wood ear in the Asian dried-goods aisle", "亚洲超市", "Asian grocer"),
    eu: L("亚洲超市或中东超市干货区", "Asian or Middle Eastern grocers", "亚洲超市", "Asian grocer"),
    apac: L("亚洲超市或杂货店常见", "Asian grocers or general stores", "亚洲超市", "Asian grocer"),
    jp: L("中華食材店のきくらげ", "Dried wood ear at Chinese grocers", "中華食材店", "Chinese grocer"),
    me: L("亚洲超市干货区", "Asian dried-goods aisle", "亚洲超市", "Asian grocer"),
    generic: L("亚洲超市干货区，或网购", "Asian grocers or online", "亚洲超市", "Asian grocer")
  },
  kumquat: {
    na: L("亚洲或拉美超市的 kumquat（冬季常见）", "Kumquats at Asian or Latin grocers in season", "亚洲超市", "Asian grocer"),
    eu: L("大型超市冬季有；替代用橙皮", "Large supermarkets in season; orange zest instead", "大型超市", "Supermarket"),
    apac: L("菜市场很常见", "Common in wet markets", "菜市场", "Wet market"),
    jp: L("スーパーのキンカン（冬）", "Kumquats in winter", "スーパー", "Supermarket"),
    me: L("较少见，用橙皮少量代替", "Rare; use a little orange zest", "—", "—"),
    generic: L("用橙皮少量代替", "Use a little orange zest", "—", "—")
  },
  garland: {
    na: L("亚洲超市的 tong ho（茼蒿）", "Tong ho at Asian grocers", "亚洲超市", "Asian grocer"),
    eu: L("亚洲超市的 garland chrysanthemum", "Garland chrysanthemum at Asian grocers", "亚洲超市", "Asian grocer"),
    apac: L("菜市场很常见", "Common in wet markets", "菜市场", "Wet market"),
    jp: L("スーパーの春菊でそのまま代用可", "Spring chrysanthemum works directly", "スーパー", "Supermarket"),
    me: L("较少见，用菠菜代替", "Rare; use spinach", "—", "—"),
    generic: L("用菠菜代替", "Use spinach", "—", "—")
  },
  hawthorn: {
    na: L("中药铺或亚洲超市的 dried hawthorn slices", "Dried hawthorn slices at herb shops or Asian grocers", "中药铺", "Herb shop"),
    eu: L("中药铺/亚洲超市", "Herb shops or Asian grocers", "中药铺", "Herb shop"),
    apac: L("超市干货区或中药行", "Dried-goods aisle or Chinese herb shops", "亚洲超市", "Asian grocer"),
    jp: L("中華食材店の干しサンザシ", "Dried hawthorn at Chinese grocers", "中華食材店", "Chinese grocer"),
    me: L("较少见，可省略", "Rare; omit", "—", "—"),
    generic: L("买不到可省略", "Omit if unavailable", "—", "—")
  }
};

(function main() {
  /* 取现有食材条目，只补 loc，不动其他字段 */
  const ctx = vm.createContext({ window: {}, console });
  vm.runInContext(fs.readFileSync(path.join(ROOT, "zhiwei-demo", "assets", "data.js"), "utf8"), ctx);
  const ZW = ctx.window.ZW;

  const ingredients = {};
  const missing = [];
  Object.keys(REGIONS).forEach((id) => {
    const base = (ZW.ingredients || {})[id];
    if (!base) { missing.push(id); return; }
    ingredients[id] = Object.assign({}, base, { loc: REGIONS[id], universal: false });
  });

  if (missing.length) {
    console.log("  ⚠ 这些 id 在 data.js 里没有，已跳过：" + missing.join("、"));
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const file = path.join(OUT_DIR, "ingredients-regions-" + stamp + ".json");
  store.writeJson(file, {
    _type: "import-candidate",
    _source: "region-data",
    imported_at: new Date().toISOString(),
    imported_by: "团队手工补地区数据",
    topic: "补 " + Object.keys(ingredients).length + " 个食材的地区替代",
    status: "pending_audit",
    note: "只补食材的地区替代与购买点，不含方案。北美/欧洲/亚太写具体店名，日本/中东写通用说法，没把握的不编。",
    payload: { conditions: [], ingredients: ingredients, sources: {} }
  });

  console.log("");
  console.log("  知味 · 补地区数据");
  console.log("");
  console.log("  补了 " + Object.keys(ingredients).length + " 个食材 × 6 个地区");
  console.log("  " + Object.keys(ingredients).map((id) => ingredients[id].zh).join("、"));
  console.log("");
  console.log("  已写入：" + path.relative(ROOT, file));
  console.log("  下一步：node tools/pipeline.js --by \"你的名字\"");
  console.log("");
})();
