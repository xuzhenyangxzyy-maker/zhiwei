/* =========================================================================
   知味 ZhiWei · 演示版语料库
   - 预置 10 条「知乎风格」食疗语料（MVP 阶段按计划书要求预置 5–10 条）
   - 食材跨文化适配库（按地区：北美 / 欧洲 / 亚太 / 日本 / 中东）
   - 所有内容仅作饮食文化参考，不含诊断、治疗、用药建议
   ========================================================================= */
window.ZW = {
  meta: {
    name_zh: "知味 ZhiWei",
    name_en: "ZhiWei",
    tagline_zh: "把知乎的养生智慧，翻译成世界的日常。",
    tagline_en: "Turning Chinese food-therapy wisdom into everyday meals abroad.",
    corpus_note_zh: "演示版使用 10 条预置语料 + 本地规则引擎；正式版接入知乎检索 API 与大模型结构化抽取。",
    corpus_note_en: "Demo build: 10 pre-set Zhihu entries + local rule engine. Production: Zhihu retrieval API + LLM extraction.",
    disclaimer_zh: "本内容为健康科普与饮食文化参考，不构成医疗诊断、治疗或用药建议。如有不适请咨询专业医师。",
    disclaimer_en: "For health education and culinary culture reference only. Not medical diagnosis, treatment, or prescription advice. Please consult a licensed clinician if you feel unwell."
  },

  /* ---------------- 国家 / 地区 ---------------- */
  countries: [
    { code: "US", zh: "美国", en: "United States", flag: "🇺🇸", region: "na",
      note_zh: "亚洲超市（H Mart、99 Ranch、Weee!）与主流超市并存，药材可去中药铺或线上。",
      note_en: "Asian grocers (H Mart, 99 Ranch, Weee!) sit next to mainstream stores; herbs from TCM shops or online." },
    { code: "CA", zh: "加拿大", en: "Canada", flag: "🇨🇦", region: "na",
      note_zh: "T&T 大统华、H Mart 覆盖主要华人区，草药类可线上订购。",
      note_en: "T&T and H Mart cover most Chinese neighbourhoods; herbs ship online." },
    { code: "UK", zh: "英国", en: "United Kingdom", flag: "🇬🇧", region: "eu",
      note_zh: "亚洲超市（SeeWoo、Loon Fung）+ Holland & Barrett；药材多在中医诊所附设药房。",
      note_en: "Asian grocers (SeeWoo, Loon Fung) plus Holland & Barrett; herbs usually via TCM clinic dispensaries." },
    { code: "DE", zh: "德国", en: "Germany", flag: "🇩🇪", region: "eu",
      note_zh: "Go Asia 等亚洲超市 + Apotheke / Reformhaus，草药建议线上预订。",
      note_en: "Go Asia and similar Asian markets plus Apotheke / Reformhaus; herbs best ordered online." },
    { code: "AU", zh: "澳大利亚", en: "Australia", flag: "🇦🇺", region: "apac",
      note_zh: "Coles / Woolworths 打底，华人区的亚洲超市补食材，唐人街有中药行。",
      note_en: "Coles / Woolworths for staples, Asian grocers in Chinatown districts, TCM shops nearby." },
    { code: "SG", zh: "新加坡", en: "Singapore", flag: "🇸🇬", region: "apac",
      note_zh: "FairPrice、Don Don Donki、牛车水药材店，食材最容易一次凑齐。",
      note_en: "FairPrice, Don Don Donki and Chinatown herb shops — easiest place to gather everything at once." },
    { code: "MY", zh: "马来西亚", en: "Malaysia", flag: "🇲🇾", region: "apac",
      note_zh: "99 Speedmart、Tesco 与中药行都很普遍；请注意清真（Halal）认证。",
      note_en: "99 Speedmart, Tesco and Chinese medicine halls are common; watch for Halal certification." },
    { code: "JP", zh: "日本", en: "Japan", flag: "🇯🇵", region: "jp",
      note_zh: "業務スーパー、中華食材店；漢方薬局可买药材，注意成分标示。",
      note_en: "Gyomu Super and Chinese grocery stores; kampo pharmacies stock herbs — check ingredient labels." },
    { code: "AE", zh: "阿联酋", en: "UAE", flag: "🇦🇪", region: "me",
      note_zh: "Waitrose、Spinneys、Union Coop；需回避猪肉与酒精，肉类选 Halal 认证。",
      note_en: "Waitrose, Spinneys, Union Coop; avoid pork and alcohol, choose Halal-certified meat." },
    { code: "OTHER", zh: "其他国家", en: "Elsewhere", flag: "🌍", region: "generic",
      note_zh: "优先找亚洲超市或线上亚洲食品店；核心食材可用本地近似食材替代。",
      note_en: "Look for an Asian grocer or online Asian food store; core ingredients have local stand-ins." }
  ],

  /* ---------------- 食材 + 跨文化替代 ---------------- */
  /* universal: 当地主流超市即可买到 */
  ingredients: {
    ginger:   { zh: "生姜", en: "Fresh ginger", universal: true },
    pear:     { zh: "雪梨", en: "Pear", universal: true,
                note_zh: "选 Bartlett / Conference 等水分足的梨即可", note_en: "Any juicy pear works (Bartlett, Conference)" },
    brownsugar:{ zh: "红糖", en: "Brown / muscovado sugar", universal: true,
                note_zh: "没有红糖可用黑糖或 muscovado 代替", note_en: "Dark muscovado is the closest match" },
    rock_sugar:{ zh: "冰糖", en: "Rock sugar", universal: true,
                note_zh: "可用白砂糖减量代替", note_en: "White sugar works, use less" },
    honey:    { zh: "蜂蜜", en: "Honey", universal: true },
    egg:      { zh: "鸡蛋", en: "Eggs", universal: true },
    chicken:  { zh: "鸡肉", en: "Chicken", universal: true,
                note_zh: "清真饮食请选 Halal 认证禽肉", note_en: "Choose Halal-certified poultry if applicable" },
    lamb:     { zh: "羊肉", en: "Lamb", universal: true,
                note_zh: "超市或清真肉铺的羊肩/羊腿肉都可", note_en: "Lamb shoulder or leg from any butcher or Halal shop" },
    pepper:   { zh: "黑胡椒", en: "Black pepper", universal: true },
    mung:     { zh: "绿豆", en: "Mung beans", universal: false,
                loc: {
                  na:   { alt_zh: "亚洲超市或印度杂货店的 whole mung bean", alt_en: "Whole mung beans at Asian or Indian grocers", store_zh: "H Mart / 印度杂货店", store_en: "H Mart / Indian grocer" },
                  eu:   { alt_zh: "亚洲超市或中东杂货店的 mung bean", alt_en: "Asian or Middle-Eastern grocers stock mung beans", store_zh: "亚洲超市 / 中东杂货店", store_en: "Asian / Middle-Eastern grocer" },
                  apac: { alt_zh: "超市杂粮区即有（FairPrice、Coles 常见）", alt_en: "In the dried-goods aisle at FairPrice / Coles", store_zh: "FairPrice / Coles", store_en: "FairPrice / Coles" },
                  jp:   { alt_zh: "業務スーパー の緑豆（もやし豆）", alt_en: "Gyomu Super sells dried mung beans", store_zh: "業務スーパー", store_en: "Gyomu Super" },
                  me:   { alt_zh: "印度/亚洲杂货店的 mung bean", alt_en: "Indian or Asian grocers carry mung beans", store_zh: "Spinneys / 印度杂货店", store_en: "Spinneys / Indian grocer" },
                  generic: { alt_zh: "亚洲超市或印度杂货店", alt_en: "Asian or Indian grocery store", store_zh: "亚洲超市", store_en: "Asian grocer" }
                } },

    yam:      { zh: "山药", en: "Chinese yam (nagaimo)", universal: false,
                loc: {
                  na:   { alt_zh: "H Mart / 99 Ranch 的日本长芋（nagaimo）；买不到就用欧防风 parsnip 或白心地瓜，口感接近", alt_en: "Nagaimo at H Mart / 99 Ranch; if missing, parsnip or white sweet potato gives a similar starchy texture", store_zh: "H Mart / 99 Ranch", store_en: "H Mart / 99 Ranch" },
                  eu:   { alt_zh: "亚洲超市（SeeWoo、Loon Fung）的长芋；替代用 parsnip 或 cassava", alt_en: "Nagaimo at SeeWoo / Loon Fung; substitute parsnip or cassava", store_zh: "亚洲超市", store_en: "Asian grocer" },
                  apac: { alt_zh: "亚洲超市的 nagaimo；替代用 parsnip、芋头或日本山药", alt_en: "Nagaimo at Asian grocers; substitute parsnip or taro", store_zh: "亚洲超市 / Donki", store_en: "Asian grocer / Don Don Donki" },
                  jp:   { alt_zh: "スーパーの長芋でそのまま代用可", alt_en: "Japanese nagaimo straight from any supermarket", store_zh: "スーパー", store_en: "Any supermarket" },
                  me:   { alt_zh: "亚洲超市的 nagaimo；替代用 parsnip", alt_en: "Nagaimo at Asian grocers; parsnip as a stand-in", store_zh: "亚洲超市", store_en: "Asian grocer" },
                  generic: { alt_zh: "亚洲超市的 nagaimo，或本地 parsnip / 白薯", alt_en: "Nagaimo at an Asian grocer, or local parsnip / white sweet potato", store_zh: "亚洲超市", store_en: "Asian grocer" }
                } },

    dates:    { zh: "红枣", en: "Dried red dates (jujube)", universal: false,
                loc: {
                  na:   { alt_zh: "亚洲超市或 Costco 的 dried jujube；买不到用中东超市的 Medjool 椰枣，甜度高需减半", alt_en: "Dried jujube at Asian grocers or Costco; Medjool dates from a Middle-Eastern shop work if you halve the amount", store_zh: "H Mart / Amazon / 中东杂货店", store_en: "H Mart / Amazon / Middle-Eastern grocer" },
                  eu:   { alt_zh: "亚洲超市或 Holland & Barrett 的红枣；替代用 Medjool 椰枣", alt_en: "Asian grocers or Holland & Barrett; substitute Medjool dates", store_zh: "亚洲超市 / Holland & Barrett", store_en: "Asian grocer / Holland & Barrett" },
                  apac: { alt_zh: "亚洲超市、中药行的红枣；替代用椰枣", alt_en: "Asian grocers and herb halls stock jujube; dates as a substitute", store_zh: "亚洲超市 / 中药行", store_en: "Asian grocer / herb hall" },
                  jp:   { alt_zh: "中華食材店の乾燥なつめ；代替はデーツ", alt_en: "Dried jujube at Chinese grocery stores; dates as substitute", store_zh: "中華食材店", store_en: "Chinese grocery" },
                  me:   { alt_zh: "中东超市就有 dried jujube，或用当地 Medjool 椰枣", alt_en: "Local Middle-Eastern shops sell dried jujube — or just use Medjool dates", store_zh: "中东超市", store_en: "Middle-Eastern grocer" },
                  generic: { alt_zh: "亚洲超市的红枣，或中东椰枣", alt_en: "Dried jujube at an Asian grocer, or Medjool dates", store_zh: "亚洲超市", store_en: "Asian grocer" }
                } },

    longan:   { zh: "桂圆（龙眼干）", en: "Dried longan", universal: false,
                loc: {
                  na:   { alt_zh: "亚洲超市干货区的 dried longan；替代用葡萄干或黑糖增加甜润", alt_en: "Dried longan in the Asian dried-goods aisle; raisins or dark sugar work as a stand-in", store_zh: "H Mart / 99 Ranch", store_en: "H Mart / 99 Ranch" },
                  eu:   { alt_zh: "亚洲超市的 dried longan；替代用葡萄干 + 少许黑糖", alt_en: "Dried longan at Asian grocers; raisins plus dark sugar as substitute", store_zh: "亚洲超市", store_en: "Asian grocer" },
                  apac: { alt_zh: "亚洲超市/中药行的桂圆干；替代用葡萄干", alt_en: "Asian grocers and herb halls; raisins as substitute", store_zh: "亚洲超市 / 中药行", store_en: "Asian grocer / herb hall" },
                  jp:   { alt_zh: "中華食材店の干し龍眼；代替はレーズン", alt_en: "Dried longan at Chinese grocery; raisins as substitute", store_zh: "中華食材店", store_en: "Chinese grocery" },
                  me:   { alt_zh: "亚洲超市的 dried longan；替代用椰枣或葡萄干", alt_en: "Asian grocers stock it; dates or raisins as substitute", store_zh: "亚洲超市", store_en: "Asian grocer" },
                  generic: { alt_zh: "亚洲超市的桂圆干，替代用葡萄干", alt_en: "Dried longan at an Asian grocer, or raisins", store_zh: "亚洲超市", store_en: "Asian grocer" }
                } },

    millet:   { zh: "小米", en: "Millet", universal: false,
                loc: {
                  na:   { alt_zh: "健康食品店/印度杂货店的 millet；替代用玉米糁 polenta 或藜麦", alt_en: "Millet at health-food or Indian grocers; polenta or quinoa are close substitutes", store_zh: "Whole Foods / 印度杂货店", store_en: "Whole Foods / Indian grocer" },
                  eu:   { alt_zh: "Reformhaus / 有机超市的 hirse（小米）；替代用玉米糁", alt_en: "Hirse (millet) at Reformhaus or organic stores; polenta as substitute", store_zh: "Reformhaus / 有机超市", store_en: "Reformhaus / organic store" },
                  apac: { alt_zh: "超市杂粮区的小米；替代用玉米糁", alt_en: "Millet in supermarket grain aisles; polenta as substitute", store_zh: "FairPrice / Coles", store_en: "FairPrice / Coles" },
                  jp:   { alt_zh: "スーパーの粟（あわ）；代替はとうもろこしの粉", alt_en: "Awa (millet) at supermarkets; cornmeal as substitute", store_zh: "スーパー", store_en: "Supermarket" },
                  me:   { alt_zh: "有机超市的 millet；替代用玉米糁", alt_en: "Millet at organic stores; cornmeal as substitute", store_zh: "Organic store", store_en: "Organic store" },
                  generic: { alt_zh: "健康食品店的小米，替代用玉米糁或藜麦", alt_en: "Millet at health-food stores; cornmeal or quinoa", store_zh: "健康食品店", store_en: "Health-food store" }
                } },

    goji:     { zh: "枸杞", en: "Goji berries", universal: false,
                loc: {
                  na:   { alt_zh: "Costco / Whole Foods 的 goji berries；替代用蔓越莓干（偏酸）", alt_en: "Goji berries at Costco / Whole Foods; dried cranberries as substitute (tarter)", store_zh: "Costco / Whole Foods", store_en: "Costco / Whole Foods" },
                  eu:   { alt_zh: "Holland & Barrett 的 goji berries；替代用蔓越莓干", alt_en: "Goji berries at Holland & Barrett; cranberries as substitute", store_zh: "Holland & Barrett", store_en: "Holland & Barrett" },
                  apac: { alt_zh: "亚洲超市/中药行的枸杞；替代用蔓越莓干", alt_en: "Asian grocers and herb halls; cranberries as substitute", store_zh: "亚洲超市 / 中药行", store_en: "Asian grocer / herb hall" },
                  jp:   { alt_zh: "中華食材店のクコの実；代替はドライクランベリー", alt_en: "Goji at Chinese grocery; dried cranberries as substitute", store_zh: "中華食材店", store_en: "Chinese grocery" },
                  me:   { alt_zh: "有机超市的 goji berries；替代用蔓越莓干", alt_en: "Goji at organic stores; cranberries as substitute", store_zh: "Organic store", store_en: "Organic store" },
                  generic: { alt_zh: "亚洲超市的枸杞，替代用蔓越莓干", alt_en: "Goji at an Asian grocer, or dried cranberries", store_zh: "亚洲超市", store_en: "Asian grocer" }
                } },

    fungus:   { zh: "银耳", en: "White fungus (snow fungus)", universal: false,
                loc: {
                  na:   { alt_zh: "亚洲超市干货区的 snow fungus；买不到用燕麦片 + 少许奇亚籽煮出黏稠口感", alt_en: "Snow fungus in the Asian dried-goods aisle; oats plus a little chia mimic the silky texture", store_zh: "H Mart / 99 Ranch", store_en: "H Mart / 99 Ranch" },
                  eu:   { alt_zh: "亚洲超市的 snow fungus；替代用燕麦 + 奇亚籽", alt_en: "Snow fungus at Asian grocers; oats plus chia as substitute", store_zh: "亚洲超市", store_en: "Asian grocer" },
                  apac: { alt_zh: "亚洲超市/中药行的雪耳；替代用燕麦 + 奇亚籽", alt_en: "Asian grocers and herb halls; oats plus chia as substitute", store_zh: "亚洲超市", store_en: "Asian grocer" },
                  jp:   { alt_zh: "中華食材店の白きくらげ；代替はオートミール＋チアシード", alt_en: "White fungus at Chinese grocery; oats plus chia as substitute", store_zh: "中華食材店", store_en: "Chinese grocery" },
                  me:   { alt_zh: "亚洲超市的 snow fungus；替代用燕麦 + 奇亚籽", alt_en: "Asian grocers stock it; oats plus chia as substitute", store_zh: "亚洲超市", store_en: "Asian grocer" },
                  generic: { alt_zh: "亚洲超市的银耳，替代用燕麦 + 奇亚籽", alt_en: "White fungus at an Asian grocer; oats plus chia", store_zh: "亚洲超市", store_en: "Asian grocer" }
                } },

    lily:     { zh: "百合", en: "Lily bulb", universal: false,
                loc: {
                  na:   { alt_zh: "亚洲超市冷藏区的鲜百合或干货区干百合；实在没有就用雪梨 + 蜂蜜走同一思路", alt_en: "Fresh or dried lily bulb at Asian grocers; if missing, pear plus honey follows the same idea", store_zh: "H Mart / 99 Ranch", store_en: "H Mart / 99 Ranch" },
                  eu:   { alt_zh: "亚洲超市的干百合；替代用雪梨 + 蜂蜜", alt_en: "Dried lily bulb at Asian grocers; pear plus honey as substitute", store_zh: "亚洲超市", store_en: "Asian grocer" },
                  apac: { alt_zh: "亚洲超市/中药行的百合；替代用雪梨 + 蜂蜜", alt_en: "Asian grocers and herb halls; pear plus honey as substitute", store_zh: "亚洲超市 / 中药行", store_en: "Asian grocer / herb hall" },
                  jp:   { alt_zh: "中華食材店の百合根；代替は梨＋はちみつ", alt_en: "Lily bulb at Chinese grocery; pear plus honey as substitute", store_zh: "中華食材店", store_en: "Chinese grocery" },
                  me:   { alt_zh: "亚洲超市的干百合；替代用雪梨 + 蜂蜜", alt_en: "Dried lily bulb at Asian grocers; pear plus honey as substitute", store_zh: "亚洲超市", store_en: "Asian grocer" },
                  generic: { alt_zh: "亚洲超市的百合，替代用雪梨 + 蜂蜜", alt_en: "Lily bulb at an Asian grocer; pear plus honey", store_zh: "亚洲超市", store_en: "Asian grocer" }
                } },

    adzuki:   { zh: "赤小豆", en: "Adzuki beans", universal: false,
                loc: {
                  na:   { alt_zh: "亚洲超市/日本超市的 adzuki；替代用无糖罐装 red kidney beans，煮前冲净", alt_en: "Adzuki at Asian or Japanese grocers; unsweetened canned kidney beans work, rinsed first", store_zh: "H Mart / 日本超市", store_en: "H Mart / Japanese grocer" },
                  eu:   { alt_zh: "亚洲超市的 adzuki；替代用无糖罐装红腰豆", alt_en: "Adzuki at Asian grocers; unsweetened canned kidney beans as substitute", store_zh: "亚洲超市", store_en: "Asian grocer" },
                  apac: { alt_zh: "亚洲超市/超市杂粮区的红豆；替代用红腰豆", alt_en: "Adzuki in Asian grocers or supermarket grain aisles; kidney beans as substitute", store_zh: "亚洲超市 / FairPrice", store_en: "Asian grocer / FairPrice" },
                  jp:   { alt_zh: "スーパーの小豆でそのまま", alt_en: "Japanese azuki straight from the supermarket", store_zh: "スーパー", store_en: "Supermarket" },
                  me:   { alt_zh: "亚洲超市的 adzuki；替代用红腰豆", alt_en: "Adzuki at Asian grocers; kidney beans as substitute", store_zh: "亚洲超市", store_en: "Asian grocer" },
                  generic: { alt_zh: "亚洲超市的赤小豆，替代用红腰豆", alt_en: "Adzuki at an Asian grocer, or kidney beans", store_zh: "亚洲超市", store_en: "Asian grocer" }
                } },

    jobtears: { zh: "薏米", en: "Job's tears (pearl barley)", universal: false,
                loc: {
                  na:   { alt_zh: "亚洲超市的 Job's tears；替代用 pearl barley（主流超市就有，口感最接近）", alt_en: "Job's tears at Asian grocers; pearl barley from any supermarket is the closest match", store_zh: "H Mart / 主流超市", store_en: "H Mart / any supermarket" },
                  eu:   { alt_zh: "亚洲超市的 Job's tears；替代用 pearl barley（超市常见）", alt_en: "Job's tears at Asian grocers; pearl barley is everywhere", store_zh: "亚洲超市 / 超市", store_en: "Asian grocer / supermarket" },
                  apac: { alt_zh: "亚洲超市的薏米；替代用 pearl barley", alt_en: "Job's tears at Asian grocers; pearl barley as substitute", store_zh: "亚洲超市", store_en: "Asian grocer" },
                  jp:   { alt_zh: "中華食材店のハトムギ；代替は押し麦", alt_en: "Job's tears at Chinese grocery; pearl barley as substitute", store_zh: "中華食材店", store_en: "Chinese grocery" },
                  me:   { alt_zh: "亚洲超市的薏米；替代用 pearl barley", alt_en: "Job's tears at Asian grocers; pearl barley as substitute", store_zh: "亚洲超市", store_en: "Asian grocer" },
                  generic: { alt_zh: "亚洲超市的薏米，替代用 pearl barley（大麦仁）", alt_en: "Job's tears at an Asian grocer, or pearl barley", store_zh: "亚洲超市", store_en: "Asian grocer" }
                } },

    peel:     { zh: "陈皮", en: "Dried tangerine peel", universal: false,
                loc: {
                  na:   { alt_zh: "中药铺/亚洲超市的陈皮；替代用新鲜橙皮擦屑，晒干 10 分钟", alt_en: "TCM shops or Asian grocers; fresh orange zest dried for 10 minutes works", store_zh: "中药铺 / 亚洲超市", store_en: "TCM shop / Asian grocer" },
                  eu:   { alt_zh: "亚洲超市的陈皮；替代用新鲜橙皮屑", alt_en: "Asian grocers; fresh orange zest as substitute", store_zh: "亚洲超市", store_en: "Asian grocer" },
                  apac: { alt_zh: "中药行/亚洲超市的陈皮；替代用橙皮屑", alt_en: "Herb halls and Asian grocers; orange zest as substitute", store_zh: "中药行", store_en: "Herb hall" },
                  jp:   { alt_zh: "中華食材店の陳皮；代替はオレンジの皮", alt_en: "Dried peel at Chinese grocery; orange zest as substitute", store_zh: "中華食材店", store_en: "Chinese grocery" },
                  me:   { alt_zh: "亚洲超市的陈皮；替代用橙皮屑", alt_en: "Asian grocers; orange zest as substitute", store_zh: "亚洲超市", store_en: "Asian grocer" },
                  generic: { alt_zh: "中药铺的陈皮，替代用橙皮屑", alt_en: "Dried peel at a TCM shop, or orange zest", store_zh: "中药铺", store_en: "TCM shop" }
                } },

    jujube_seed:{ zh: "酸枣仁", en: "Sour jujube seed", universal: false,
                loc: {
                  na:   { alt_zh: "需去中药铺或线上配方店；买不到就省略，用百合 + 莲子走安神思路", alt_en: "Only at TCM dispensaries or online herb shops; if unavailable, skip it and rely on lily bulb plus lotus seed", store_zh: "中药铺 / 线上", store_en: "TCM dispensary / online" },
                  eu:   { alt_zh: "中医诊所药房或线上；买不到就省略，用百合 + 莲子", alt_en: "TCM clinic dispensary or online; otherwise skip and use lily bulb plus lotus seed", store_zh: "中医诊所药房", store_en: "TCM clinic dispensary" },
                  apac: { alt_zh: "中药行即有；买不到就省略，用百合 + 莲子", alt_en: "Available at Chinese herb halls; otherwise skip and use lily bulb plus lotus seed", store_zh: "中药行", store_en: "Chinese herb hall" },
                  jp:   { alt_zh: "漢方薬局で購入可；なければ省略して百合＋蓮子で", alt_en: "Kampo pharmacies stock it; otherwise skip and use lily plus lotus seed", store_zh: "漢方薬局", store_en: "Kampo pharmacy" },
                  me:   { alt_zh: "亚洲超市/中药铺或线上；买不到就省略", alt_en: "Asian grocers, TCM shops, or online; skip if unavailable", store_zh: "亚洲超市", store_en: "Asian grocer" },
                  generic: { alt_zh: "中药铺或线上，买不到就省略", alt_en: "TCM shop or online; skip if unavailable", store_zh: "中药铺", store_en: "TCM shop" }
                } },

    lotus:    { zh: "莲子", en: "Lotus seeds", universal: false,
                loc: {
                  na:   { alt_zh: "亚洲超市干货区的 dried lotus seeds；替代用板栗或白芸豆", alt_en: "Dried lotus seeds at Asian grocers; chestnuts or white beans as substitute", store_zh: "H Mart / 99 Ranch", store_en: "H Mart / 99 Ranch" },
                  eu:   { alt_zh: "亚洲超市的 dried lotus seeds；替代用板栗", alt_en: "Dried lotus seeds at Asian grocers; chestnuts as substitute", store_zh: "亚洲超市", store_en: "Asian grocer" },
                  apac: { alt_zh: "亚洲超市/中药行的莲子；替代用板栗", alt_en: "Asian grocers and herb halls; chestnuts as substitute", store_zh: "亚洲超市", store_en: "Asian grocer" },
                  jp:   { alt_zh: "中華食材店の蓮の実；代替は栗", alt_en: "Lotus seeds at Chinese grocery; chestnuts as substitute", store_zh: "中華食材店", store_en: "Chinese grocery" },
                  me:   { alt_zh: "亚洲超市的莲子；替代用板栗", alt_en: "Asian grocers stock them; chestnuts as substitute", store_zh: "亚洲超市", store_en: "Asian grocer" },
                  generic: { alt_zh: "亚洲超市的莲子，替代用板栗", alt_en: "Lotus seeds at an Asian grocer, or chestnuts", store_zh: "亚洲超市", store_en: "Asian grocer" }
                } },

    astragalus:{ zh: "黄芪", en: "Astragalus root", universal: false,
                loc: {
                  na:   { alt_zh: "中药铺或亚洲超市汤料区；买不到就省略，用红枣 + 山药补足甘润", alt_en: "TCM shops or the soup section of Asian grocers; if missing, skip and lean on dates plus yam", store_zh: "中药铺 / 亚洲超市", store_en: "TCM shop / Asian grocer" },
                  eu:   { alt_zh: "中医诊所药房或线上；买不到就省略", alt_en: "TCM clinic dispensary or online; skip if unavailable", store_zh: "中医诊所药房", store_en: "TCM clinic dispensary" },
                  apac: { alt_zh: "中药行/亚洲超市汤料区；买不到就省略", alt_en: "Chinese herb halls or Asian grocers; skip if unavailable", store_zh: "中药行", store_en: "Chinese herb hall" },
                  jp:   { alt_zh: "漢方薬局の黄芪（オウギ）；なければ省略", alt_en: "Ougi at kampo pharmacies; skip if unavailable", store_zh: "漢方薬局", store_en: "Kampo pharmacy" },
                  me:   { alt_zh: "亚洲超市汤料区；买不到就省略", alt_en: "Asian grocers' soup aisle; skip if unavailable", store_zh: "亚洲超市", store_en: "Asian grocer" },
                  generic: { alt_zh: "中药铺，买不到就省略", alt_en: "TCM shop; skip if unavailable", store_zh: "中药铺", store_en: "TCM shop" }
                } },

    dongquai: { zh: "当归", en: "Dong quai", universal: false,
                loc: {
                  na:   { alt_zh: "中药铺或线上；买不到就省略，用生姜 + 黑糖达到同样的温热方向", alt_en: "TCM shops or online; if missing, skip and use ginger plus dark sugar for the same warming direction", store_zh: "中药铺 / 线上", store_en: "TCM shop / online" },
                  eu:   { alt_zh: "中医诊所药房或线上；买不到就省略", alt_en: "TCM clinic dispensary or online; skip if unavailable", store_zh: "中医诊所药房", store_en: "TCM clinic dispensary" },
                  apac: { alt_zh: "中药行即有；买不到就省略", alt_en: "Chinese herb halls stock it; skip if unavailable", store_zh: "中药行", store_en: "Chinese herb hall" },
                  jp:   { alt_zh: "漢方薬局の当帰；なければ省略", alt_en: "Touki at kampo pharmacies; skip if unavailable", store_zh: "漢方薬局", store_en: "Kampo pharmacy" },
                  me:   { alt_zh: "中药铺/亚洲超市；买不到就省略", alt_en: "TCM shops or Asian grocers; skip if unavailable", store_zh: "中药铺", store_en: "TCM shop" },
                  generic: { alt_zh: "中药铺，买不到就省略", alt_en: "TCM shop; skip if unavailable", store_zh: "中药铺", store_en: "TCM shop" }
                } },

    wintermelon:{ zh: "冬瓜", en: "Winter melon", universal: false,
                loc: {
                  na:   { alt_zh: "亚洲超市的 winter melon；替代用西葫芦 courgette 或节瓜", alt_en: "Winter melon at Asian grocers; courgette or fuzzy melon as substitute", store_zh: "H Mart / 99 Ranch", store_en: "H Mart / 99 Ranch" },
                  eu:   { alt_zh: "亚洲超市的 winter melon；替代用 courgette", alt_en: "Winter melon at Asian grocers; courgette as substitute", store_zh: "亚洲超市", store_en: "Asian grocer" },
                  apac: { alt_zh: "亚洲超市/湿巴刹的冬瓜；替代用节瓜", alt_en: "Asian grocers and wet markets; fuzzy melon as substitute", store_zh: "亚洲超市 / 湿巴刹", store_en: "Asian grocer / wet market" },
                  jp:   { alt_zh: "中華食材店の冬瓜；代替はズッキーニ", alt_en: "Tougan at Chinese grocery; courgette as substitute", store_zh: "中華食材店", store_en: "Chinese grocery" },
                  me:   { alt_zh: "亚洲超市的 winter melon；替代用 courgette", alt_en: "Asian grocers stock it; courgette as substitute", store_zh: "亚洲超市", store_en: "Asian grocer" },
                  generic: { alt_zh: "亚洲超市的冬瓜，替代用西葫芦", alt_en: "Winter melon at an Asian grocer, or courgette", store_zh: "亚洲超市", store_en: "Asian grocer" }
                } },

    porkrib:  { zh: "排骨", en: "Pork ribs", universal: true,
                note_zh: "清真饮食请换成牛肋条或鸡腿肉", note_en: "For Halal diets swap in beef ribs or chicken thighs" },

    /* ---- 第二批：九种体质 / 肝郁系新增食材 ----
       没有 loc（地区细分）的食材统一写 alt_zh / alt_en + store_zh / store_en，
       渲染时按「买不到就用什么」直接展示。 */
    rice:     { zh: "粳米（短粒米）", en: "Short-grain rice", universal: true },
    oats:     { zh: "燕麦", en: "Oats", universal: true },
    shiitake: { zh: "香菇", en: "Shiitake mushrooms", universal: true,
                note_zh: "亚洲超市或主流超市的鲜/干香菇都行", note_en: "Fresh or dried, from Asian or mainstream stores" },
    walnut:   { zh: "核桃仁", en: "Walnuts", universal: true,
                note_zh: "坚果过敏者请直接去掉", note_en: "Skip entirely if you have a nut allergy" },
    chives:   { zh: "韭菜", en: "Garlic chives", universal: true,
                note_zh: "亚洲超市常见；没有就用小葱或蒜苗", note_en: "At Asian grocers; spring onion or leek greens work" },
    shrimp:   { zh: "虾仁", en: "Shrimp", universal: true,
                note_zh: "甲壳类过敏者去掉", note_en: "Omit if shellfish allergy" },
    sesame:   { zh: "黑芝麻", en: "Black sesame", universal: true },
    daikon:   { zh: "白萝卜", en: "Daikon radish", universal: true,
                note_zh: "亚洲超市或主流超市都常见", note_en: "Common in Asian and mainstream stores" },
    celery:   { zh: "芹菜", en: "Celery", universal: true },
    nori:     { zh: "紫菜", en: "Nori seaweed", universal: true },
    tofu:     { zh: "嫩豆腐", en: "Silken tofu", universal: true },
    spinach:  { zh: "菠菜", en: "Spinach", universal: true },

    rose:     { zh: "干玫瑰花", en: "Dried rose buds",
                alt_zh: "花草茶店或亚洲超市花茶区，茶包也行；没有就用陈皮 + 一点红茶", alt_en: "Tea shops or Asian grocers (tea bags are fine); if missing, dried tangerine peel with black tea",
                store_zh: "花草茶店 / 亚洲超市", store_en: "Tea shop / Asian grocer" },
    bergamot: { zh: "佛手（干品）", en: "Dried finger citron",
                alt_zh: "中药铺或花草茶店；买不到用陈皮 + 少量柠檬皮代替", alt_en: "TCM shop or herbal tea store; substitute dried tangerine peel with a little lemon zest",
                store_zh: "中药铺 / 花草茶店", store_en: "TCM shop / herbal tea store" },
    malt:     { zh: "炒麦芽", en: "Toasted malt",
                alt_zh: "中药铺；买不到就用陈皮 + 山楂片，思路一样（帮消化、顺气）", alt_en: "TCM shop; if missing use tangerine peel plus dried hawthorn — same idea",
                store_zh: "中药铺", store_en: "TCM shop" },
    plumflower:{ zh: "梅花（干）", en: "Dried plum blossom",
                alt_zh: "中药铺或花草茶店；买不到直接用玫瑰花代替", alt_en: "TCM shop or herbal tea store; dried rose buds work instead",
                store_zh: "中药铺", store_en: "TCM shop" },
    poria:    { zh: "茯苓", en: "Poria",
                alt_zh: "中药铺或亚洲超市汤料区；买不到用薏米 + 芡实", alt_en: "TCM shop or Asian grocer soup aisle; substitute Job's tears with foxnut",
                store_zh: "中药铺 / 亚洲超市", store_en: "TCM shop / Asian grocer" },
    mulberry: { zh: "干桑椹", en: "Dried mulberries",
                alt_zh: "中东超市或亚洲超市的果干区；买不到用葡萄干 + 少量黑芝麻", alt_en: "Middle-Eastern or Asian grocers' dried-fruit aisle; raisins plus black sesame work",
                store_zh: "中东超市 / 亚洲超市", store_en: "Middle-Eastern / Asian grocer" },
    porkliver:{ zh: "猪肝", en: "Pork liver",
                alt_zh: "超市或肉铺（清真饮食请换鸡肝）；不吃内脏就不放，改用菠菜 + 红豆补铁思路", alt_en: "Butcher or supermarket (Halal: use chicken liver); if you skip offal, lean on spinach plus adzuki",
                store_zh: "超市 / 肉铺", store_en: "Supermarket / butcher" },
    bamboo:   { zh: "淡竹茹", en: "Bamboo shavings (dan zhu ru)",
                alt_zh: "中药铺；买不到就省略，用百合 + 莲子走同一方向", alt_en: "TCM shop; if unavailable skip it and use lily bulb plus lotus seed",
                store_zh: "中药铺", store_en: "TCM shop" },
    albizia:  { zh: "合欢花", en: "Albizia flower",
                alt_zh: "中药铺；买不到用玫瑰花 + 百合代替", alt_en: "TCM shop; substitute rose buds plus lily bulb",
                store_zh: "中药铺", store_en: "TCM shop" },
    gardenia: { zh: "栀子", en: "Gardenia fruit",
                alt_zh: "中药铺；买不到就省略，用绿豆 + 莲子心清热", alt_en: "TCM shop; if missing skip it and use mung bean plus lotus plumule",
                store_zh: "中药铺", store_en: "TCM shop" },
    lotusplumule:{ zh: "莲子心", en: "Lotus plumule",
                alt_zh: "中药铺或整颗莲子掰开取心；怕苦就减量", alt_en: "TCM shop, or crack whole lotus seeds and keep the green core; use less if bitter",
                store_zh: "中药铺", store_en: "TCM shop" },
    ophiopogon:{ zh: "麦冬", en: "Ophiopogon root",
                alt_zh: "中药铺；买不到用玉竹或干百合代替", alt_en: "TCM shop; substitute Solomon's seal or dried lily bulb",
                store_zh: "中药铺", store_en: "TCM shop" },
    codonopsis:{ zh: "党参", en: "Codonopsis root",
                alt_zh: "中药铺或亚洲超市汤料区；买不到用黄芪 + 红枣代替", alt_en: "TCM shop or Asian grocer soup aisle; substitute astragalus plus dates",
                store_zh: "中药铺 / 亚洲超市", store_en: "TCM shop / Asian grocer" },
    taizishen:{ zh: "太子参", en: "Pseudostellaria root",
                alt_zh: "中药铺；买不到直接用党参或黄芪，减量一点", alt_en: "TCM shop; use codonopsis or astragalus at a smaller amount",
                store_zh: "中药铺", store_en: "TCM shop" },
    polygonatum:{ zh: "玉竹", en: "Solomon's seal",
                alt_zh: "中药铺或亚洲超市汤料区；买不到用麦冬 + 百合", alt_en: "TCM shop or Asian grocer soup aisle; substitute ophiopogon plus lily bulb",
                store_zh: "中药铺 / 亚洲超市", store_en: "TCM shop / Asian grocer" },
    dendrobium:{ zh: "石斛", en: "Dendrobium stem",
                alt_zh: "中药铺；价格偏高，买不到就用麦冬 + 玉竹", alt_en: "TCM shop (pricey); if not worth it, use ophiopogon plus Solomon's seal",
                store_zh: "中药铺", store_en: "TCM shop" },
    purslane: { zh: "干马齿苋", en: "Dried purslane",
                alt_zh: "亚洲超市干货区或中药铺；买不到用绿豆 + 薏米", alt_en: "Asian grocer dried-goods or TCM shop; substitute mung bean plus Job's tears",
                store_zh: "亚洲超市 / 中药铺", store_en: "Asian grocer / TCM shop" },
    luffa:    { zh: "丝瓜", en: "Luffa (sponge gourd)",
                alt_zh: "亚洲超市常见；买不到用西葫芦或冬瓜代替", alt_en: "Common at Asian grocers; courgette or winter melon work",
                store_zh: "亚洲超市", store_en: "Asian grocer" },
    couchgrass:{ zh: "白茅根", en: "Couch grass root",
                alt_zh: "中药铺或亚洲超市鲜品区；买不到就用芦根或冬瓜皮煮水", alt_en: "TCM shop or fresh-herb section; substitute reed root or winter-melon skin",
                store_zh: "中药铺", store_en: "TCM shop" },
    salvia:   { zh: "丹参", en: "Salvia root",
                alt_zh: "中药铺；买不到用山楂 + 玫瑰花（活血方向不变，但不要替代抗凝药）", alt_en: "TCM shop; substitute hawthorn plus rose buds — never a replacement for prescribed blood thinners",
                store_zh: "中药铺", store_en: "TCM shop" },
    hawthorn: { zh: "山楂片", en: "Dried hawthorn slices",
                alt_zh: "亚洲超市零食区或中药铺；买不到用苹果干", alt_en: "Asian grocer snack aisle or TCM shop; dried apple works",
                store_zh: "亚洲超市 / 中药铺", store_en: "Asian grocer / TCM shop" },
    woodear:  { zh: "黑木耳", en: "Wood ear mushroom",
                alt_zh: "亚洲超市干货区；买不到用香菇或银耳", alt_en: "Asian grocer dried-goods; substitute shiitake or snow fungus",
                store_zh: "亚洲超市", store_en: "Asian grocer" },
    peachkernel:{ zh: "桃仁", en: "Peach kernel",
                alt_zh: "中药铺；孕期与经量过多者不用；买不到就省略", alt_en: "TCM shop; avoid in pregnancy or heavy periods; skip if unavailable",
                store_zh: "中药铺", store_en: "TCM shop" },
    kumquat:  { zh: "金橘", en: "Kumquat",
                alt_zh: "亚洲超市或主流超市柑桔区；买不到用橘子连皮煮", alt_en: "Asian or mainstream citrus aisle; simmer mandarin peel instead",
                store_zh: "亚洲超市 / 超市", store_en: "Asian grocer / supermarket" },
    garland:  { zh: "茼蒿", en: "Garland chrysanthemum",
                alt_zh: "亚洲超市或火锅菜区；买不到用菠菜或小白菜", alt_en: "Asian grocers or hot-pot greens; spinach or bok choy work",
                store_zh: "亚洲超市", store_en: "Asian grocer" }
  },

  /* ---------------- 证型 / 不适 → 食疗方向 ---------------- */
  conditions: [
    {
      id: "cold",
      zh: "手脚冰凉、怕冷",
      en: "Cold hands and feet",
      pattern_zh: "偏阳虚、寒象",
      pattern_en: "Leaning cold / yang-deficient pattern",
      read_zh: "这个状态常被形容成「总是暖不起来」：手脚冰凉、比别人多穿一件还冷。传统食养里，这类状态通常从「温阳、少生冷」入手——把温热性的食材放进日常的一日三餐，而不是靠某一种神奇食物。",
      read_en: "This is often described as “I can never get warm”: cold hands and feet, always one layer behind everyone else. Traditional food therapy approaches this by warming the diet and cutting raw-cold food — adding warming ingredients to ordinary meals rather than relying on one magic food.",
      keywords: ["手脚冰凉", "手脚冰冷", "怕冷", "畏寒", "手脚冷", "总是冷", "冬天冷", "cold hands", "cold feet", "always cold", "chilly", "freezing", "can't get warm", "cant get warm", "cold all the time"],
      directions: [
        {
          id: "lamb_soup",
          title_zh: "当归生姜羊肉汤",
          title_en: "Dong Quai, Ginger & Lamb Broth",
          mood_zh: "温阳散寒 · 一锅热汤",
          mood_en: "Warming · one pot of broth",
          diet: ["meat"],
          why_zh: "羊肉在传统食养里属温性，配生姜驱寒、当归养血，再加红枣回甘——北方冬天最家常的一锅汤，逻辑是「用一顿热饭把身体焐热」。",
          why_en: "Lamb is treated as a warming food in Chinese food therapy; ginger adds heat, dong quai rounds it out, and dates bring sweetness. A northern-China winter staple whose logic is simply: warm the body with a hot meal.",
          items: [
            { id: "lamb", q: "300 g", q_zh: "300 g（羊肩或羊腿）" },
            { id: "ginger", q: "15 g", q_zh: "15 g（约 3 片）" },
            { id: "dongquai", q: "6 g", q_zh: "6 g（约 2 片）" },
            { id: "dates", q: "4 pcs", q_zh: "4 颗（去核）" },
            { id: "pepper", q: "a pinch", q_zh: "少许" }
          ],
          steps_zh: [
            "羊肉冷水下锅焯去血沫，捞出冲净——这一步决定汤清不清。",
            "加 1.5 L 水，放羊肉、姜片、当归、红枣，大火煮开转小火 60–90 分钟。",
            "出锅前撒黑胡椒和一点盐。汤和肉一起吃，别只喝汤。"
          ],
          steps_en: [
            "Blanch the lamb in cold water, then rinse — this keeps the broth clear.",
            "Add 1.5 L water with lamb, ginger, dong quai and dates. Boil, then simmer 60–90 min.",
            "Finish with black pepper and a little salt. Eat the meat, not just the broth."
          ],
          freq_zh: "每周 1–2 次；降温天、经期前后更合适。",
          freq_en: "1–2 times a week; best on cold days or around your period.",
          cautions_zh: ["正在口干、长痘、便秘时先别喝。", "不吃羊：换鸡腿 + 多两片姜，思路不变。"],
          cautions_en: ["Skip it while you have a dry mouth, breakouts or constipation.", "No lamb? Chicken thighs with extra ginger keeps the same direction."],
          sources: ["s1"]
        },
        {
          id: "ginger_tea",
          title_zh: "姜枣桂圆茶",
          title_en: "Ginger, Date & Longan Tea",
          mood_zh: "随手可做 · 办公室版",
          mood_en: "Desk-friendly · 10 minutes",
          diet: ["vegan", "meat"],
          why_zh: "把「温」做成一杯饮料：生姜走表、红枣桂圆给甜润，红糖收尾。不需要厨房，一个保温杯就能完成。",
          why_en: "Warmth as a drink: ginger for heat, dates and longan for sweetness, brown sugar to finish. No kitchen required — a thermos is enough.",
          items: [
            { id: "ginger", q: "3 slices", q_zh: "3 片" },
            { id: "dates", q: "4 pcs", q_zh: "4 颗（去核撕开）" },
            { id: "longan", q: "6 pcs", q_zh: "6 颗" },
            { id: "brownsugar", q: "1 tsp", q_zh: "1 小勺" }
          ],
          steps_zh: [
            "红枣撕开、桂圆捏破，味道才出得来。",
            "500 ml 水煮 10 分钟，关火后加红糖。",
            "装保温杯，上午喝完，姜片可以续水两次。"
          ],
          steps_en: [
            "Tear the dates and crack the longan so they release flavour.",
            "Simmer in 500 ml water for 10 min, then stir in brown sugar off the heat.",
            "Pour into a thermos and finish before noon; the ginger can be re-steeped twice."
          ],
          freq_zh: "每天上午一杯，连喝 5–7 天看感觉。",
          freq_en: "One cup each morning for 5–7 days, then reassess.",
          cautions_zh: ["下午 4 点后少喝，容易影响睡眠。", "血糖偏高者不加糖，靠红枣桂圆调味。"],
          cautions_en: ["Ease off after 4 pm — it can interfere with sleep.", "Watching blood sugar? Skip the sugar; dates and longan sweeten it."],
          sources: ["s1", "s7"]
        }
      ]
    },

    {
      id: "stomach",
      zh: "胃怕凉、吃凉的就胀",
      en: "Cold-sensitive stomach, bloating",
      pattern_zh: "偏脾胃虚寒",
      pattern_en: "Leaning cold-deficiency of the digestive system",
      read_zh: "你提到的是「胃里没火力」：喝冰饮、吃生冷就胀、隐隐不舒服。这类状态在食养上不追求「补」，而是先把主食换成温热、好消化的，再慢慢加料。",
      read_en: "This is often described as “my digestion has no fire”: iced drinks or raw-cold food bring bloating and a dull ache. Food therapy here isn't about “tonics” — first switch to warm, easy-to-digest staples, then build up.",
      keywords: ["胃寒", "胃胀", "胃不舒服", "吃凉的", "喝冰", "拉肚子", "消化不好", "反酸", "肚子凉", "stomach", "bloated", "bloating", "indigestion", "cold drink", "loose stool", "stomach ache", "stomachache", "gut"],
      directions: [
        {
          id: "millet_porridge",
          title_zh: "小米山药姜粥",
          title_en: "Millet, Yam & Ginger Porridge",
          mood_zh: "早餐 · 最温和的一碗",
          mood_en: "Breakfast · the gentlest bowl",
          diet: ["vegan", "meat"],
          why_zh: "小米在传统食养里被认为「养胃」，山药绵密好消化，两片姜把寒气压住。三个人份的量，成本不到 3 美元。",
          why_en: "Millet is traditionally considered easy on the stomach, yam adds a soft starchiness, and two slices of ginger counter the cold. Serves three for under $3.",
          items: [
            { id: "millet", q: "50 g", q_zh: "50 g" },
            { id: "yam", q: "150 g", q_zh: "150 g" },
            { id: "ginger", q: "2 slices", q_zh: "2 片" },
            { id: "dates", q: "2 pcs", q_zh: "2 颗" }
          ],
          steps_zh: [
            "小米冲洗后泡 20 分钟，煮出来更绵。",
            "加 800 ml 水小火 25 分钟，中途搅两下防糊底。",
            "山药去皮切块，最后 8 分钟下锅；姜片最后 3 分钟放，香气不跑。"
          ],
          steps_en: [
            "Rinse the millet and soak 20 min for a creamier texture.",
            "Simmer with 800 ml water for 25 min, stirring twice so it doesn't catch.",
            "Add peeled, cubed yam for the last 8 min; ginger in the last 3 min so the aroma stays."
          ],
          freq_zh: "早餐吃，每周 3–4 次。",
          freq_en: "As breakfast, 3–4 mornings a week.",
          cautions_zh: ["胀得厉害时少量多餐，别一次吃两大碗。", "持续胃痛、黑便、体重下降请直接就医。"],
          cautions_en: ["If bloating is bad, eat smaller portions more often.", "Ongoing pain, black stools or weight loss need a doctor, not porridge."],
          sources: ["s2", "s8"]
        },
        {
          id: "yam_chicken",
          title_zh: "山药红枣鸡汤",
          title_en: "Yam & Date Chicken Soup",
          mood_zh: "一周一锅 · 全家份",
          mood_en: "One pot a week · feeds the household",
          diet: ["meat"],
          why_zh: "把「好消化」和「有滋味」放在一起：鸡肉给蛋白质，山药给绵密口感，红枣枸杞回甘，不用放味精。",
          why_en: "Easy to digest and actually tasty: chicken for protein, yam for body, dates and goji for natural sweetness — no stock cubes needed.",
          items: [
            { id: "chicken", q: "2 legs", q_zh: "鸡腿 2 只" },
            { id: "yam", q: "200 g", q_zh: "200 g" },
            { id: "dates", q: "4 pcs", q_zh: "4 颗" },
            { id: "ginger", q: "3 slices", q_zh: "3 片" },
            { id: "goji", q: "10 g", q_zh: "10 g" }
          ],
          steps_zh: [
            "鸡腿冷水下锅焯水，冲净浮沫。",
            "加水 1.2 L、姜片、红枣，小火 40 分钟。",
            "放山药再煮 15 分钟，起锅前 2 分钟撒枸杞。"
          ],
          steps_en: [
            "Blanch the chicken legs in cold water and rinse.",
            "Add 1.2 L water, ginger and dates; simmer 40 min.",
            "Add yam for 15 min, then goji for the final 2 min."
          ],
          freq_zh: "每周 1 次，汤渣都吃。",
          freq_en: "Once a week — eat the solids too.",
          cautions_zh: ["感冒发热、喉咙痛时先停。", "清真饮食请用 Halal 认证鸡肉。"],
          cautions_en: ["Pause during a fever or sore throat.", "Use Halal-certified chicken where relevant."],
          sources: ["s2", "s6"]
        }
      ]
    },

    {
      id: "heat",
      zh: "熬夜上火、口干口苦",
      en: "Late nights, dry mouth, “heaty”",
      pattern_zh: "偏阴虚内热",
      pattern_en: "Leaning dry-heat pattern",
      read_zh: "这个状态常被形容成「里面在烧」：熬夜后口干、口苦、长痘、嗓子发干。食养的方向不是吃药，而是用润、凉的食材把火烧小一点，同时把熬夜这件事本身减下来。",
      read_en: "This is often described as “something is burning inside”: after late nights, a dry mouth, bitter taste, breakouts, a scratchy throat. The food-therapy direction is moistening and cooling foods — plus cutting the late nights themselves.",
      keywords: ["上火", "口干", "口苦", "熬夜", "长痘", "冒痘", "痘", "嗓子干", "口腔溃疡", "便秘", "爆痘", "heaty", "sore throat", "dry mouth", "acne", "pimple", "late night", "ulcer", "constipation", "thirsty", "breakout"],
      directions: [
        {
          id: "fungus_pear",
          title_zh: "银耳雪梨百合羹",
          title_en: "Snow Fungus, Pear & Lily Soup",
          mood_zh: "当甜品吃 · 冰镇更舒服",
          mood_en: "Eat it as dessert · chill it",
          diet: ["vegan", "meat"],
          why_zh: "银耳煮出的胶质带来「润」的口感，雪梨清甜、百合微苦回甘。这是南方家庭最常见的「熬夜后补救」，本质是一碗低负担的甜汤。",
          why_en: "Snow fungus cooks into a silky gel, pear brings clean sweetness, lily bulb adds a faint bitterness that finishes sweet. The classic southern-Chinese “post-late-night” dessert — essentially a low-effort sweet soup.",
          items: [
            { id: "fungus", q: "10 g dried", q_zh: "干品 10 g（约 1 朵）" },
            { id: "pear", q: "1 pc", q_zh: "1 个" },
            { id: "lily", q: "30 g", q_zh: "30 g" },
            { id: "rock_sugar", q: "to taste", q_zh: "适量" },
            { id: "goji", q: "5 g", q_zh: "5 g" }
          ],
          steps_zh: [
            "银耳冷水泡 1 小时，撕成小朵——越碎越容易出胶。",
            "加水 1 L 小火 40 分钟，煮到汤变稠。",
            "放雪梨块、百合再煮 15 分钟，冰糖最后调甜，关火撒枸杞。"
          ],
          steps_en: [
            "Soak the fungus in cold water 1 hour, tear into small pieces — smaller means more gel.",
            "Simmer in 1 L water for 40 min until it thickens.",
            "Add pear and lily for 15 min, sweeten with rock sugar at the end, finish with goji."
          ],
          freq_zh: "每周 2–3 次，晚上当甜品。",
          freq_en: "2–3 evenings a week as dessert.",
          cautions_zh: ["容易腹泻、手脚冰凉的人少量吃。", "控糖就不加糖，靠雪梨本身的甜。"],
          cautions_en: ["Eat small portions if you tend toward loose stools or cold limbs.", "Cutting sugar? The pear alone carries it."],
          sources: ["s3", "s9"]
        },
        {
          id: "mung_soup",
          title_zh: "绿豆百合汤",
          title_en: "Mung Bean & Lily Soup",
          mood_zh: "夏天 · 大锅煮一锅",
          mood_en: "Summer · a big pot",
          diet: ["vegan", "meat"],
          why_zh: "绿豆在传统食养里是最典型的「清」字食材，配百合更润。煮到「开花」是关键，没开花的绿豆汤功效和口感都差一截。",
          why_en: "Mung beans are the textbook “cooling” ingredient, and lily bulb makes it more moistening. Cooking until the beans “bloom” is the whole trick — undercooked mung is just gritty water.",
          items: [
            { id: "mung", q: "60 g", q_zh: "60 g" },
            { id: "lily", q: "20 g", q_zh: "20 g" },
            { id: "rock_sugar", q: "to taste", q_zh: "适量" }
          ],
          steps_zh: [
            "绿豆泡 2 小时（赶时间就用热水泡 30 分钟）。",
            "加水 1 L 煮 30 分钟至开花，撇掉浮沫。",
            "放百合再 5 分钟，冰糖关火后加。"
          ],
          steps_en: [
            "Soak mung beans 2 hours (hot water for 30 min if you're in a rush).",
            "Boil in 1 L water 30 min until they split; skim the foam.",
            "Add lily for 5 min, stir in rock sugar off the heat."
          ],
          freq_zh: "一周 2 次，天热或熬夜后。",
          freq_en: "Twice a week, on hot days or after late nights.",
          cautions_zh: ["经期、手脚常年冰凉的人少喝。", "别冰镇猛灌，室温或微凉更舒服。"],
          cautions_en: ["Go easy during your period or if you're always cold.", "Don't down it ice-cold — room temperature is gentler."],
          sources: ["s3"]
        }
      ]
    },

    {
      id: "damp",
      zh: "湿气重、身体沉、水肿",
      en: "Heavy, puffy, “damp” feeling",
      pattern_zh: "偏湿困脾",
      pattern_en: "Leaning dampness pattern",
      read_zh: "这个状态常被形容成「身上像背了沙袋」：早上起不来、舌苔厚、腿脚发胀。食养思路是两件事——少糖少油少冰，加上利水的食材（赤小豆、薏米、冬瓜）。",
      read_en: "This is often described as “I'm carrying sandbags”: hard to get up, a coated tongue, puffy legs. The food-therapy logic is two things — less sugar, oil and ice; plus watery-draining ingredients (adzuki, Job's tears, winter melon).",
      keywords: ["湿气", "舌苔", "水肿", "身体沉", "困乏", "大便黏", "虚胖", "水湿", "damp", "water retention", "puffy", "heavy", "sluggish", "swelling", "bloated", "lethargic", "coated tongue"],
      directions: [
        {
          id: "adzuki_water",
          title_zh: "赤小豆薏米水",
          title_en: "Adzuki & Job's Tears Water",
          mood_zh: "只喝水 · 装瓶带走",
          mood_en: "Drink only · bottle it",
          diet: ["vegan", "meat"],
          why_zh: "赤小豆与薏米是「去水」的经典组合，加一片陈皮理气、两片姜防太凉。注意：薏米要先干炒到微黄，寒性才降下来。",
          why_en: "Adzuki and Job's tears are the classic draining pair; a piece of dried peel helps with the “stuck” feeling and ginger keeps it from being too cooling. Key step: dry-toast the Job's tears first.",
          items: [
            { id: "adzuki", q: "30 g", q_zh: "30 g" },
            { id: "jobtears", q: "30 g", q_zh: "30 g" },
            { id: "peel", q: "1 pc", q_zh: "1 片" },
            { id: "ginger", q: "2 slices", q_zh: "2 片" }
          ],
          steps_zh: [
            "薏米干锅小火炒到微黄、有香味，这一步别省。",
            "赤小豆和薏米提前泡 2 小时。",
            "全部材料加 1 L 水煮 40 分钟，只喝水，豆子可以留着煮饭。"
          ],
          steps_en: [
            "Dry-toast the Job's tears in a pan until lightly golden and fragrant — don't skip this.",
            "Soak adzuki and Job's tears 2 hours beforehand.",
            "Simmer everything in 1 L water for 40 min. Drink the liquid; keep the beans for rice."
          ],
          freq_zh: "每周 3 次，连续 2 周再评估。",
          freq_en: "Three times a week for two weeks, then reassess.",
          cautions_zh: ["孕期不放薏米。", "怕冷的人一定用炒过的薏米，且加姜。"],
          cautions_en: ["Skip Job's tears during pregnancy.", "If you're always cold, always use the toasted version plus ginger."],
          sources: ["s4", "s10"]
        },
        {
          id: "wintermelon_soup",
          title_zh: "冬瓜薏米排骨汤",
          title_en: "Winter Melon, Job's Tears & Rib Soup",
          mood_zh: "晚餐 · 一锅清爽",
          mood_en: "Dinner · a clean-tasting pot",
          diet: ["meat", "pork"],
          why_zh: "冬瓜几乎全是水，薏米负责「利」，排骨给一点油润，否则整锅太寡。适合夏天没胃口的时候当主菜。",
          why_en: "Winter melon is almost all water, Job's tears does the draining, and ribs add just enough richness so the pot isn't austere. A summer main course for when nothing sounds good.",
          items: [
            { id: "wintermelon", q: "300 g", q_zh: "300 g" },
            { id: "jobtears", q: "30 g", q_zh: "30 g（炒过）" },
            { id: "porkrib", q: "300 g", q_zh: "300 g" },
            { id: "ginger", q: "3 slices", q_zh: "3 片" }
          ],
          steps_zh: [
            "排骨焯水冲净；薏米炒过并泡 1 小时。",
            "排骨 + 姜 + 1.2 L 水小火 40 分钟。",
            "下冬瓜和薏米再 20 分钟，盐最后放。"
          ],
          steps_en: [
            "Blanch and rinse the ribs; toast and soak the Job's tears 1 hour.",
            "Simmer ribs, ginger and 1.2 L water for 40 min.",
            "Add winter melon and Job's tears for 20 min; salt at the very end."
          ],
          freq_zh: "每周 1 次。",
          freq_en: "Once a week.",
          cautions_zh: ["清真饮食换成牛肋条或鸡腿，同样做法。", "汤别放太咸，水肿的人尤其注意。"],
          cautions_en: ["For Halal, use beef ribs or chicken thighs the same way.", "Keep it lightly salted — especially if you retain water."],
          sources: ["s4"]
        }
      ]
    },

    {
      id: "sleep",
      zh: "失眠、多梦、易醒",
      en: "Can't sleep, restless nights",
      pattern_zh: "偏心神不宁",
      pattern_en: "Leaning restless-shen pattern",
      read_zh: "这个状态常被形容成「躺下脑子停不下来」：入睡难、多梦、凌晨三四点醒。食养能做的很有限——它更像一个睡前仪式，真正起作用的往往是规律的作息。",
      read_en: "This is often described as “my brain won't switch off”: hard to fall asleep, lots of dreaming, waking at 3 or 4 am. Food therapy can only do so much here — it works more as a bedtime ritual, and regular sleep hours do the heavy lifting.",
      keywords: ["失眠", "睡不着", "多梦", "易醒", "睡眠差", "半夜醒", "入睡难", "insomnia", "can't sleep", "cant sleep", "sleepless", "wake up at night", "restless", "bad sleep", "trouble sleeping"],
      directions: [
        {
          id: "jujube_porridge",
          title_zh: "酸枣仁百合莲子粥",
          title_en: "Sour Jujube, Lily & Lotus Porridge",
          mood_zh: "睡前 1 小时 · 小半碗",
          mood_en: "One hour before bed · a small bowl",
          diet: ["vegan", "meat"],
          why_zh: "酸枣仁是传统上最常被用来「安神」的食材之一，百合莲子给绵密口感。实操上它更像一个信号：这碗粥吃完，就该关灯了。",
          why_en: "Sour jujube seed is one of the most commonly used “calming” ingredients in the tradition, with lily and lotus for body. In practice it works as a cue: when the bowl is empty, lights out.",
          items: [
            { id: "jujube_seed", q: "10 g", q_zh: "10 g（捣碎，装纱布袋）" },
            { id: "lily", q: "20 g", q_zh: "20 g" },
            { id: "lotus", q: "20 g", q_zh: "20 g" },
            { id: "millet", q: "50 g", q_zh: "50 g" }
          ],
          steps_zh: [
            "酸枣仁捣碎装进纱布袋，煮完直接捞出来。",
            "莲子提前泡 1 小时，和小米一起煮 30 分钟。",
            "最后 10 分钟放百合，温热吃，别加糖。"
          ],
          steps_en: [
            "Crush the sour jujube seed into a muslin bag so you can fish it out.",
            "Soak lotus seeds 1 hour, then simmer with millet for 30 min.",
            "Add lily for the last 10 min. Serve warm, unsweetened."
          ],
          freq_zh: "每晚小半碗，连吃 1 周。",
          freq_en: "A small bowl nightly for a week.",
          cautions_zh: ["买不到酸枣仁就只用百合莲子，思路一样。", "长期失眠、白天功能受影响请就医。"],
          cautions_en: ["Can't find the seed? Lily and lotus alone carry the same idea.", "Chronic insomnia affecting your days needs clinical help."],
          sources: ["s5"]
        },
        {
          id: "longan_sweet",
          title_zh: "桂圆红枣莲子甜汤",
          title_en: "Longan, Date & Lotus Sweet Soup",
          mood_zh: "甜口 · 更好坚持",
          mood_en: "Sweet · easier to keep up",
          diet: ["vegan", "meat"],
          why_zh: "如果你根本吃不惯没味道的粥，甜汤是更现实的方案——能坚持的仪式才有意义。",
          why_en: "If plain porridge isn't happening for you, a sweet soup is the realistic option — a ritual you'll actually keep is the only one that counts.",
          items: [
            { id: "longan", q: "8 pcs", q_zh: "8 颗" },
            { id: "dates", q: "4 pcs", q_zh: "4 颗" },
            { id: "lotus", q: "20 g", q_zh: "20 g" },
            { id: "rock_sugar", q: "a little", q_zh: "少许" }
          ],
          steps_zh: [
            "莲子泡 1 小时，先煮 25 分钟。",
            "放红枣、桂圆再 10 分钟。",
            "冰糖关火后加，睡前 1 小时喝小半碗。"
          ],
          steps_en: [
            "Soak lotus seeds 1 hour and simmer 25 min first.",
            "Add dates and longan for 10 more min.",
            "Sugar off the heat; a small bowl one hour before bed."
          ],
          freq_zh: "每周 2–3 次。",
          freq_en: "2–3 times a week.",
          cautions_zh: ["容易上火、长痘的人把桂圆减半。", "血糖偏高者不加糖。"],
          cautions_en: ["Halve the longan if you break out easily.", "Skip sugar if watching blood glucose."],
          sources: ["s5", "s7"]
        }
      ]
    },

    {
      id: "fatigue",
      zh: "总是很累、说话没力气",
      en: "Constant tiredness, low energy",
      pattern_zh: "偏气虚",
      pattern_en: "Leaning qi-deficiency pattern",
      read_zh: "这个状态常被形容成「电量一直不满」：睡够了还是累、爬两层楼就喘、说话声音小。食养方向是把蛋白质和主食吃够——很多「气虚」的第一原因是吃得不够。",
      read_en: "This is often described as “my battery never fills”: tired even after sleeping, winded after two flights of stairs, a quiet voice. The direction is simply eating enough protein and carbs — the first cause of “qi deficiency” is often undereating.",
      keywords: ["乏力", "没力气", "力气", "很累", "太累", "好累", "累", "疲劳", "气短", "易累", "出虚汗", "容易累", "没精神", "没劲", "喘", "疲惫", "tired", "fatigue", "no energy", "exhausted", "weak", "breathless", "burnout", "drained", "always tired"],
      directions: [
        {
          id: "astragalus_chicken",
          title_zh: "黄芪红枣鸡汤",
          title_en: "Astragalus & Date Chicken Soup",
          mood_zh: "周末炖一锅 · 分三天吃",
          mood_en: "Weekend pot · lasts three days",
          diet: ["meat"],
          why_zh: "黄芪在传统食养里常与「补气」连在一起，配鸡肉补蛋白质、红枣调味。一锅分三天，比每天点外卖更省事也更省钱。",
          why_en: "Astragalus is traditionally paired with “building qi”, chicken supplies the protein, dates do the seasoning. One pot covers three days — cheaper and easier than takeout.",
          items: [
            { id: "astragalus", q: "15 g", q_zh: "15 g" },
            { id: "chicken", q: "half a bird", q_zh: "半只鸡或 4 只鸡腿" },
            { id: "dates", q: "5 pcs", q_zh: "5 颗" },
            { id: "ginger", q: "3 slices", q_zh: "3 片" },
            { id: "goji", q: "10 g", q_zh: "10 g" }
          ],
          steps_zh: [
            "鸡肉焯水冲净，黄芪快速冲洗（别久泡）。",
            "全部材料加 1.5 L 水，小火 60 分钟。",
            "枸杞最后 3 分钟放；汤、肉、枣都吃掉。"
          ],
          steps_en: [
            "Blanch the chicken; rinse the astragalus quickly — don't soak it long.",
            "Everything into 1.5 L water, simmer 60 min.",
            "Goji in the last 3 min. Eat the soup, meat and dates."
          ],
          freq_zh: "每周 1 锅，分 3 次吃。",
          freq_en: "One pot a week, split into three meals.",
          cautions_zh: ["感冒发热时先停，等好了再喝。", "买不到黄芪就省略，多加 2 颗枣。"],
          cautions_en: ["Pause during a cold or fever.", "No astragalus? Skip it and add two more dates."],
          sources: ["s6"]
        },
        {
          id: "yam_lotus_porridge",
          title_zh: "山药莲子小米粥",
          title_en: "Yam, Lotus & Millet Porridge",
          mood_zh: "素食版 · 早餐 20 分钟",
          mood_en: "Vegan · 20-minute breakfast",
          diet: ["vegan", "meat"],
          why_zh: "素食者最容易缺的是热量和蛋白质，这碗粥负责「吃得下、扛得住」，再配一个水煮蛋或豆腐就是完整的一餐。",
          why_en: "Plant-based eaters most often fall short on calories and protein. This bowl makes eating easy; add a boiled egg or tofu for a complete meal.",
          items: [
            { id: "yam", q: "150 g", q_zh: "150 g" },
            { id: "lotus", q: "20 g", q_zh: "20 g" },
            { id: "millet", q: "50 g", q_zh: "50 g" },
            { id: "dates", q: "2 pcs", q_zh: "2 颗" }
          ],
          steps_zh: [
            "莲子泡 1 小时，小米洗净。",
            "加水 800 ml 小火 20 分钟。",
            "下山药块再 10 分钟，撒一把坚果碎更顶饱。"
          ],
          steps_en: [
            "Soak lotus seeds 1 hour; rinse the millet.",
            "Simmer in 800 ml water for 20 min.",
            "Add yam for 10 min; a handful of crushed nuts makes it stick."
          ],
          freq_zh: "每周 3–4 次早餐。",
          freq_en: "3–4 breakfasts a week.",
          cautions_zh: ["坚果过敏就别加坚果，换南瓜籽或直接不加。"],
          cautions_en: ["Nut allergy? Swap in pumpkin seeds or leave them out."],
          sources: ["s6", "s8"]
        }
      ]
    },

    {
      id: "period",
      zh: "经期不适、小腹发凉",
      en: "Period cramps, cold lower belly",
      pattern_zh: "偏寒凝胞宫",
      pattern_en: "Leaning cold in the lower body",
      read_zh: "这个状态常被形容成「小腹像揣了块冰」：经期前后发凉、隐痛、喜欢热敷。食养上就是一件事——把「温热」做到位，冰饮和生冷先停一停。",
      read_en: "This is often described as “an ice pack in my lower belly”: cold and a dull ache around your period, and you reach for a hot water bottle. Food therapy here is one thing — get warm, and pause iced food and drinks.",
      keywords: ["痛经", "月经", "经期", "姨妈", "小腹凉", "宫寒", "例假", "cramps", "period", "menstrual", "pms", "period pain", "lower belly cold"],
      directions: [
        {
          id: "brown_sugar_ginger",
          title_zh: "红糖姜茶",
          title_en: "Brown Sugar Ginger Tea",
          mood_zh: "最省事 · 5 分钟",
          mood_en: "Easiest · 5 minutes",
          diet: ["vegan", "meat"],
          why_zh: "它几乎不需要厨艺，作用也更像「热敷从里面做」：姜的辛辣 + 糖的快速热量，让身体先暖起来。",
          why_en: "No cooking skill needed; think of it as a hot compress from the inside — ginger's bite plus quick energy from sugar to get warm first.",
          items: [
            { id: "ginger", q: "4 slices", q_zh: "4 片（切厚一点）" },
            { id: "brownsugar", q: "1 tbsp", q_zh: "1 大勺" },
            { id: "dates", q: "3 pcs", q_zh: "3 颗" }
          ],
          steps_zh: [
            "姜切厚片，和撕开的红枣一起煮 8 分钟。",
            "关火后加红糖搅匀。",
            "趁热小口喝，同时热敷小腹。"
          ],
          steps_en: [
            "Simmer thick ginger slices with torn dates for 8 min.",
            "Stir in brown sugar off the heat.",
            "Sip it hot with a heat pack on your lower belly."
          ],
          freq_zh: "经期前 2 天到经期第 2 天，每天 1–2 杯。",
          freq_en: "1–2 cups daily from two days before to day two of your period.",
          cautions_zh: ["经量很大时减少姜的用量。", "疼痛剧烈、影响生活请就医排查。"],
          cautions_en: ["Reduce the ginger if your flow is heavy.", "Severe pain that disrupts your day needs a check-up."],
          sources: ["s7"]
        },
        {
          id: "dongquai_egg",
          title_zh: "当归红枣煮鸡蛋",
          title_en: "Dong Quai & Date Simmered Eggs",
          mood_zh: "经期结束后 · 连吃 3 天",
          mood_en: "After your period · 3 days",
          diet: ["meat", "egg"],
          why_zh: "这是「经期后补回来」的思路，不是经期中喝的。当归配红枣、鸡蛋，甜咸之间的味道很多海外华人家里都做过。",
          why_en: "This is the “top up after your period” idea, not something to drink during it. Dong quai with dates and eggs — a sweet-savoury dish many overseas Chinese households grew up with.",
          items: [
            { id: "dongquai", q: "5 g", q_zh: "5 g" },
            { id: "dates", q: "5 pcs", q_zh: "5 颗" },
            { id: "egg", q: "2 pcs", q_zh: "2 个" },
            { id: "brownsugar", q: "1 tsp", q_zh: "1 小勺" }
          ],
          steps_zh: [
            "鸡蛋先煮熟剥壳，用牙签扎几个孔更入味。",
            "当归、红枣加水 600 ml 煮 15 分钟。",
            "放鸡蛋再煮 10 分钟，关火加红糖，连汤吃。"
          ],
          steps_en: [
            "Hard-boil and peel the eggs; prick them so they absorb flavour.",
            "Simmer dong quai and dates in 600 ml water for 15 min.",
            "Add eggs for 10 min, sugar off the heat, and eat with the broth."
          ],
          freq_zh: "经期结束后连吃 3 天，每天 1 次。",
          freq_en: "Once daily for 3 days after your period ends.",
          cautions_zh: ["经期中、孕期不喝。", "经量过多者不建议用当归。"],
          cautions_en: ["Don't use during your period or in pregnancy.", "Avoid dong quai if your flow is very heavy."],
          sources: ["s7", "s1"]
        }
      ]
    },

    /* ==================================================================
       肝郁系（团队中医顾问整理，2026-11 补充）
       ================================================================== */
    {
      id: "liver_qi",
      zh: "爱叹气、胸口发闷",
      en: "Sighing a lot, tight chest",
      pattern_zh: "偏肝郁气滞",
      pattern_en: "Leaning liver-qi stagnation",
      read_zh: "叹气、胸口发闷、两肋发胀，是「气堵在那儿」的典型感觉：压力大时更明显，动一动、把话说出来反而舒服。食养走「疏」不走「补」——用带香气的食材帮气动起来。",
      read_en: "Sighing, a tight chest, fullness under the ribs — the classic sense of qi being stuck. It worsens under pressure and eases when you move or talk it out. Food therapy here is about moving, not tonifying.",
      keywords: ["爱叹气", "老叹气", "总叹气", "叹气", "胸口闷", "胸闷", "胁胀", "两肋", "肋胀", "烦躁", "sighing", "tight chest", "rib fullness", "irritable", "mood swings", "frustrated"],
      directions: [
        {
          id: "rose_peel_tea",
          title_zh: "玫瑰陈皮茶",
          title_en: "Rose & Tangerine Peel Tea",
          mood_zh: "一杯香气 · 5 分钟",
          mood_en: "Aromatic · 5 minutes",
          why_zh: "玫瑰的香气在传统里用来「疏肝解郁」，陈皮理气，两样都是「让气动起来」的思路，不是补品。",
          why_en: "Rose aroma is traditionally used to move stuck liver qi; dried tangerine peel does the same for the chest and belly. Neither is a tonic — both are about getting things moving.",
          items: [
            { id: "rose", q: "5 buds", q_zh: "5 朵" },
            { id: "peel", q: "1 piece", q_zh: "1 片（掰小块）" },
            { id: "honey", q: "to taste", q_zh: "适量" }
          ],
          steps_zh: ["陈皮掰小块，先用 85℃ 左右的水洗一遍。", "加玫瑰一起泡 5 分钟，水温别太高，香气容易跑。", "温了再加蜂蜜，可以续水两次。"],
          steps_en: ["Break the peel into small pieces and rinse with ~85°C water.", "Add rose buds and steep 5 minutes — not boiling, or the aroma goes.", "Add honey once cooler; the cup can be re-steeped twice."],
          freq_zh: "每天 1–2 杯，压力大的那几天连着喝。",
          freq_en: "1–2 cups a day, daily through stressful stretches.",
          cautions_zh: ["孕期不喝玫瑰。", "经量偏多的人经期减量。"],
          cautions_en: ["Avoid rose during pregnancy.", "Reduce during heavy periods."],
          sources: ["t2"]
        },
        {
          id: "bergamot_malt",
          title_zh: "佛手麦芽汤",
          title_en: "Finger Citron & Malt Decoction",
          mood_zh: "饭后顺气 · 15 分钟",
          mood_en: "After meals · 15 minutes",
          why_zh: "佛手、麦芽都是「顺气、帮消化」的食材，适合饭后胀、爱打嗝、吃一点就顶住的人。",
          why_en: "Finger citron and toasted malt are both used to move qi and help digestion — for post-meal fullness, burping, or feeling stuffed after a little food.",
          items: [
            { id: "bergamot", q: "10 g", q_zh: "10 g" },
            { id: "malt", q: "15 g", q_zh: "15 g" },
            { id: "peel", q: "1 piece", q_zh: "1 片" },
            { id: "rock_sugar", q: "a little", q_zh: "少许" }
          ],
          steps_zh: ["材料冲净，加 600 ml 水小火煮 15 分钟。", "关火后加冰糖，饭后代茶喝。"],
          steps_en: ["Rinse everything and simmer in 600 ml water for 15 min.", "Add rock sugar off the heat; drink after meals."],
          freq_zh: "每周 2–3 次，饭后温服。",
          freq_en: "2–3 times a week, warm, after eating.",
          cautions_zh: ["反酸明显、胃酸多的人少喝。", "孕期不用麦芽。"],
          cautions_en: ["Go easy with reflux or high stomach acid.", "Avoid malt in pregnancy."],
          sources: ["t2"]
        }
      ]
    },

    {
      id: "liver_stomach",
      zh: "一紧张就胃胀、打嗝",
      en: "Nervous stomach, burping",
      pattern_zh: "偏肝脾不和",
      pattern_en: "Leaning liver-stomach disharmony",
      read_zh: "「一紧张就胃胀、一着急就跑厕所」——传统上叫肝木犯脾土：情绪先乱，消化跟着乱。方向是先让气顺、再让脾胃暖，而不是一味吃胃药。",
      read_en: "“One stressful meeting and my stomach balloons; one rush and I'm running to the toilet.” Traditionally this is liver over-acting on the spleen: mood goes first, digestion follows. Calm the qi, warm the digestion — not just antacids.",
      keywords: ["一紧张", "紧张就胃", "压力大", "嗳气", "打嗝", "情绪差", "肠易激", "考试前", "nervous stomach", "stress", "burping", "ibs", "stress belly"],
      directions: [
        {
          id: "plumflower_yam",
          title_zh: "梅花山药饮",
          title_en: "Plum Blossom & Yam Drink",
          mood_zh: "饭前一杯 · 20 分钟",
          mood_en: "Before dinner · 20 minutes",
          why_zh: "梅花理气又不伤胃，山药给脾胃垫一层「底」，适合情绪一波动就吃不下、胀气的人。",
          why_en: "Plum blossom moves qi without irritating the stomach; yam gives the digestion something gentle to work on. For people whose appetite collapses the moment they're stressed.",
          items: [
            { id: "plumflower", q: "3 g", q_zh: "3 g" },
            { id: "yam", q: "100 g", q_zh: "100 g" },
            { id: "peel", q: "1 piece", q_zh: "1 片" }
          ],
          steps_zh: ["山药去皮切片（戴手套，黏液容易痒），加 500 ml 水煮 15 分钟。", "关火后放梅花和陈皮，焖 3 分钟再喝。"],
          steps_en: ["Peel and slice the yam (gloves — the sap itches), simmer in 500 ml water 15 min.", "Off the heat, add plum blossom and peel; cover 3 min before drinking."],
          freq_zh: "每周 3 次，晚饭前温服。",
          freq_en: "3 times a week, warm, before dinner.",
          cautions_zh: ["胀得厉害时少量多次，别一次一大碗。", "持续胃痛、黑便请就医。"],
          cautions_en: ["If bloating is severe, small frequent servings.", "Ongoing pain or black stools needs a doctor."],
          sources: ["t2", "s2"]
        },
        {
          id: "peel_poria_porridge",
          title_zh: "陈皮茯苓粥",
          title_en: "Tangerine Peel & Poria Porridge",
          mood_zh: "早餐 · 30 分钟",
          mood_en: "Breakfast · 30 minutes",
          why_zh: "陈皮顺气、茯苓淡渗，配粳米煮成粥，是「饭后不胀」的家常组合，也适合压力大导致的大便不成形。",
          why_en: "Peel moves qi, poria drains dampness, rice makes it a meal — the household answer to post-meal bloating and stress-related loose stools.",
          items: [
            { id: "peel", q: "1 piece", q_zh: "1 片" },
            { id: "poria", q: "15 g", q_zh: "15 g（打粗粉更好煮）" },
            { id: "rice", q: "60 g", q_zh: "60 g" },
            { id: "ginger", q: "2 slices", q_zh: "2 片" }
          ],
          steps_zh: ["茯苓打成粗粉，或用汤料包煮完捞出。", "全部材料加 800 ml 水小火 30 分钟，煮到米开花。"],
          steps_en: ["Crush the poria coarsely, or simmer it in a bag and fish it out.", "Simmer everything in 800 ml water for 30 min until the rice breaks down."],
          freq_zh: "早餐，每周 3–4 次。",
          freq_en: "As breakfast, 3–4 times a week.",
          cautions_zh: ["口干、便秘时少放姜。", "腹泻带发热请先就医。"],
          cautions_en: ["Use less ginger if you're dry or constipated.", "Diarrhoea with fever needs medical advice first."],
          sources: ["t2", "s2"]
        }
      ]
    },

    {
      id: "liver_blood",
      zh: "眼干眼花、头晕",
      en: "Dry eyes, blurry vision, dizziness",
      pattern_zh: "偏肝血不足",
      pattern_en: "Leaning liver-blood deficiency",
      read_zh: "眼睛干、看屏幕久了眼花、蹲下起来头晕、指甲发脆——传统上归到「肝血不足」。方向是补铁补蛋白、少熬夜，而不是一直滴眼药水。",
      read_en: "Dry eyes, blurry vision after screen time, dizziness on standing, brittle nails — traditionally grouped as liver-blood deficiency. The direction is iron, protein and sleep, not more eye drops.",
      keywords: ["眼干", "眼睛干", "眼花", "视力模糊", "看屏幕", "眼疲劳", "头晕", "指甲脆", "面色淡", "dry eyes", "blurry vision", "eye strain", "dizziness", "tired eyes", "pale"],
      directions: [
        {
          id: "mulberry_goji_tea",
          title_zh: "桑葚枸杞桂圆茶",
          title_en: "Mulberry, Goji & Longan Tea",
          mood_zh: "下午一杯 · 泡着就行",
          mood_en: "Afternoon cup · just steep",
          why_zh: "桑葚、枸杞、桂圆都是深色果干，传统上用来「养血」，泡水喝比吃零食更容易坚持。",
          why_en: "Mulberry, goji and longan are all dark dried fruits traditionally used to build blood — easier to keep up as a drink than as a supplement.",
          items: [
            { id: "mulberry", q: "10 g", q_zh: "10 g" },
            { id: "goji", q: "10 g", q_zh: "10 g" },
            { id: "longan", q: "6 pcs", q_zh: "6 颗" }
          ],
          steps_zh: ["材料冲洗后放保温杯，加 500 ml 热水焖 10 分钟。", "喝完可以再冲一次，果干也吃掉。"],
          steps_en: ["Rinse and put in a thermos with 500 ml hot water; steep 10 min.", "Re-steep once and eat the fruit."],
          freq_zh: "每天下午一杯，连喝两周看感觉。",
          freq_en: "One cup each afternoon for two weeks, then reassess.",
          cautions_zh: ["血糖偏高者减桂圆。", "感冒发热时暂停。"],
          cautions_en: ["Cut the longan if watching blood sugar.", "Pause during a cold or fever."],
          sources: ["t2"]
        },
        {
          id: "liver_spinach_soup",
          title_zh: "猪肝菠菜汤",
          title_en: "Pork Liver & Spinach Soup",
          mood_zh: "一周一次 · 10 分钟",
          mood_en: "Once a week · 10 minutes",
          why_zh: "猪肝和菠菜是补铁最直接的家常组合，配姜去腥、枸杞回甘。注意别天天吃——内脏的维生素 A 很高。",
          why_en: "Liver and spinach are the most direct iron combination in home cooking; ginger cuts the smell, goji sweetens it. Don't eat it daily — offal is very high in vitamin A.",
          items: [
            { id: "porkliver", q: "100 g", q_zh: "100 g" },
            { id: "spinach", q: "150 g", q_zh: "150 g" },
            { id: "ginger", q: "3 slices", q_zh: "3 片" },
            { id: "goji", q: "5 g", q_zh: "5 g" }
          ],
          steps_zh: ["猪肝切薄片，清水泡 20 分钟去腥，中途换一次水。", "水开下姜片和猪肝，煮 2 分钟就够，久了发柴。", "最后放菠菜 30 秒关火，撒枸杞。"],
          steps_en: ["Slice the liver thin and soak 20 min in water, changing it once.", "Boil ginger and liver for just 2 min — longer turns it rubbery.", "Spinach in for 30 seconds, then off the heat with goji."],
          freq_zh: "每周 1 次，不要天天吃。",
          freq_en: "Once a week — not daily.",
          cautions_zh: ["孕期不吃猪肝（维 A 过量风险）。", "清真饮食换鸡肝；高胆固醇者少量。"],
          cautions_en: ["Avoid liver in pregnancy (vitamin A).", "Halal: use chicken liver; keep portions small if cholesterol is a concern."],
          sources: ["t2"]
        }
      ]
    },

    {
      id: "liver_fire_mind",
      zh: "焦虑、想太多、睡不踏实",
      en: "Anxious, overthinking, restless",
      pattern_zh: "偏肝郁化火、心神不宁",
      pattern_en: "Leaning liver-fire disturbing the mind",
      read_zh: "焦虑、想太多、情绪低落又容易烦，躺下脑子停不下来。食养能做的是「把火降一点、让神安一点」，真正管用的还是减负和睡眠。",
      read_en: "Anxiety, overthinking, low mood and irritability, a mind that won't switch off at night. Food therapy can cool things slightly and settle the mind — but reducing load and sleeping do the real work.",
      keywords: ["焦虑", "烦躁", "情绪低落", "多虑", "想太多", "心神不宁", "心慌", "anxious", "anxiety", "depressed", "overthinking", "restless mind", "low mood"],
      directions: [
        {
          id: "lily_rose_lotus",
          title_zh: "百合玫瑰莲子茶",
          title_en: "Lily, Rose & Lotus Tea",
          mood_zh: "睡前一杯 · 20 分钟",
          mood_en: "Bedtime cup · 20 minutes",
          why_zh: "百合润、莲子安、玫瑰疏，三样合起来是「先松一口气，再睡」的思路，适合脑子停不下来的人。",
          why_en: "Lily bulb moistens, lotus seed settles, rose moves qi — the logic is “exhale first, then sleep”, for a mind that won't stop.",
          items: [
            { id: "lily", q: "10 g", q_zh: "10 g" },
            { id: "rose", q: "3 g", q_zh: "3 g" },
            { id: "lotus", q: "15 g", q_zh: "15 g" }
          ],
          steps_zh: ["莲子先煮 15 分钟（提前泡 1 小时更快）。", "关火后放百合和玫瑰，焖 5 分钟。"],
          steps_en: ["Simmer lotus seeds 15 min (soak an hour first to speed it up).", "Off the heat, add lily and rose; cover 5 min."],
          freq_zh: "每晚一杯，连喝一周。",
          freq_en: "One cup nightly for a week.",
          cautions_zh: ["情绪持续低落超过两周、影响工作生活，请寻求专业帮助——这一条比任何食疗都重要。", "孕期不喝玫瑰。"],
          cautions_en: ["If low mood lasts more than two weeks or affects daily life, get professional help — that matters far more than any food.", "Avoid rose in pregnancy."],
          sources: ["t2", "s5"]
        },
        {
          id: "bamboo_albizia",
          title_zh: "淡竹茹合欢汤",
          title_en: "Bamboo Shavings & Albizia Decoction",
          mood_zh: "睡前 1 小时 · 15 分钟",
          mood_en: "1 hour before bed · 15 minutes",
          why_zh: "合欢在传统里是「解郁安神」的代表，淡竹茹偏清；两样配红枣，苦味不至于难喝。",
          why_en: "Albizia is the traditional “release the knot, settle the spirit” herb; bamboo shavings cool. Dates keep the bitterness drinkable.",
          items: [
            { id: "bamboo", q: "6 g", q_zh: "6 g" },
            { id: "albizia", q: "5 g", q_zh: "5 g" },
            { id: "dates", q: "3 pcs", q_zh: "3 颗" },
            { id: "rock_sugar", q: "a little", q_zh: "少许" }
          ],
          steps_zh: ["材料冲净，加 600 ml 水煮 15 分钟。", "关火焖 5 分钟，加冰糖调味。"],
          steps_en: ["Rinse and simmer in 600 ml water for 15 min.", "Cover 5 min off the heat; sweeten lightly."],
          freq_zh: "每周 3 次，睡前 1 小时。",
          freq_en: "3 times a week, an hour before bed.",
          cautions_zh: ["买不到淡竹茹，就只用合欢 + 百合。", "孕期不用合欢。"],
          cautions_en: ["No bamboo shavings? Use albizia with lily bulb only.", "Avoid albizia in pregnancy."],
          sources: ["t2"]
        }
      ]
    },

    {
      id: "liver_fire_heart",
      zh: "易怒、火气大、严重失眠",
      en: "Irritable, short fuse, bad insomnia",
      pattern_zh: "偏肝火偏旺、扰及心神",
      pattern_en: "Leaning liver-fire agitating the mind",
      read_zh: "易怒、一点就着、越困越烦、躺到凌晨还醒着——这是「火」比较旺的状态。方向是清一点、降一点，同时先把酒、咖啡和熬夜撤掉。",
      read_en: "Irritable, snapping at people, more wound up the more tired you get, still awake at 3 am — a hotter state. Cool and settle it a little, and cut alcohol, coffee and late nights first.",
      keywords: ["易怒", "发火", "暴躁", "火气大", "严重失眠", "抑郁", "irritable", "rage", "angry", "can't sleep", "cant sleep", "insomnia", "short temper"],
      directions: [
        {
          id: "albizia_gardenia",
          title_zh: "合欢栀子百合饮",
          title_en: "Albizia, Gardenia & Lily Drink",
          mood_zh: "晚上喝 · 15 分钟",
          mood_en: "Evening · 15 minutes",
          why_zh: "栀子清、合欢安、百合润，适合「烦到睡不着」而不是「虚到睡不着」的那种失眠。",
          why_en: "Gardenia clears, albizia settles, lily moistens — for the “too wound up to sleep” kind of insomnia rather than the exhausted kind.",
          items: [
            { id: "albizia", q: "5 g", q_zh: "5 g" },
            { id: "gardenia", q: "3 g", q_zh: "3 g（拍碎）" },
            { id: "lily", q: "10 g", q_zh: "10 g" },
            { id: "honey", q: "to taste", q_zh: "适量" }
          ],
          steps_zh: ["栀子拍碎，和合欢、百合一起加 500 ml 水煮 12 分钟。", "温到不烫嘴再加蜂蜜。"],
          steps_en: ["Crush the gardenia; simmer with albizia and lily in 500 ml water for 12 min.", "Add honey once it's drinkably warm."],
          freq_zh: "每周 2–3 次，晚上喝。",
          freq_en: "2–3 evenings a week.",
          cautions_zh: ["栀子偏寒，脾胃虚寒、容易腹泻的人减半。", "孕期不用合欢与栀子。"],
          cautions_en: ["Gardenia is cold — halve it if you run cold or loose.", "Avoid albizia and gardenia in pregnancy."],
          sources: ["t2"]
        },
        {
          id: "lotus_ophiopogon",
          title_zh: "莲心麦冬粥",
          title_en: "Lotus Plumule & Ophiopogon Porridge",
          mood_zh: "睡前 2 小时 · 30 分钟",
          mood_en: "2 hours before bed · 30 minutes",
          why_zh: "莲心很苦，但正是那点苦用来「清心火」；麦冬润，粳米护胃，比单纯喝苦茶好坚持。",
          why_en: "Lotus plumule is bitter — that bitterness is the point, it clears heart fire; ophiopogon moistens and rice protects the stomach, so it's easier to keep up than bitter tea.",
          items: [
            { id: "lotusplumule", q: "2 g", q_zh: "2 g（别多）" },
            { id: "ophiopogon", q: "10 g", q_zh: "10 g" },
            { id: "rice", q: "60 g", q_zh: "60 g" },
            { id: "rock_sugar", q: "a little", q_zh: "少许" }
          ],
          steps_zh: ["麦冬加水煮 10 分钟，取汁去渣。", "用药汁加米煮成粥（约 25 分钟）。", "关火前放莲心焖 3 分钟，苦味刚好。"],
          steps_en: ["Simmer ophiopogon 10 min and strain, keeping the liquid.", "Cook the rice in that liquid for about 25 min.", "Add lotus plumule for the last 3 min off the heat — enough bitterness, no more."],
          freq_zh: "每周 3 次，睡前 2 小时吃小半碗。",
          freq_en: "3 times a week, a small bowl two hours before bed.",
          cautions_zh: ["莲心 2 g 就够，多了整碗发苦。", "低血压、手脚常年冰凉的人少喝。"],
          cautions_en: ["2 g of plumule is plenty — more and the bowl turns bitter.", "Go easy with low blood pressure or chronically cold hands."],
          sources: ["t2", "s3"]
        }
      ]
    },

    /* ==================================================================
       九种体质（依据团队《九种体质速查》整理）
       关键词刻意避开已有证型的高频词，避免抢走原有判断。
       ================================================================== */
    {
      id: "balanced",
      zh: "平和质：状态不错",
      en: "Balanced constitution",
      pattern_zh: "平和质（气血调和）",
      pattern_en: "Balanced constitution",
      read_zh: "精力、睡眠、胃口都在线，这类体质不需要「补」，需要的是别把好东西吃乱：主食有粗有细、蛋白够、少糖少酒。",
      read_en: "Energy, sleep and appetite are all fine. This constitution doesn't need tonics — it needs you not to wreck a good thing: some whole grains, enough protein, less sugar and alcohol.",
      keywords: ["平和质", "平和体质", "体质不错", "精力充沛", "没什么不舒服", "一切都好", "balanced constitution", "feel fine", "no complaints"],
      directions: [
        {
          id: "five_grain_porridge",
          title_zh: "五谷山药粥",
          title_en: "Five-Grain & Yam Porridge",
          mood_zh: "早餐 · 一锅到底",
          mood_en: "Breakfast · one pot",
          why_zh: "粳米、小米、燕麦三种主食错开升糖速度，加山药更绵。日常不需要花哨，稳定比「补」重要。",
          why_en: "Rice, millet and oats stagger their glycaemic load, and yam makes it creamy. Nothing fancy needed — steady beats “tonic”.",
          items: [
            { id: "rice", q: "30 g", q_zh: "30 g" },
            { id: "millet", q: "30 g", q_zh: "30 g" },
            { id: "oats", q: "20 g", q_zh: "20 g" },
            { id: "yam", q: "100 g", q_zh: "100 g（干山药 20 g）" }
          ],
          steps_zh: ["三种米洗净泡 20 分钟。", "加 800 ml 水煮 25 分钟，最后 10 分钟放山药。"],
          steps_en: ["Rinse and soak the grains 20 min.", "Simmer in 800 ml water 25 min; add yam for the last 10."],
          freq_zh: "每周 3–4 次早餐。",
          freq_en: "3–4 breakfasts a week.",
          cautions_zh: ["血糖偏高者把粥煮稠一点、别太稀。"],
          cautions_en: ["Watching blood sugar? Keep the porridge thick rather than watery."],
          sources: ["t1"]
        },
        {
          id: "goji_pear_soup",
          title_zh: "枸杞雪梨汤",
          title_en: "Goji & Pear Soup",
          mood_zh: "当甜品 · 20 分钟",
          mood_en: "Dessert · 20 minutes",
          why_zh: "雪梨清润、枸杞回甘，少量银耳增加口感。适合干燥季节和空调房。",
          why_en: "Pear is clean and moistening, goji adds sweetness, a little snow fungus gives body. For dry seasons and air-conditioned rooms.",
          items: [
            { id: "pear", q: "1 pc", q_zh: "1 个" },
            { id: "goji", q: "10 g", q_zh: "10 g" },
            { id: "fungus", q: "5 g dried", q_zh: "干品 5 g（可选）" },
            { id: "rock_sugar", q: "a little", q_zh: "少许" }
          ],
          steps_zh: ["银耳提前泡 30 分钟，撕小朵。", "加水 800 ml 煮 20 分钟，最后放雪梨块与枸杞。"],
          steps_en: ["Soak the fungus 30 min and tear it small.", "Simmer in 800 ml water 20 min; add pear and goji at the end."],
          freq_zh: "每周 2–3 次，干燥季节可以多喝。",
          freq_en: "2–3 times a week, more in dry seasons.",
          cautions_zh: ["控糖就不加糖。"],
          cautions_en: ["Skip the sugar if you're cutting down."],
          sources: ["t1"]
        },
        {
          id: "shiitake_chicken_soup",
          title_zh: "香菇鸡片汤",
          title_en: "Shiitake & Chicken Soup",
          mood_zh: "晚餐 · 20 分钟",
          mood_en: "Dinner · 20 minutes",
          why_zh: "清淡的蛋白质来源，香菇提鲜，不用放味精。适合「什么都不缺、只想吃得干净」的日常。",
          why_en: "A light protein source, with shiitake doing the flavouring so no stock cube is needed. For everyday eating when nothing is wrong and you just want it clean.",
          items: [
            { id: "shiitake", q: "6 pcs", q_zh: "6 朵" },
            { id: "chicken", q: "200 g", q_zh: "鸡胸或鸡腿 200 g" },
            { id: "ginger", q: "3 slices", q_zh: "3 片" }
          ],
          steps_zh: ["鸡肉切薄片，用一点盐和淀粉抓匀。", "香菇与姜煮 10 分钟出味，再下鸡片煮 3 分钟。"],
          steps_en: ["Slice the chicken thin and coat with a little salt and starch.", "Simmer shiitake and ginger 10 min for flavour, then the chicken for 3."],
          freq_zh: "每周 1–2 次。",
          freq_en: "1–2 times a week.",
          cautions_zh: ["感冒发热时清淡为主，别加补品。"],
          cautions_en: ["During a cold, keep it plain — no tonics."],
          sources: ["t1"]
        }
      ]
    },

    {
      id: "qi_deficiency",
      zh: "气虚质：容易累、爱出汗",
      en: "Qi-deficient: easily tired, sweats easily",
      pattern_zh: "气虚质（气血不足）",
      pattern_en: "Qi-deficient constitution",
      read_zh: "面色无光、说话没劲、动一动就出汗、换季必感冒——这类体质的关键不是猛补，而是把蛋白质和主食吃够、别熬夜。",
      read_en: "Dull complexion, a weak voice, sweating with mild exertion, catching every seasonal cold. The key isn't aggressive tonics — it's enough protein, enough carbs, and sleep.",
      keywords: ["气虚质", "气虚体质", "容易出汗", "出虚汗", "面色无光", "精神不振", "容易感冒", "气虚", "qi deficiency", "catch colds easily", "sweat easily", "low energy"],
      directions: [
        {
          id: "astragalus_codonopsis_porridge",
          title_zh: "黄芪党参红枣粥",
          title_en: "Astragalus, Codonopsis & Date Porridge",
          mood_zh: "早餐 · 药材先煮",
          mood_en: "Breakfast · decoct first",
          why_zh: "黄芪、党参是传统「补气」的经典搭配，红枣调味。重点其实是把它当成一顿正经早饭，而不是药。",
          why_en: "Astragalus with codonopsis is the classic qi-building pair, dates make it drinkable. The real point is treating it as a proper breakfast, not medicine.",
          items: [
            { id: "astragalus", q: "10 g", q_zh: "10 g" },
            { id: "codonopsis", q: "10 g", q_zh: "10 g" },
            { id: "dates", q: "3 pcs", q_zh: "3 颗" },
            { id: "rice", q: "60 g", q_zh: "60 g" }
          ],
          steps_zh: ["黄芪、党参加 500 ml 水煮 15 分钟，取汁。", "用药汁加米和红枣煮成粥。"],
          steps_en: ["Simmer astragalus and codonopsis in 500 ml water 15 min; strain.", "Cook rice and dates in that liquid."],
          freq_zh: "每周 3 次早餐。",
          freq_en: "3 breakfasts a week.",
          cautions_zh: ["感冒发热时停。", "血压偏高者长期大量用黄芪前先问医生。"],
          cautions_en: ["Pause during fever or a cold.", "If blood pressure is high, ask a clinician before long-term high-dose astragalus."],
          sources: ["t1", "s6"]
        },
        {
          id: "yam_lotus_chicken",
          title_zh: "山药莲子鸡汤",
          title_en: "Yam, Lotus & Chicken Soup",
          mood_zh: "周末炖 · 分两天",
          mood_en: "Weekend pot · two days",
          why_zh: "好消化、有滋味、蛋白质够——比起各种粉状补品，这一锅更接近「吃了有用」。",
          why_en: "Easy to digest, actually tasty, enough protein — closer to “this helped” than any powder.",
          items: [
            { id: "chicken", q: "half a bird", q_zh: "半只土鸡或 4 只鸡腿" },
            { id: "yam", q: "200 g", q_zh: "200 g" },
            { id: "lotus", q: "20 g", q_zh: "20 g" },
            { id: "ginger", q: "3 slices", q_zh: "3 片" }
          ],
          steps_zh: ["鸡肉焯水冲净，莲子泡 1 小时。", "全部加水 1.5 L 小火 50 分钟，最后 15 分钟放山药。"],
          steps_en: ["Blanch the chicken; soak lotus seeds 1 hour.", "Simmer everything in 1.5 L water 50 min; yam in for the last 15."],
          freq_zh: "每周 1 锅，分 2–3 次吃。",
          freq_en: "One pot a week, split into 2–3 meals.",
          cautions_zh: ["感冒发热时先停。", "清真饮食用 Halal 认证鸡肉。"],
          cautions_en: ["Pause during a cold or fever.", "Use Halal chicken where relevant."],
          sources: ["t1", "s6"]
        },
        {
          id: "shenqi_tea",
          title_zh: "参芪茶",
          title_en: "Ginseng & Astragalus Tea",
          mood_zh: "办公室 · 保温杯",
          mood_en: "Desk · thermos",
          why_zh: "太子参比人参温和很多，配黄芪、红枣，适合「一累就感冒」的人当日常茶饮。",
          why_en: "Pseudostellaria is far gentler than ginseng; with astragalus and dates it suits people who catch a cold every time they get run down.",
          items: [
            { id: "taizishen", q: "6 g", q_zh: "6 g" },
            { id: "astragalus", q: "6 g", q_zh: "6 g" },
            { id: "dates", q: "2 pcs", q_zh: "2 颗" }
          ],
          steps_zh: ["材料冲洗后放保温杯，加沸水焖 20 分钟。", "可续水 2 次，红枣吃掉。"],
          steps_en: ["Rinse into a thermos, cover with boiling water, steep 20 min.", "Re-steep twice; eat the dates."],
          freq_zh: "每周 4–5 天，上午喝。",
          freq_en: "4–5 mornings a week.",
          cautions_zh: ["感冒发热、喉咙痛时停。", "高血压、失眠者减量或改为隔天。"],
          cautions_en: ["Stop during fever or a sore throat.", "Reduce or alternate days if you have high blood pressure or insomnia."],
          sources: ["t1"]
        }
      ]
    },

    {
      id: "yang_deficiency",
      zh: "阳虚质：怕冷、爱睡",
      en: "Yang-deficient: always cold, sleepy",
      pattern_zh: "阳虚质（阳气损耗）",
      pattern_en: "Yang-deficient constitution",
      read_zh: "畏寒喜暖、怕冷怕风、肌肉松软、总想睡——这类体质的方向是「温度」：热食热饮、少生冷，动起来比吃什么更管用。",
      read_en: "Aversion to cold, feeling the wind, soft muscles, always sleepy. The direction is temperature: warm food and drinks, fewer iced things — and moving does more than eating.",
      keywords: ["阳虚质", "阳虚体质", "畏寒", "怕冷怕风", "肌肉松软", "嗜睡", "手脚常年凉", "yang deficiency", "always freezing", "cold intolerant", "sleepy"],
      directions: [
        {
          id: "ginger_peel_lamb",
          title_zh: "生姜陈皮羊肉汤",
          title_en: "Ginger, Peel & Lamb Soup",
          mood_zh: "一锅热汤 · 90 分钟",
          mood_en: "Hot pot · 90 minutes",
          why_zh: "比当归羊肉汤更清淡：陈皮去膻、生姜散寒，适合怕冷但一补就上火的人。",
          why_en: "Lighter than the dong-quai version: peel cuts the gaminess, ginger warms. For people who feel cold but flare up when they take heavy tonics.",
          items: [
            { id: "lamb", q: "300 g", q_zh: "300 g" },
            { id: "ginger", q: "15 g", q_zh: "15 g" },
            { id: "peel", q: "1 piece", q_zh: "1 片" },
            { id: "daikon", q: "200 g", q_zh: "200 g（可选）" }
          ],
          steps_zh: ["羊肉冷水下锅焯水，冲净血沫。", "加 1.5 L 水、姜、陈皮，小火 70 分钟。", "最后 20 分钟放白萝卜，盐最后放。"],
          steps_en: ["Blanch the lamb and rinse.", "Add 1.5 L water, ginger and peel; simmer 70 min.", "Daikon in for the last 20; salt at the end."],
          freq_zh: "每周 1 次，冷天更合适。",
          freq_en: "Once a week, best in cold weather.",
          cautions_zh: ["口干、长痘、便秘时先别喝。", "不吃羊：换鸡腿 + 多两片姜。"],
          cautions_en: ["Skip while you're dry, breaking out or constipated.", "No lamb? Chicken thighs with extra ginger."],
          sources: ["t1", "s1"]
        },
        {
          id: "longan_walnut_porridge",
          title_zh: "桂圆核桃小米粥",
          title_en: "Longan, Walnut & Millet Porridge",
          mood_zh: "素食版 · 25 分钟",
          mood_en: "Vegan · 25 minutes",
          why_zh: "纯素、便宜、暖胃。核桃给油脂和热量，桂圆给甜味，早上吃比面包顶饱。",
          why_en: "Vegan, cheap, warming. Walnuts bring fat and calories, longan brings sweetness, and it holds you longer than toast.",
          items: [
            { id: "millet", q: "50 g", q_zh: "50 g" },
            { id: "longan", q: "8 pcs", q_zh: "8 颗" },
            { id: "walnut", q: "15 g", q_zh: "15 g" },
            { id: "dates", q: "2 pcs", q_zh: "2 颗" }
          ],
          steps_zh: ["小米洗净，加水 800 ml 煮 20 分钟。", "放桂圆、红枣再 5 分钟，关火撒核桃碎。"],
          steps_en: ["Rinse millet and simmer in 800 ml water for 20 min.", "Add longan and dates for 5 min; finish with crushed walnuts."],
          freq_zh: "每周 3 次早餐。",
          freq_en: "3 breakfasts a week.",
          cautions_zh: ["坚果过敏去掉核桃。", "易上火者减桂圆。"],
          cautions_en: ["Nut allergy: drop the walnuts.", "Prone to heat? Halve the longan."],
          sources: ["t1"]
        },
        {
          id: "chive_shrimp",
          title_zh: "韭菜炒虾仁",
          title_en: "Garlic Chives with Shrimp",
          mood_zh: "10 分钟 · 一道菜",
          mood_en: "10 minutes · one dish",
          why_zh: "韭菜在传统食养里属温性，虾仁给蛋白，适合怕冷又不想喝汤的人。",
          why_en: "Garlic chives are warming in the tradition, shrimp adds protein — for people who feel cold but don't want another soup.",
          items: [
            { id: "chives", q: "200 g", q_zh: "200 g" },
            { id: "shrimp", q: "150 g", q_zh: "150 g" },
            { id: "ginger", q: "2 slices", q_zh: "2 片" }
          ],
          steps_zh: ["虾仁用一点盐和料酒抓匀（不吃酒可不放）。", "热锅下姜，虾仁炒到变色先盛出。", "下韭菜大火 1 分钟，回锅虾仁，盐调味。"],
          steps_en: ["Toss shrimp with a little salt (skip the cooking wine if you avoid alcohol).", "Sear ginger, cook shrimp until pink, set aside.", "Chives on high heat 1 min, return the shrimp, season."],
          freq_zh: "每周 1–2 次。",
          freq_en: "1–2 times a week.",
          cautions_zh: ["甲壳类过敏换成鸡片。", "口腔溃疡、痔疮发作时少吃。"],
          cautions_en: ["Shellfish allergy: use chicken instead.", "Ease off during mouth ulcers or flare-ups."],
          sources: ["t1"]
        }
      ]
    },

    {
      id: "yin_deficiency",
      zh: "阴虚质：手足心热、口干",
      en: "Yin-deficient: hot palms, dry mouth",
      pattern_zh: "阴虚质（阴液耗伤）",
      pattern_en: "Yin-deficient constitution",
      read_zh: "手足心热、口干咽燥、皮肤干、喜欢冷饮、睡得少——方向是「润」：多水分的食材、少辛辣烧烤、别熬夜。",
      read_en: "Hot palms and soles, dry mouth and throat, dry skin, craving cold drinks, sleeping little. The direction is moisture: watery foods, less spicy grilled food, earlier nights.",
      keywords: ["阴虚质", "阴虚体质", "手足心热", "五心烦热", "口唇绯红", "皮肤干燥", "喜冷饮", "yin deficiency", "hot hands and feet", "dry skin", "always thirsty", "night sweats"],
      directions: [
        {
          id: "lily_polygonatum_soup",
          title_zh: "百合玉竹银耳羹",
          title_en: "Lily, Solomon's Seal & Snow Fungus",
          mood_zh: "甜品 · 40 分钟",
          mood_en: "Dessert · 40 minutes",
          why_zh: "三样都偏「润」，煮出来黏稠清甜，是干燥季节最舒服的一碗。",
          why_en: "All three are moistening; it cooks into something silky and lightly sweet — the most comfortable bowl in a dry season.",
          items: [
            { id: "lily", q: "20 g", q_zh: "20 g" },
            { id: "polygonatum", q: "10 g", q_zh: "10 g" },
            { id: "fungus", q: "8 g dried", q_zh: "干品 8 g" },
            { id: "pear", q: "1 pc", q_zh: "1 个（可选）" }
          ],
          steps_zh: ["银耳泡 1 小时撕小朵，先煮 30 分钟出胶。", "加玉竹、百合再 10 分钟，最后放雪梨。"],
          steps_en: ["Soak the fungus an hour, tear small, simmer 30 min to draw out the gel.", "Add Solomon's seal and lily for 10 min; pear at the end."],
          freq_zh: "每周 2–3 次。",
          freq_en: "2–3 times a week.",
          cautions_zh: ["容易腹泻、怕冷的人少量。", "控糖不加糖。"],
          cautions_en: ["Small portions if you run loose or cold.", "Skip sugar if cutting down."],
          sources: ["t1", "s3"]
        },
        {
          id: "ophiopogon_dendrobium_tea",
          title_zh: "麦冬石斛茶",
          title_en: "Ophiopogon & Dendrobium Tea",
          mood_zh: "保温杯 · 焖 20 分钟",
          mood_en: "Thermos · 20 minutes",
          why_zh: "两味都是「生津」的常用搭配，适合长期说话多、口干到半夜要喝水的人。",
          why_en: "A common pair for generating fluids — for people who talk all day and wake up needing water.",
          items: [
            { id: "ophiopogon", q: "6 g", q_zh: "6 g" },
            { id: "dendrobium", q: "5 g", q_zh: "5 g" },
            { id: "honey", q: "to taste", q_zh: "适量" }
          ],
          steps_zh: ["材料冲洗后放保温杯，沸水焖 20 分钟。", "温后加蜂蜜，可续水两次。"],
          steps_en: ["Rinse into a thermos, cover with boiling water, steep 20 min.", "Add honey when warm; re-steep twice."],
          freq_zh: "每周 3–4 天。",
          freq_en: "3–4 days a week.",
          cautions_zh: ["石斛偏贵，买不到就用麦冬 + 玉竹。", "脾胃虚寒、易腹泻者减量。"],
          cautions_en: ["Dendrobium is pricey — ophiopogon with Solomon's seal is fine.", "Halve it if you run cold or loose."],
          sources: ["t1"]
        },
        {
          id: "sesame_mulberry_porridge",
          title_zh: "黑芝麻桑椹粥",
          title_en: "Black Sesame & Mulberry Porridge",
          mood_zh: "早餐 · 25 分钟",
          mood_en: "Breakfast · 25 minutes",
          why_zh: "黑色食材在传统里对应「补肾填精」，实操上就是高钙高油脂的一碗，对皮肤干、头发干的人友好。",
          why_en: "Black foods are traditionally tied to kidney essence; practically it's a calcium- and fat-rich bowl that suits dry skin and dry hair.",
          items: [
            { id: "sesame", q: "15 g", q_zh: "15 g（炒香磨碎）" },
            { id: "mulberry", q: "15 g", q_zh: "15 g" },
            { id: "rice", q: "60 g", q_zh: "60 g" }
          ],
          steps_zh: ["黑芝麻干锅小火炒香，研碎更易吸收。", "与米同煮 25 分钟，最后放桑椹。"],
          steps_en: ["Toast the sesame dry and grind it for absorption.", "Cook with rice 25 min; mulberries in at the end."],
          freq_zh: "每周 3 次早餐。",
          freq_en: "3 breakfasts a week.",
          cautions_zh: ["容易腹泻者少量。", "芝麻过敏者去掉。"],
          cautions_en: ["Small portions if you're loose.", "Skip if allergic to sesame."],
          sources: ["t1"]
        }
      ]
    },

    {
      id: "phlegm_damp",
      zh: "痰湿质：虚胖、身沉",
      en: "Phlegm-damp: puffy, heavy",
      pattern_zh: "痰湿质（痰湿困脾）",
      pattern_en: "Phlegm-damp constitution",
      read_zh: "虚胖浮肿、身体发沉、口里黏、舌体胖大有齿痕、出汗多——方向是「减负」：少糖少油少冰，主食换粗的，动起来。",
      read_en: "Puffy and heavy, a sticky mouth, a swollen tongue with teeth marks, sweating easily. The direction is reducing load: less sugar, oil and ice, coarser staples, and movement.",
      keywords: ["痰湿质", "痰湿体质", "虚胖", "浮肿", "身困", "口黏", "舌体胖大", "齿痕", "phlegm damp", "puffy", "sluggish", "coated tongue", "overweight"],
      directions: [
        {
          id: "toasted_jobtears_poria",
          title_zh: "炒薏米茯苓陈皮粥",
          title_en: "Toasted Job's Tears, Poria & Peel Porridge",
          mood_zh: "早餐 · 一定要炒",
          mood_en: "Breakfast · toast first",
          why_zh: "薏米必须干炒过再用，寒性才降下来；茯苓、陈皮帮「运化」，比单喝薏米水更顶饱。",
          why_en: "The Job's tears must be dry-toasted first to reduce its cooling nature; poria and peel help things move, and it's more filling than Job's tears water alone.",
          items: [
            { id: "jobtears", q: "30 g", q_zh: "30 g（炒过）" },
            { id: "poria", q: "15 g", q_zh: "15 g" },
            { id: "peel", q: "1 piece", q_zh: "1 片" },
            { id: "rice", q: "40 g", q_zh: "40 g" }
          ],
          steps_zh: ["薏米干锅小火炒到微黄有香味，这一步别省。", "全部材料加 800 ml 水煮 30 分钟。"],
          steps_en: ["Dry-toast the Job's tears until golden and fragrant — don't skip.", "Simmer everything in 800 ml water for 30 min."],
          freq_zh: "每周 3–4 次早餐。",
          freq_en: "3–4 breakfasts a week.",
          cautions_zh: ["孕期不放薏米。", "口干、便秘时减量。"],
          cautions_en: ["No Job's tears in pregnancy.", "Reduce if you're dry or constipated."],
          sources: ["t1", "s4"]
        },
        {
          id: "wintermelon_adzuki_soup",
          title_zh: "冬瓜赤小豆汤",
          title_en: "Winter Melon & Adzuki Soup",
          mood_zh: "清爽一锅 · 40 分钟",
          mood_en: "Clean pot · 40 minutes",
          why_zh: "两样都是「去水」的食材，加一点点瘦肉提味，比纯素版本更容易坚持。",
          why_en: "Both drain water; a little lean meat makes it something you'll actually eat, unlike the vegan version.",
          items: [
            { id: "wintermelon", q: "300 g", q_zh: "300 g" },
            { id: "adzuki", q: "30 g", q_zh: "30 g" },
            { id: "porkrib", q: "150 g", q_zh: "瘦肉或排骨 150 g（可选）" },
            { id: "ginger", q: "3 slices", q_zh: "3 片" }
          ],
          steps_zh: ["赤小豆提前泡 2 小时。", "肉焯水后与赤小豆、姜煮 30 分钟。", "下冬瓜再 10 分钟，少盐。"],
          steps_en: ["Soak adzuki 2 hours.", "Blanch the meat; simmer with adzuki and ginger 30 min.", "Winter melon for 10 more; light salt."],
          freq_zh: "每周 1–2 次。",
          freq_en: "1–2 times a week.",
          cautions_zh: ["清真饮食去掉猪肉，换鸡腿。", "水肿明显、尿少请先就医。"],
          cautions_en: ["Halal: use chicken instead of pork.", "Marked swelling with little urine needs a doctor first."],
          sources: ["t1", "s4"]
        },
        {
          id: "daikon_water",
          title_zh: "白萝卜水",
          title_en: "Daikon Water",
          mood_zh: "零成本 · 15 分钟",
          mood_en: "Nearly free · 15 minutes",
          why_zh: "白萝卜理气化痰，煮水喝是最省事的版本，适合饭后胀、痰多的人。",
          why_en: "Daikon moves qi and transforms phlegm; boiled water is the easiest version — for post-meal fullness and a lot of phlegm.",
          items: [
            { id: "daikon", q: "200 g", q_zh: "200 g" },
            { id: "peel", q: "1 piece", q_zh: "1 片（可选）" }
          ],
          steps_zh: ["白萝卜切薄片，加水 600 ml 煮 15 分钟。", "只喝水，萝卜可以凉拌吃掉。"],
          steps_en: ["Slice the daikon thin and simmer in 600 ml water for 15 min.", "Drink the liquid; the daikon can be eaten cold."],
          freq_zh: "每周 3 次，饭后。",
          freq_en: "3 times a week, after meals.",
          cautions_zh: ["正在吃人参类补品时别同吃萝卜。", "胃溃疡、反酸明显者少量。"],
          cautions_en: ["Don't pair with ginseng-type tonics.", "Small amounts with ulcers or reflux."],
          sources: ["t1"]
        }
      ]
    },

    {
      id: "damp_heat",
      zh: "湿热质：口苦、长痘、大便粘",
      en: "Damp-heat: bitter taste, breakouts, sticky stool",
      pattern_zh: "湿热质（湿热内蕴）",
      pattern_en: "Damp-heat constitution",
      read_zh: "面垢油光、口苦口臭、容易长痘、大便粘马桶——方向是「清」和「少」：少甜少酒少油炸，多喝水多出汗。",
      read_en: "Oily complexion, bitter taste and bad breath, easy breakouts, sticky stools. The direction is cooling and cutting back: less sugar, alcohol and fried food; more water and sweat.",
      keywords: ["湿热质", "湿热体质", "口苦口臭", "大便粘滞", "小便赤", "面垢", "油腻", "痤疮", "damp heat", "oily skin", "acne", "bitter taste", "sticky stool"],
      directions: [
        {
          id: "adzuki_purslane_soup",
          title_zh: "赤小豆马齿苋瘦肉汤",
          title_en: "Adzuki, Purslane & Lean Pork Soup",
          mood_zh: "清热一锅 · 60 分钟",
          mood_en: "Cooling pot · 60 minutes",
          why_zh: "赤小豆利水、马齿苋偏清，配少量瘦肉让汤有滋味。适合夏天长痘、口苦的人。",
          why_en: "Adzuki drains, purslane cools, a little lean pork makes it a meal. For summer breakouts and a bitter mouth.",
          items: [
            { id: "adzuki", q: "40 g", q_zh: "40 g" },
            { id: "purslane", q: "20 g dried", q_zh: "干品 20 g" },
            { id: "porkrib", q: "150 g", q_zh: "瘦肉 150 g" },
            { id: "ginger", q: "2 slices", q_zh: "2 片" }
          ],
          steps_zh: ["赤小豆泡 2 小时，马齿苋冲洗两遍去沙。", "瘦肉焯水后全部加水 1.2 L 煮 50 分钟。"],
          steps_en: ["Soak adzuki 2 hours; rinse purslane twice to remove grit.", "Blanch the pork, then simmer everything in 1.2 L water for 50 min."],
          freq_zh: "每周 1 次。",
          freq_en: "Once a week.",
          cautions_zh: ["孕期不吃马齿苋。", "清真饮食换鸡腿肉。"],
          cautions_en: ["Avoid purslane in pregnancy.", "Halal: use chicken thigh."],
          sources: ["t1", "s4"]
        },
        {
          id: "luffa_mung_soup",
          title_zh: "丝瓜绿豆汤",
          title_en: "Luffa & Mung Bean Soup",
          mood_zh: "夏天 · 30 分钟",
          mood_en: "Summer · 30 minutes",
          why_zh: "绿豆清、丝瓜润，两样都是夏天的应季食材，煮成清汤比冰饮解暑更持久。",
          why_en: "Mung cools, luffa moistens — both in season in summer, and a light soup sustains better than an iced drink.",
          items: [
            { id: "luffa", q: "1 pc", q_zh: "1 条" },
            { id: "mung", q: "40 g", q_zh: "40 g" },
            { id: "ginger", q: "2 slices", q_zh: "2 片" }
          ],
          steps_zh: ["绿豆泡 1 小时，先煮 20 分钟。", "丝瓜去皮切块，再煮 8 分钟，少盐。"],
          steps_en: ["Soak mung 1 hour and simmer 20 min first.", "Add peeled luffa for 8 min; light salt."],
          freq_zh: "每周 2 次，天热时。",
          freq_en: "Twice a week on hot days.",
          cautions_zh: ["经期、手脚冰凉者少喝。", "别冰镇猛喝。"],
          cautions_en: ["Go easy during your period or if you're always cold.", "Don't drink it ice-cold."],
          sources: ["t1"]
        },
        {
          id: "celery_couchgrass",
          title_zh: "芹菜茅根水",
          title_en: "Celery & Couch Grass Water",
          mood_zh: "煮一壶 · 20 分钟",
          mood_en: "A pot · 20 minutes",
          why_zh: "两样都偏「清利」，适合口干、小便黄、脸上冒油的人夏天当水喝。",
          why_en: "Both are cooling and draining — a summer drink for a dry mouth, dark urine and an oily face.",
          items: [
            { id: "celery", q: "100 g", q_zh: "100 g" },
            { id: "couchgrass", q: "15 g", q_zh: "15 g" }
          ],
          steps_zh: ["芹菜切段，与白茅根加水 800 ml 煮 20 分钟。", "过滤后当水喝，不加糖。"],
          steps_en: ["Chop the celery and simmer with couch grass in 800 ml water for 20 min.", "Strain and drink unsweetened."],
          freq_zh: "每周 2–3 次。",
          freq_en: "2–3 times a week.",
          cautions_zh: ["低血压、怕冷者少量。", "孕期不用白茅根。"],
          cautions_en: ["Small amounts with low blood pressure or coldness.", "Avoid couch grass in pregnancy."],
          sources: ["t1"]
        }
      ]
    },

    {
      id: "blood_stasis",
      zh: "血瘀质：面色暗、易淤青",
      en: "Blood-stasis: dull complexion, easy bruising",
      pattern_zh: "血瘀质（血行不通）",
      pattern_en: "Blood-stasis constitution",
      read_zh: "面色晦暗、容易长斑、唇色发暗、身上容易淤青、经期有血块——方向是「动」：规律运动 + 温热饮食 + 少久坐。",
      read_en: "Dull complexion, easy pigmentation, dark lips, bruising easily, clots during periods. The direction is movement: regular exercise, warm food, and less sitting.",
      keywords: ["血瘀质", "血瘀体质", "面色晦暗", "长斑", "唇色暗", "淤青", "刺痛", "血块", "blood stasis", "dark lips", "bruise easily", "fixed pain", "clots"],
      directions: [
        {
          id: "salvia_hawthorn_tea",
          title_zh: "丹参山楂红枣茶",
          title_en: "Salvia, Hawthorn & Date Tea",
          mood_zh: "饭后一杯 · 泡就行",
          mood_en: "After meals · just steep",
          why_zh: "丹参、山楂在传统里都用于「活血化瘀」，配红枣调味。**重要：正在吃抗凝药（华法林、阿司匹林等）的人不要喝。**",
          why_en: "Salvia and hawthorn are both used to move blood and break stasis; dates make it palatable. **Important: do not drink this if you take anticoagulants (warfarin, aspirin and similar).**",
          items: [
            { id: "salvia", q: "5 g", q_zh: "5 g" },
            { id: "hawthorn", q: "10 g", q_zh: "10 g（山楂片）" },
            { id: "dates", q: "3 pcs", q_zh: "3 颗" }
          ],
          steps_zh: ["材料冲洗后放保温杯，沸水焖 15 分钟。", "山楂偏酸，胃不好的人饭后喝、别空腹。"],
          steps_en: ["Rinse into a thermos and steep in boiling water 15 min.", "Hawthorn is acidic — drink after food, not on an empty stomach."],
          freq_zh: "每周 3 次，饭后。",
          freq_en: "3 times a week, after meals.",
          cautions_zh: ["服用抗凝/抗血小板药物者禁用。", "孕期、经量过多者不喝。", "胃溃疡、反酸者慎用山楂。"],
          cautions_en: ["Contraindicated with anticoagulant or antiplatelet medication.", "Avoid in pregnancy or heavy periods.", "Caution with ulcers or reflux (hawthorn is acidic)."],
          sources: ["t1"]
        },
        {
          id: "woodear_nori_soup",
          title_zh: "木耳紫菜汤",
          title_en: "Wood Ear & Nori Soup",
          mood_zh: "10 分钟 · 一碗汤",
          mood_en: "10 minutes · one bowl",
          why_zh: "黑木耳在传统食养里常与「活血」连在一起，紫菜补碘提鲜，是一碗很轻的汤。",
          why_en: "Wood ear is traditionally associated with moving blood; nori adds iodine and savouriness. A very light soup.",
          items: [
            { id: "woodear", q: "10 g dried", q_zh: "干品 10 g" },
            { id: "nori", q: "5 g", q_zh: "5 g" },
            { id: "tofu", q: "100 g", q_zh: "嫩豆腐 100 g（可选）" }
          ],
          steps_zh: ["木耳泡发撕小朵，煮 8 分钟。", "放紫菜和豆腐再 2 分钟，滴几滴香油。"],
          steps_en: ["Soak and tear the wood ear; simmer 8 min.", "Add nori and tofu for 2 min; a few drops of sesame oil."],
          freq_zh: "每周 2 次。",
          freq_en: "Twice a week.",
          cautions_zh: ["甲状腺功能异常者注意紫菜碘含量。", "木耳泡发不要超过 4 小时（避免变质）。"],
          cautions_en: ["If you have thyroid issues, mind the iodine in nori.", "Don't soak wood ear longer than 4 hours."],
          sources: ["t1"]
        },
        {
          id: "rose_peach_porridge",
          title_zh: "玫瑰桃仁粥",
          title_en: "Rose & Peach Kernel Porridge",
          mood_zh: "经期后 · 25 分钟",
          mood_en: "After your period · 25 minutes",
          why_zh: "桃仁活血、玫瑰疏气，配粳米煮粥。**孕期禁用桃仁**，经量多的人也不适合。",
          why_en: "Peach kernel moves blood, rose moves qi, rice makes it gentle. **Avoid peach kernel in pregnancy**, and if your periods are heavy.",
          items: [
            { id: "peachkernel", q: "5 g", q_zh: "5 g（捣碎）" },
            { id: "rose", q: "3 g", q_zh: "3 g" },
            { id: "rice", q: "60 g", q_zh: "60 g" }
          ],
          steps_zh: ["桃仁捣碎装纱布袋，与米同煮 20 分钟。", "关火后放玫瑰焖 3 分钟，捞出药袋。"],
          steps_en: ["Crush the peach kernel into a muslin bag and cook with rice 20 min.", "Off the heat, add rose for 3 min; remove the bag."],
          freq_zh: "每周 2 次，经期结束后更合适。",
          freq_en: "Twice a week, best after your period.",
          cautions_zh: ["孕期禁用。", "经量过多、正在服用抗凝药者不喝。"],
          cautions_en: ["Contraindicated in pregnancy.", "Avoid with heavy periods or on anticoagulants."],
          sources: ["t1"]
        }
      ]
    },

    {
      id: "qi_stagnation",
      zh: "气郁质：敏感、爱想、咽喉堵",
      en: "Qi-stagnation: sensitive, brooding, lump in throat",
      pattern_zh: "气郁质（长期情绪郁结）",
      pattern_en: "Qi-stagnation constitution",
      read_zh: "悲观、敏感紧张、胆小、睡不好、喉咙像有东西堵着——传统叫「梅核气」。方向是「疏」：香气类、柑橘类，加上把话说出来、动起来。",
      read_en: "Pessimistic, tense, timid, sleeping badly, a feeling of something stuck in the throat — traditionally called “plum-pit qi”. The direction is to move: aromatic and citrus foods, plus saying things out loud and moving your body.",
      keywords: ["气郁质", "气郁体质", "悲观", "敏感", "紧张", "胆小", "孤独", "想哭", "咽喉异物", "梅核气", "qi stagnation", "pessimistic", "sensitive", "lump in throat"],
      directions: [
        {
          id: "rose_bergamot_tea",
          title_zh: "玫瑰佛手茶",
          title_en: "Rose & Finger Citron Tea",
          mood_zh: "5 分钟 · 一杯",
          mood_en: "5 minutes · one cup",
          why_zh: "玫瑰、佛手都是香气类，传统上用来「解郁」，喝的时候顺便离开工位五分钟，也是治疗的一部分。",
          why_en: "Rose and finger citron are both aromatic, traditionally used to release constraint. Stepping away from the desk for five minutes while you drink it is part of the point.",
          items: [
            { id: "rose", q: "4 g", q_zh: "4 g" },
            { id: "bergamot", q: "5 g", q_zh: "5 g" }
          ],
          steps_zh: ["两样放杯里，85℃ 水冲泡 5 分钟。", "可加一片陈皮增香。"],
          steps_en: ["Steep both in ~85°C water for 5 min.", "A piece of dried peel adds aroma."],
          freq_zh: "每天 1 杯，连着喝一周。",
          freq_en: "One cup daily for a week.",
          cautions_zh: ["孕期不喝玫瑰。", "情绪持续低落请寻求专业帮助。"],
          cautions_en: ["Avoid rose in pregnancy.", "Persistent low mood deserves professional support."],
          sources: ["t1", "t2"]
        },
        {
          id: "kumquat_peel_water",
          title_zh: "金橘陈皮水",
          title_en: "Kumquat & Peel Water",
          mood_zh: "10 分钟 · 一壶",
          mood_en: "10 minutes · a pot",
          why_zh: "柑橘类的香气最直接，酸甜口味也比苦味茶好坚持；金橘连皮煮，理气效果更足。",
          why_en: "Citrus aroma is the most direct, and sweet-sour is easier to keep up than bitter tea. Simmering kumquats whole, peel included, does more for moving qi.",
          items: [
            { id: "kumquat", q: "6 pcs", q_zh: "6 颗" },
            { id: "peel", q: "1 piece", q_zh: "1 片" }
          ],
          steps_zh: ["金橘洗净对半切，与陈皮加水 600 ml 煮 10 分钟。", "怕酸可加一点蜂蜜。"],
          steps_en: ["Halve the kumquats and simmer with peel in 600 ml water for 10 min.", "A little honey if it's too tart."],
          freq_zh: "每周 3–4 次。",
          freq_en: "3–4 times a week.",
          cautions_zh: ["胃酸多、反酸者饭后喝。", "控糖不加蜂蜜。"],
          cautions_en: ["Drink after meals if you have reflux.", "Skip honey if cutting sugar."],
          sources: ["t1"]
        },
        {
          id: "garland_tofu_soup",
          title_zh: "茼蒿豆腐汤",
          title_en: "Garland Chrysanthemum & Tofu Soup",
          mood_zh: "10 分钟 · 清淡",
          mood_en: "10 minutes · light",
          why_zh: "茼蒿有特殊香气、在传统里也归到「安心气」，豆腐给蛋白，是一顿不费力的晚饭。",
          why_en: "Garland chrysanthemum has a distinct aroma and is traditionally said to settle the qi; tofu brings protein. An effortless dinner.",
          items: [
            { id: "garland", q: "200 g", q_zh: "200 g" },
            { id: "tofu", q: "150 g", q_zh: "150 g" },
            { id: "ginger", q: "2 slices", q_zh: "2 片" }
          ],
          steps_zh: ["水开下姜片和豆腐煮 3 分钟。", "放茼蒿 1 分钟关火，少盐、几滴香油。"],
          steps_en: ["Boil ginger and tofu for 3 min.", "Greens in for 1 min; light salt, a few drops of sesame oil."],
          freq_zh: "每周 2–3 次晚餐。",
          freq_en: "2–3 dinners a week.",
          cautions_zh: ["甲状腺功能异常者注意豆制品摄入量。", "服用华法林者保持绿叶菜摄入稳定。"],
          cautions_en: ["Mind soy intake with thyroid issues.", "On warfarin? Keep leafy-green intake consistent."],
          sources: ["t1"]
        }
      ]
    },

    {
      id: "special_constitution",
      zh: "特禀质：容易过敏",
      en: "Allergic constitution",
      pattern_zh: "特禀质（过敏倾向）",
      pattern_en: "Atopic / allergic constitution",
      read_zh: "先天易过敏、换季就打喷嚏、皮肤抓痕明显、容易腹泻恶心。这类体质的目标不是「脱敏」，而是少接触、稳住基础状态：睡够、吃够、别乱补。",
      read_en: "Born allergy-prone: sneezing every change of season, marked skin scratches, easy nausea and loose stools. The goal isn't “desensitising” with food — it's avoiding triggers and keeping the basics steady: sleep, eat enough, don't take random supplements.",
      keywords: ["特禀质", "特禀体质", "过敏体质", "易过敏", "过敏", "鼻炎", "荨麻疹", "换季", "打喷嚏", "皮肤抓痕", "allergy", "allergic", "hay fever", "hives", "sneezing"],
      directions: [
        {
          id: "gentle_yam_lotus_porridge",
          title_zh: "山药莲子小米粥",
          title_en: "Yam, Lotus & Millet Porridge",
          mood_zh: "最不容易出错的一碗",
          mood_en: "The hardest bowl to get wrong",
          why_zh: "过敏体质最怕「乱补」。小米、山药、莲子都低致敏、好消化，先把肠胃稳住，比追求某种「抗过敏食物」实在。",
          why_en: "The risk with an allergic constitution is random supplements. Millet, yam and lotus are low-allergen and easy to digest — steadying the gut beats chasing an “anti-allergy food”.",
          items: [
            { id: "millet", q: "50 g", q_zh: "50 g" },
            { id: "yam", q: "150 g", q_zh: "150 g" },
            { id: "lotus", q: "20 g", q_zh: "20 g" }
          ],
          steps_zh: ["莲子泡 1 小时，小米洗净。", "加水 800 ml 煮 20 分钟，放山药再 10 分钟。"],
          steps_en: ["Soak lotus seeds 1 hour; rinse the millet.", "Simmer in 800 ml water 20 min; add yam for 10 more."],
          freq_zh: "早餐，每周 3–4 次。",
          freq_en: "3–4 breakfasts a week.",
          cautions_zh: ["已知食物过敏原一律避开，食疗不能替代回避过敏原。", "严重过敏（呼吸困难、全身荨麻疹）立即就医，随身带药。"],
          cautions_en: ["Avoid known allergens entirely — no food plan replaces avoidance.", "Severe reactions (breathing trouble, widespread hives) need emergency care; carry medication."],
          sources: ["t1"]
        },
        {
          id: "gentle_ginger_date_tea",
          title_zh: "姜枣茶",
          title_en: "Ginger & Date Tea",
          mood_zh: "换季时 · 5 分钟",
          mood_en: "Season change · 5 minutes",
          why_zh: "换季时先把身体「焐住」，比吃抗过敏保健品更稳；两样食材都极少引起过敏。",
          why_en: "At a change of season, keeping warm is steadier than any anti-allergy supplement; both ingredients rarely trigger reactions.",
          items: [
            { id: "ginger", q: "3 slices", q_zh: "3 片" },
            { id: "dates", q: "3 pcs", q_zh: "3 颗" }
          ],
          steps_zh: ["姜片与撕开的红枣加水 500 ml 煮 10 分钟。", "上午喝完，别放太久。"],
          steps_en: ["Simmer ginger and torn dates in 500 ml water for 10 min.", "Drink before noon."],
          freq_zh: "换季前后每天一杯。",
          freq_en: "One cup daily around seasonal changes.",
          cautions_zh: ["对姜或枣过敏者当然不喝。", "口干、长痘时减量。"],
          cautions_en: ["Obviously skip if you react to ginger or dates.", "Reduce if you get dry or break out."],
          sources: ["t1", "s1"]
        }
      ]
    }
  ],
  fallback: {
    id: "general",
    zh: "日常温和调理",
    en: "Gentle everyday eating",
    pattern_zh: "暂未识别到明确证型",
    pattern_en: "No clear pattern recognised yet",
    read_zh: "我们没能从你的描述里锁定明确的方向——这通常说明症状还比较泛。先给你两份最温和、几乎人人适合的日常方案；把描述写具体一点（时间、部位、什么情况下加重）会更准。",
    read_en: "We couldn't lock onto a clear direction — usually a sign the description is still broad. Here are two of the gentlest everyday options; adding detail (when it started, where, what makes it worse) sharpens the result.",
    keywords: [],
    directions: [
      {
        id: "gentle_porridge",
        title_zh: "山药小米粥",
        title_en: "Yam & Millet Porridge",
        mood_zh: "零门槛 · 早餐",
        mood_en: "Zero skill · breakfast",
        diet: ["vegan", "meat"],
        why_zh: "小米和山药都温和、好消化，不挑体质。作为「先把早饭吃好」的起点，比任何补品都实在。",
        why_en: "Millet and yam are mild and easy to digest, suitable for almost anyone. As a “start by eating breakfast properly” baseline, it beats any supplement.",
        items: [
          { id: "millet", q: "50 g", q_zh: "50 g" },
          { id: "yam", q: "150 g", q_zh: "150 g" },
          { id: "dates", q: "2 pcs", q_zh: "2 颗" }
        ],
        steps_zh: ["小米泡 20 分钟，加水 800 ml 小火 20 分钟。", "加山药块再煮 10 分钟。", "红枣撕开一起煮，无需加糖。"],
        steps_en: ["Soak millet 20 min, simmer in 800 ml water for 20 min.", "Add yam for 10 min.", "Tear in dates while cooking — no sugar needed."],
        freq_zh: "早餐，每周 3–4 次。",
        freq_en: "3–4 breakfasts a week.",
        cautions_zh: ["任何持续不适都建议先就医确认。"],
        cautions_en: ["Any persistent symptom deserves a medical check first."],
        sources: ["s8", "s2"]
      },
      {
        id: "gentle_tea",
        title_zh: "姜枣茶",
        title_en: "Ginger & Date Tea",
        mood_zh: "一杯热饮 · 5 分钟",
        mood_en: "One hot drink · 5 minutes",
        diet: ["vegan", "meat"],
        why_zh: "温和的日常热饮，冬天替代冰美式的第一步。",
        why_en: "A gentle daily hot drink — a first step toward replacing the iced americano in winter.",
        items: [
          { id: "ginger", q: "3 slices", q_zh: "3 片" },
          { id: "dates", q: "3 pcs", q_zh: "3 颗" },
          { id: "brownsugar", q: "optional", q_zh: "可选" }
        ],
        steps_zh: ["姜片与撕开的红枣加水 500 ml 煮 10 分钟。", "关火后按口味加红糖。", "上午喝完，别放到下午。"],
        steps_en: ["Simmer ginger and torn dates in 500 ml water for 10 min.", "Add brown sugar to taste off the heat.", "Drink before noon."],
        freq_zh: "每天上午一杯。",
        freq_en: "One cup each morning.",
        cautions_zh: ["口干、长痘时减量或暂停。"],
        cautions_en: ["Reduce or pause if you get a dry mouth or breakouts."],
        sources: ["s1"]
      }
    ]
  },

  /* ---------------- 知乎溯源语料（演示示例） ---------------- */
  sources: {
    s1: {
      title_zh: "为什么有的人一到冬天手脚就像冰块？",
      title_en: "Why do some people's hands turn to ice every winter?",
      author: "青囊",
      meta_zh: "中医话题优秀回答者 · 2.3 万赞同",
      meta_en: "Top TCM contributor · 23k upvotes",
      url: "https://www.zhihu.com/search?type=content&q=手脚冰凉",
      excerpt_zh: "「手脚冰凉不是『血不够』这么简单。北方老家的做法是羊肉汤里必放姜和当归，喝完从胃里往外热。但真正管用的是三件事：别喝冰的、别熬夜、每天动一动。」",
      excerpt_en: "“Cold hands aren't simply ‘not enough blood’. Back home in the north, lamb soup always gets ginger and dong quai — you feel the heat start in your stomach. But what actually works is three things: no iced drinks, no late nights, move every day.”",
      tags_zh: ["阳虚", "温阳", "羊肉汤"], tags_en: ["cold pattern", "warming", "lamb soup"]
    },
    s2: {
      title_zh: "胃寒的人早上到底该吃什么？",
      title_en: "What should someone with a cold stomach actually eat in the morning?",
      author: "小柴胡",
      meta_zh: "消化内科医师 · 1.1 万赞同",
      meta_en: "Gastroenterologist · 11k upvotes",
      url: "https://www.zhihu.com/search?type=content&q=胃寒",
      excerpt_zh: "「门诊最常听到的就是『我一喝冰的就拉』。先把早餐从冷牛奶麦片换成热粥，两周就能感觉到差别。粥里加山药、小米，比白粥更顶饱。」",
      excerpt_en: "“The most common thing I hear in clinic is ‘one iced drink and I'm running to the toilet’. Swap the cold cereal-and-milk breakfast for hot porridge and most people notice within two weeks. Millet and yam make it more filling than plain rice porridge.”",
      tags_zh: ["脾胃虚寒", "早餐", "小米粥"], tags_en: ["cold stomach", "breakfast", "millet"]
    },
    s3: {
      title_zh: "长期熬夜的人，身体是怎么一步步上火的？",
      title_en: "How does chronic sleep deprivation gradually “heat up” the body?",
      author: "竹沥",
      meta_zh: "回答被收藏 6.8 万次",
      meta_en: "Saved 68k times",
      url: "https://www.zhihu.com/search?type=content&q=熬夜上火",
      excerpt_zh: "「熬夜后口干、长痘、眼屎多，是典型的『虚火』。这时候最不该做的就是喝冰美式压一压。银耳雪梨、绿豆汤这类润的、凉的，才是对的方向。」",
      excerpt_en: "“Dry mouth, breakouts and gritty eyes after late nights are classic ‘empty heat’. The worst thing you can do is pour an iced americano on it. Moistening, cooling things — snow fungus with pear, mung bean soup — are the right direction.”",
      tags_zh: ["阴虚", "熬夜", "银耳"], tags_en: ["dry-heat", "late nights", "snow fungus"]
    },
    s4: {
      title_zh: "湿气重到底是什么感觉？怎么判断自己有没有？",
      title_en: "What does “dampness” actually feel like, and how do you know if you have it?",
      author: "半夏",
      meta_zh: "中医内科 · 3.4 万赞同",
      meta_en: "TCM internal medicine · 34k upvotes",
      url: "https://www.zhihu.com/search?type=content&q=湿气重",
      excerpt_zh: "「三个自测：早上起来舌苔厚腻、身体像灌了铅、大便黏马桶。有其中两个，先别急着吃补品，把糖、油、冰减下来，赤小豆薏米水当日常饮料。」",
      excerpt_en: "“Three self-checks: a thick coated tongue in the morning, a body that feels like lead, sticky stools. If you have two of them, don't rush to supplements — cut sugar, oil and ice first, and make adzuki-Job's tears water your daily drink.”",
      tags_zh: ["湿气", "赤小豆", "薏米"], tags_en: ["dampness", "adzuki", "Job's tears"]
    },
    s5: {
      title_zh: "不吃药，怎么让自己睡得着？",
      title_en: "How do you get yourself to sleep without medication?",
      author: "夜交藤",
      meta_zh: "睡眠门诊 · 5.6 万赞同",
      meta_en: "Sleep clinic · 56k upvotes",
      url: "https://www.zhihu.com/search?type=content&q=失眠",
      excerpt_zh: "「别指望某一种食物能治失眠。有效的其实是『固定仪式』：睡前 1 小时关掉大灯、喝一小碗温热的、不带糖的东西，让身体知道要关机了。酸枣仁、百合、莲子都是这个仪式里的道具。」",
      excerpt_en: "“Don't expect any single food to cure insomnia. What works is a fixed ritual: an hour before bed, dim the lights, drink something warm and unsweetened so your body knows it's shutting down. Sour jujube seed, lily bulb and lotus seeds are props in that ritual.”",
      tags_zh: ["失眠", "安神", "睡前仪式"], tags_en: ["insomnia", "calming", "bedtime ritual"]
    },
    s6: {
      title_zh: "总是很累、说话都没力气，是气虚吗？",
      title_en: "Always exhausted with a weak voice — is that “qi deficiency”?",
      author: "陈皮",
      meta_zh: "回答被收藏 4.2 万次",
      meta_en: "Saved 42k times",
      url: "https://www.zhihu.com/search?type=content&q=气虚",
      excerpt_zh: "「先别急着买黄芪。很多说自己气虚的年轻人，一天只吃一顿正经饭。把蛋白质吃够、把主食吃够、睡够 7 小时，一个月后再说要不要补。」",
      excerpt_en: "“Don't buy astragalus yet. Many young people who say they have qi deficiency eat one proper meal a day. Get enough protein, enough carbs and seven hours of sleep — then revisit the question in a month.”",
      tags_zh: ["气虚", "黄芪", "蛋白质"], tags_en: ["qi deficiency", "astragalus", "protein"]
    },
    s7: {
      title_zh: "痛经的女生，冬天到底该怎么过？",
      title_en: "How do you actually get through winter with period pain?",
      author: "当归",
      meta_zh: "女性健康话题 · 8.9 万赞同",
      meta_en: "Women's health · 89k upvotes",
      url: "https://www.zhihu.com/search?type=content&q=痛经",
      excerpt_zh: "「红糖姜茶不是玄学，它的作用是让你从里往外暖起来，加上热敷，疼痛阈值真的会变。但注意：当归是经期后用的，经期中喝反而可能量更大。」",
      excerpt_en: "“Brown sugar ginger tea isn't mysticism — it warms you from the inside, and with a heat pack your pain threshold genuinely shifts. But note: dong quai is for after your period; drinking it during can increase flow.”",
      tags_zh: ["痛经", "红糖姜茶", "经期"], tags_en: ["cramps", "ginger tea", "period"]
    },
    s8: {
      title_zh: "山药为什么被叫作「平价人参」？",
      title_en: "Why is Chinese yam called the “poor man's ginseng”?",
      author: "白芨",
      meta_zh: "食材科普 · 1.7 万赞同",
      meta_en: "Food science · 17k upvotes",
      url: "https://www.zhihu.com/search?type=content&q=山药",
      excerpt_zh: "「山药的价值在于『不挑人』：性平、好消化、几乎人人能吃，还能当主食。它不神奇，但它是那种可以天天吃、吃一辈子也不出错的东西。」",
      excerpt_en: "“Yam's value is that it suits almost everyone: neutral, easy to digest, works as a staple. It isn't magic — it's the kind of thing you can eat daily for a lifetime without going wrong.”",
      tags_zh: ["山药", "性平", "主食"], tags_en: ["yam", "neutral", "staple"]
    },
    s9: {
      title_zh: "银耳的胶质到底有没有用？",
      title_en: "Does the gel in snow fungus actually do anything?",
      author: "玉竹",
      meta_zh: "食品科学 · 2.1 万赞同",
      meta_en: "Food science · 21k upvotes",
      url: "https://www.zhihu.com/search?type=content&q=银耳",
      excerpt_zh: "「银耳的多糖确实能形成胶体，口感上就是『润』。它不能替代药物，但作为一碗低热量、高含水量的甜汤，替代奶茶是实打实的进步。」",
      excerpt_en: "“Snow fungus polysaccharides do form a gel — that's the ‘silky’ mouthfeel. It won't replace medicine, but as a low-calorie, high-water dessert that replaces bubble tea, it's a real upgrade.”",
      tags_zh: ["银耳", "多糖", "替代奶茶"], tags_en: ["snow fungus", "polysaccharides", "dessert"]
    },
    s10: {
      title_zh: "红豆薏米水到底能不能祛湿？试了一个月说说感受",
      title_en: "Does adzuki and Job's tears water really drain dampness? One month in.",
      author: "薏苡",
      meta_zh: "亲历分享 · 9,400 赞同",
      meta_en: "First-hand account · 9.4k upvotes",
      url: "https://www.zhihu.com/search?type=content&q=红豆薏米",
      excerpt_zh: "「一个月实测：体重没怎么变，但早上起床没那么沉了。最大的变化其实是我把下午的奶茶换成了它。生薏米偏寒，我改成了先炒再煮，胃舒服很多。」",
      excerpt_en: "“One month in: weight barely moved, but mornings feel less heavy. The biggest change was swapping my afternoon milk tea for it. Raw Job's tears run cold, so I toast them first — much easier on my stomach.”",
      tags_zh: ["赤小豆", "薏米", "实测"], tags_en: ["adzuki", "Job's tears", "experiment"]
    },

    /* ---- 团队整理的内部资料（不是知乎原帖，界面上单独标注） ---- */
    t1: {
      kind: "team",
      title_zh: "九种体质速查：症状与饮食方向",
      title_en: "Nine constitutions: signs and food directions",
      author: "乐子（团队中医顾问）",
      meta_zh: "团队内部整理 · 演示用", meta_en: "Team material · demo only",
      url: "",
      excerpt_zh: "「阳虚：畏寒喜暖、手足冰凉、怕冷怕风、肌肉松软，调理方向是多食温热、注意保暖；阴虚：手足心热、口唇绯红、皮肤干燥、喜冷饮，少食辛辣、多补阴；气郁：悲观焦虑、敏感紧张、睡眠很差、咽喉异物感，调节情绪、享受生活。」",
      excerpt_en: "“Yang-deficient: averse to cold, cold hands and feet, soft muscles — eat warming food, keep warm. Yin-deficient: hot palms, red lips, dry skin, craves cold drinks — less spice, more moisture. Qi-stagnation: pessimistic, tense, poor sleep, a lump in the throat — regulate emotion first.”",
      tags_zh: ["九种体质", "自我识别", "饮食方向"], tags_en: ["nine constitutions", "self-check", "food direction"]
    },
    t2: {
      kind: "team",
      title_zh: "情绪与肝：为什么压力大先影响胃口和睡眠",
      title_en: "Emotion and the liver: why stress hits appetite and sleep first",
      author: "乐子（团队中医顾问）",
      meta_zh: "团队内部整理 · 演示用", meta_en: "Team material · demo only",
      url: "",
      excerpt_zh: "「压力最先影响的是胃口和睡眠：爱叹气、胸口发闷、两肋发胀；一紧张就胃胀、打嗝、跑厕所；长期郁结会『化火』，变成焦虑、易怒、越困越睡不着。所以这类问题的方向是先疏、再补。」",
      excerpt_en: "“Stress shows up in appetite and sleep first: sighing, a tight chest, fullness under the ribs; a nervous stomach, burping, running to the toilet. Long-standing constraint turns into ‘fire’ — anxiety, irritability, being too wound up to sleep. So the order is: move first, tonify later.”",
      tags_zh: ["肝郁", "情绪", "压力"], tags_en: ["liver qi", "emotion", "stress"]
    }
  }
};
