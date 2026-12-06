/* =========================================================================
   知味 ZhiWei · 手工补充生产库（seed）
   ------------------------------------------------------------------
   为什么不用 AI 抽取补：抽取适合"发现新主题"，不适合"补质量"。
   生产库缺的是**每类至少 2 条、且每条都站得住**，这活儿人写更靠得住。

   这份文件只做一件事：把手工内容写成标准 import 文件，丢进 dict/imports/，
   之后照常走 pipeline（自动修正 → 抽检 → AI 复核 → 签字发布）。
   写进来的每一条都必须能自证：为什么、食材、做法、频次、禁忌都齐。

   跑法： node tools/seed-library.js
   ========================================================================= */
"use strict";

const fs = require("fs");
const path = require("path");
const store = require("../lib/store");

const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "dict", "imports");

/* 只用手食同源 / 普通食材，不碰药材（黄芪当归那类单独走药材流程） */
const TEAM = "t1";   /* 九种体质速查（团队资料，L3） */

/* ------------------------------------------------------------------ 数据表 */
/* 结构：{ cond, plan } —— cond 只写一次的放 CONDS 里 */
const CONDS = {
  feel_cold: {
    zh: "手脚冰凉、怕冷", en: "Cold hands and feet",
    pattern_zh: "偏阳气不足、末梢循环偏弱", pattern_en: "Tendency to yang deficiency and weak peripheral circulation",
    read_zh: "手脚常年偏凉，多与阳气不足、末梢循环偏弱有关。饮食上优先选温热、好消化的做法，少喝冰饮；如果同时出现明显乏力、怕冷到影响生活，建议查一下甲状腺与血常规。",
    read_en: "Cold hands and feet often relate to yang deficiency and weak peripheral circulation. Favor warm, easy-to-digest food and cut iced drinks; if fatigue is marked or the cold affects daily life, get thyroid and blood tests.",
    keywords: ["手脚冰凉", "怕冷", "冬天手脚冷", "cold hands", "always cold"]
  },
  heat: {
    zh: "熬夜上火、口干口苦", en: "Heat from late nights",
    pattern_zh: "偏熬夜后虚火上浮", pattern_en: "Rising heat after late nights",
    read_zh: "熬夜后口干、口苦、嘴破，多是作息打乱后虚火上浮。饮食上先把水补够、把辛辣和酒减掉，再用偏凉润的食材缓一缓；如果反复口腔溃疡超过两周，建议就医。",
    read_en: "Dry mouth, bitter taste or mouth sores after late nights usually reflect rising heat from disrupted sleep. Rehydrate, cut spicy food and alcohol, then use mildly cooling foods; if mouth ulcers last over two weeks, see a doctor.",
    keywords: ["熬夜上火", "口干口苦", "嘴破", "口腔溃疡", "late night heat"]
  },
  liver_stomach: {
    zh: "一紧张就胃胀、打嗝", en: "Bloating when nervous",
    pattern_zh: "偏肝胃不和、情绪影响消化", pattern_en: "Liver-stomach disharmony; emotions affecting digestion",
    read_zh: "一紧张就胃胀、打嗝、吃不下，多与情绪影响胃肠动力有关。饮食上宜少量、温热、易消化，吃饭时先慢下来；若伴明显体重下降或持续疼痛，需就医排查。",
    read_en: "Bloating, burping or poor appetite when nervous usually reflects emotions affecting gut motility. Eat small, warm, easy meals and slow down at the table; see a doctor if weight drops or pain persists.",
    keywords: ["一紧张就胃胀", "紧张胃胀", "打嗝", "stress bloating", "nervous stomach"]
  },
  liver_fire_mind: {
    zh: "焦虑、想太多、睡不踏实", en: "Anxiety and restless sleep",
    pattern_zh: "偏心神不宁、思虑过度", pattern_en: "Restless spirit from overthinking",
    read_zh: "想太多、躺下停不下来、睡不踏实，多与思虑过度、心神不宁有关。晚餐别吃太晚太饱，睡前用温热的、气味舒缓的饮品替掉咖啡因；若焦虑已经影响工作生活，建议寻求专业帮助。",
    read_en: "Racing thoughts and restless sleep relate to overthinking. Keep dinner light and early and replace caffeine with a warm, gently aromatic drink before bed; seek professional help if anxiety interferes with daily life.",
    keywords: ["焦虑", "想太多", "睡不踏实", "anxiety", "overthinking"]
  },
  liver_fire_heart: {
    zh: "易怒、火气大、严重失眠", en: "Irritability and poor sleep",
    pattern_zh: "偏肝火偏旺、情绪易被点燃", pattern_en: "Liver fire with easily triggered emotions",
    read_zh: "容易发火、口苦、眼睛发红、躺下睡不着，多与肝火偏旺有关。饮食上先减辛辣、酒和油炸，多用清淡偏凉的食材；若烦躁合并心慌、血压升高，建议就医。",
    read_en: "Irritability, bitter taste, red eyes and trouble falling asleep suggest liver fire. Cut spicy food, alcohol and fried food and favor light, mildly cooling dishes; see a doctor if irritability comes with palpitations or high blood pressure.",
    keywords: ["易怒", "火气大", "爱发脾气", "irritable", "short temper"]
  },
  phlegm_damp: {
    zh: "痰湿质：虚胖、身沉", en: "Phlegm-damp: heaviness",
    pattern_zh: "偏痰湿内停、水湿运化不畅", pattern_en: "Phlegm-damp accumulation with poor fluid metabolism",
    read_zh: "身体发沉、容易浮肿、舌苔厚腻、怎么睡都不够，多与痰湿内停有关。饮食上少甜少油、晚餐早一点，多用利水渗湿的食材；若短期内体重明显增加或水肿加重，需就医。",
    read_en: "Heaviness, puffiness, a thick tongue coating and never feeling rested suggest phlegm-damp. Cut sugar and oil, eat dinner earlier and use foods that help fluid metabolism; see a doctor if weight or swelling rises quickly.",
    keywords: ["痰湿", "虚胖", "身沉", "舌苔厚", "phlegm damp"]
  },
  blood_stasis: {
    zh: "血瘀质：面色暗、易淤青", en: "Blood stasis: dull complexion",
    pattern_zh: "偏血行不畅", pattern_en: "Sluggish blood circulation",
    read_zh: "面色偏暗、容易淤青、痛处固定，多与血行不畅有关。饮食上可以多用黑色、深色食材，规律活动比进补更重要；若出现不明原因的淤青增多，建议查血常规。",
    read_en: "A dull complexion, easy bruising and fixed pain suggest sluggish circulation. Favor dark-colored foods, and regular movement matters more than tonics; get a blood count if bruising increases for no clear reason.",
    keywords: ["血瘀", "面色暗", "易淤青", "blood stasis", "easy bruising"]
  },
  general: {
    zh: "日常温和调理", en: "Everyday gentle eating",
    pattern_zh: "没有明确偏向，日常保养", pattern_en: "No strong pattern; everyday maintenance",
    read_zh: "没特别不舒服，只想吃得稳一点。这类最适合从主食和汤水入手：温热、少油、按时吃，比吃什么补品都实在。",
    read_en: "Nothing specific is wrong; you just want to eat more steadily. Start with staple grains and soups: warm, light, on time — more useful than any supplement.",
    keywords: ["日常调理", "养生", "没胃口也说不上", "everyday", "general wellbeing"]
  },
  afternoon_slump: {
    zh: "下午三四点就困", en: "Afternoon slump",
    pattern_zh: "偏气血不足、午后能量接不上", pattern_en: "Mild qi-blood insufficiency with an afternoon dip",
    read_zh: "下午三四点睁不开眼、想找甜的，多与午餐结构（精制主食偏多、蛋白不足）和气血偏弱有关。把午餐的蛋白和蔬菜加一点、主食换成粗粮，再用一小份坚果或温饮垫一下。",
    read_en: "Sleepiness at three or four usually tracks lunch composition (too much refined starch, too little protein) plus mild qi-blood weakness. Add protein and vegetables, switch to whole grains, and use a small warm snack.",
    keywords: ["下午就困", "下午犯困", "午后没精神", "afternoon slump", "sleepy afternoon"]
  },
  constipation: {
    zh: "便秘", en: "Constipation",
    pattern_zh: "偏膳食纤维与水分不足、肠道蠕动偏弱", pattern_en: "Low fibre and fluid intake with sluggish bowels",
    read_zh: "大便干、几天一次、排得费劲，多与纤维和水分不足、久坐少动有关。饮食上先把水和可溶性纤维补够，早饭别省；若伴明显腹痛、便血或体重下降，要及时就医。",
    read_en: "Hard stools and straining usually reflect low fibre, low fluid and too much sitting. Get water and soluble fibre up and never skip breakfast; see a doctor if pain, blood or weight loss appears.",
    keywords: ["便秘", "大便干", "排便费力", "constipation", "hard stools"]
  },
  poor_appetite: {
    zh: "胃口差", en: "Poor appetite",
    pattern_zh: "偏脾胃运化偏弱、闻食不香", pattern_en: "Weak spleen-stomach transformation with little appetite",
    read_zh: "吃不下、吃一点就饱、闻到油味就腻，多与脾胃运化偏弱有关。饮食上先减油减腻、少量多餐，用带香气和微酸的食材把胃口打开；如果持续吃不下、体重明显下降，要就医查因。",
    read_en: "Little appetite, filling up quickly or turning away from rich food usually reflects weak spleen-stomach function. Cut oil, eat smaller portions more often, and use aromatic or slightly sour foods to open the appetite; see a doctor if it persists with weight loss.",
    keywords: ["胃口差", "吃不下", "没胃口", "不想吃饭", "poor appetite"]
  },
  diarrhea: {    zh: "拉肚子、大便稀", en: "Loose stools",
    pattern_zh: "偏脾胃虚弱、受凉或饮食不洁后肠道敏感", pattern_en: "Sensitive gut after cold or upset food",
    read_zh: "偶尔大便偏稀、吃凉的就跑厕所，多与脾胃偏弱、受凉或吃了不合适的东西有关。饮食上先减油、减生冷，用温热好消化的主食把肠胃稳住；如果一天超过三次水样便、伴发热或脱水，必须就医。",
    read_en: "Occasional loose stools, especially after cold food, point to a sensitive gut. Cut oil and cold food and use warm, easily digested staples; see a doctor if there are more than three watery stools a day, fever or dehydration.",
    keywords: ["拉肚子", "大便稀", "腹泻", "diarrhea", "loose stool"]
  }
};

/* 只写真正需要补的：零条证型 / 单条证型 / 全新主题 */
const PLANS = [
  /* ── 易怒、火气大（原来 0 条）── */
  {
    cond: "liver_fire_heart", id: "celery_pear_juice",
    zh: "芹菜雪梨汁", en: "Celery Pear Juice", mood_zh: "最省事 · 不用开火", mood_en: "Quick · no cooking",
    why_zh: "芹菜水分足、气味清，雪梨润口，两样打在一起比单喝果汁更解燥。传统上认为这类偏凉的食材适合火气上来、口苦口干的时候，用来替掉含糖饮料比较合适。",
    why_en: "Celery is watery and fresh, pear is soothing — blended together they cut dryness better than juice alone. Traditionally these cooling foods suit times of irritability with a bitter, dry mouth, and make a good swap for sugary drinks.",
    items: [["celery", "两根（去叶）", "2 stalks, leaves off"], ["pear", "1 个", "1 pear"], ["honey", "1 小勺（可省）", "1 tsp, optional"]],
    steps_zh: ["芹菜洗净切段，雪梨去核切块。", "一起打碎，滤不滤都行。", "凉着喝，小口慢饮。"],
    steps_en: ["Cut the celery into segments and core the pear.", "Blend together; strain or not.", "Drink cool, in small sips."],
    freq_zh: "火气大的那几天，每天 1 杯。", freq_en: "One glass a day during flare-ups.",
    cautions_zh: ["脾胃偏寒、容易拉肚子的人别喝凉的，可换成温着喝。", "若烦躁同时伴心慌、血压升高，请就医，不要只靠饮食。"],
    cautions_en: ["Skip it if you have a cold stomach or loose stools; warm it slightly instead.", "If irritability comes with palpitations or high blood pressure, see a doctor rather than relying on food."],
    sources: [TEAM]
  },
  {
    cond: "liver_fire_heart", id: "mung_lotus_soup",
    zh: "绿豆莲子汤", en: "Mung Bean Lotus Soup", mood_zh: "温和 · 一锅煮好", mood_en: "Gentle · one pot",
    why_zh: "绿豆在传统食养里是最常见的清火食材，莲子带一点收敛的回甘，煮成汤水比冰饮更不伤胃。适合火气大、口苦、脸上冒东西的那几天。",
    why_en: "Mung bean is the most common cooling food in traditional practice, and lotus seed adds a mild astringent sweetness; as a warm soup it is gentler on the stomach than iced drinks. Suits days with irritability, a bitter mouth or breakouts.",
    items: [["mung", "40 克", "40 g"], ["lotus", "15 克（干）", "15 g dried"], ["rock_sugar", "1 小块（可省）", "1 small piece, optional"]],
    steps_zh: ["绿豆和莲子提前泡 1 小时。", "加水煮开后转小火 30 分钟，煮到开花。", "关火前放冰糖，温热着喝。"],
    steps_en: ["Soak the mung beans and lotus seeds for an hour.", "Bring to a boil then simmer 30 minutes until the beans split.", "Add rock sugar at the end and drink warm."],
    freq_zh: "一周 2–3 次，别天天喝。", freq_en: "2–3 times a week, not daily.",
    cautions_zh: ["怕冷、吃凉就腹泻的人要少喝；经期前后先停。", "持续发热、明显口疮两周不好，请就医。"],
    cautions_en: ["Drink less if you feel cold or get loose stools from cold food; pause around your period.", "See a doctor for persistent fever or mouth sores lasting over two weeks."],
    sources: [TEAM]
  },

  /* ── 痰湿质（原来 0 条）── */
  {
    cond: "phlegm_damp", id: "jobtears_adzuki_soup",
    zh: "薏米赤小豆汤", en: "Job's Tears with Adzuki", mood_zh: "经典 · 常备", mood_en: "Classic · make ahead",
    why_zh: "薏米和赤小豆是传统里最常配的一对，煮成清汤不甜不腻，专门对付身体发沉、早上脸肿、舌苔厚这些感觉。",
    why_en: "Job's tears and adzuki bean are the classic pairing: a clear, unsweet soup for heaviness, morning puffiness and a thick tongue coating.",
    items: [["jobtears", "30 克", "30 g"], ["adzuki", "30 克", "30 g"], ["peel", "1 小片", "1 small piece"]],
    steps_zh: ["两样各泡 2 小时（或隔夜）。", "加水 800 毫升，煮开后小火 40 分钟。", "只喝汤水也可以，别加糖。"],
    steps_en: ["Soak both for two hours or overnight.", "Add 800 ml water, boil then simmer 40 minutes.", "The liquid alone is fine; no sugar."],
    freq_zh: "一周 3–4 次，早上或下午当水喝。", freq_en: "3–4 times a week, morning or afternoon.",
    cautions_zh: ["孕期不要喝薏米水；口干、手心热的人也要少喝。", "水肿明显加重、尿量变少，请及时就医查因。"],
    cautions_en: ["Avoid job's tears in pregnancy; use less if you are dry-mouthed or hot in the palms.", "See a doctor promptly for marked swelling or reduced urine output."],
    sources: [TEAM]
  },
  {
    cond: "phlegm_damp", id: "wintermelon_peel_soup",
    zh: "冬瓜陈皮汤", en: "Winter Melon Peel Soup", mood_zh: "清淡 · 晚饭刚好", mood_en: "Light · good for dinner",
    why_zh: "冬瓜本身水分多、味道淡，配一片陈皮提香，喝完不腻也不撑。适合晚上吃多了第二天身体发沉、脸有点肿的时候。",
    why_en: "Winter melon is watery and neutral; one piece of dried tangerine peel lifts the flavour without richness. Good when you feel heavy and puffy after a big dinner.",
    items: [["wintermelon", "300 克", "300 g"], ["peel", "1 小片（泡软）", "1 small piece, soaked"], ["ginger", "2 片", "2 slices"]],
    steps_zh: ["冬瓜带皮切块（皮别削太干净，利水主要靠它）。", "加水和陈皮、姜片煮 20 分钟。", "少盐，连汤带瓜吃掉。"],
    steps_en: ["Cube the melon with the skin on — the skin does most of the work.", "Simmer 20 minutes with peel and ginger.", "Go easy on salt; eat the melon and the broth."],
    freq_zh: "一周 2–3 次，晚饭吃。", freq_en: "2–3 times a week at dinner.",
    cautions_zh: ["脾胃虚寒、容易腹泻的人少吃冬瓜皮。", "若水肿伴气短、夜间憋醒，请立即就医。"],
    cautions_en: ["Use less skin if you have a cold stomach or loose stools.", "See a doctor at once for swelling with breathlessness or waking short of breath."],
    sources: [TEAM]
  },

  /* ── 日常温和调理（原来 0 条）── */
  {
    cond: "general", id: "millet_yam_porridge",
    zh: "小米山药粥", en: "Millet Yam Porridge", mood_zh: "最稳 · 早餐常备", mood_en: "Steady · breakfast staple",
    why_zh: "小米温和、山药黏润，这两样几乎和什么体质都不打架。胃口不好、吃不下硬东西的时候，它是最不容易出错的一碗。",
    why_en: "Millet is mild and yam is softly starchy — they clash with almost no constitution. When appetite is poor or solid food feels too much, this is the hardest bowl to get wrong.",
    items: [["millet", "50 克", "50 g"], ["yam", "100 克", "100 g"], ["dates", "2 颗（去核）", "2 pcs, pitted"]],
    steps_zh: ["小米淘净，山药去皮切小块。", "一起煮 25 分钟，中途搅一搅防溢。", "温热吃，不加糖也行。"],
    steps_en: ["Rinse the millet; peel and cube the yam.", "Simmer together for 25 minutes, stirring to stop it boiling over.", "Eat warm; sugar is unnecessary."],
    freq_zh: "当早餐，一周 3–5 次。", freq_en: "As breakfast, 3–5 times a week.",
    cautions_zh: ["血糖控制的人要控制总量，粥煮太烂升糖更快。", "持续消瘦、长期食欲差，请就医查因。"],
    cautions_en: ["Watch portions if you monitor blood sugar — long-cooked porridge raises it faster.", "See a doctor for ongoing weight loss or long-term poor appetite."],
    sources: [TEAM]
  },
  {
    cond: "general", id: "daikon_shiitake_soup",
    zh: "白萝卜香菇汤", en: "Daikon Mushroom Soup", mood_zh: "清淡 · 解腻", mood_en: "Light · cuts richness",
    why_zh: "白萝卜下气、香菇提鲜，一锅清水就能煮出味道，吃完不觉得堵。吃重口味的第二天想缓一缓，这锅最合适。",
    why_en: "Daikon helps things move, and shiitake gives savoury depth so plain water tastes like something. Ideal the day after a heavy meal.",
    items: [["daikon", "200 克", "200 g"], ["shiitake", "3 朵（干）", "3 dried"], ["ginger", "2 片", "2 slices"]],
    steps_zh: ["香菇泡软留泡水，萝卜切滚刀块。", "连泡水一起煮 25 分钟。", "少盐，趁热喝。"],
    steps_en: ["Soak the mushrooms and keep the water; chunk the daikon.", "Simmer 25 minutes with the soaking water.", "Light salt, serve hot."],
    freq_zh: "一周 2–3 次。", freq_en: "2–3 times a week.",
    cautions_zh: ["正在吃人参类补品的人错开时间喝。", "持续腹胀、排气明显减少，请就医。"],
    cautions_en: ["Space it apart from ginseng-type supplements.", "See a doctor for persistent bloating with much less passing of gas."],
    sources: [TEAM]
  },
  {
    cond: "general", id: "nori_tofu_soup",
    zh: "紫菜豆腐汤", en: "Seaweed Tofu Soup", mood_zh: "5 分钟 · 有汤有蛋白", mood_en: "5 minutes · broth with protein",
    why_zh: "紫菜带海的鲜味，豆腐补一点蛋白，水开后 3 分钟就能出锅。加班回家不想做饭时，比泡面踏实得多。",
    why_en: "Seaweed brings savoury depth and tofu adds protein; three minutes once the water boils. On a late night it beats instant noodles easily.",
    items: [["nori", "一小把", "a small handful"], ["tofu", "150 克", "150 g"], ["egg", "1 个（可省）", "1 egg, optional"]],
    steps_zh: ["水开下豆腐丁煮 2 分钟。", "放紫菜，打入蛋花。", "几滴香油、少许盐即可。"],
    steps_en: ["Boil the cubed tofu for two minutes.", "Add seaweed, then swirl in the beaten egg.", "A few drops of sesame oil and a little salt."],
    freq_zh: "想喝汤的时候，随时。", freq_en: "Whenever you want soup.",
    cautions_zh: ["甲状腺功能异常的人，紫菜量要问医生。", "痛风急性期少喝浓汤。"],
    cautions_en: ["Ask your doctor about seaweed if you have thyroid disease.", "Go easy on rich broth during an acute gout flare."],
    sources: [TEAM]
  },

  /* ── 下午犯困（原来 0 条）── */
  {
    cond: "afternoon_slump", id: "sesame_paste",
    zh: "黑芝麻糊", en: "Black Sesame Paste", mood_zh: "顶饿 · 下午三点", mood_en: "Filling · 3 pm",
    why_zh: "下午想吃甜的时候，一小碗黑芝麻糊比奶茶顶得住：油和纤维一起下肚，血糖上得慢，不容易半小时后又困。",
    why_en: "When the afternoon sweet craving hits, a small bowl of sesame paste holds better than milk tea: fat and fibre together slow the rise, so the dip does not come back in half an hour.",
    items: [["sesame", "30 克（炒香打粉）", "30 g, toasted and ground"], ["rice", "15 克（炒米粉）", "15 g rice flour"], ["rock_sugar", "1 小勺", "1 tsp"]],
    steps_zh: ["黑芝麻粉和炒米粉用温水调开。", "冲入热水搅成糊。", "加一点糖，趁温吃。"],
    steps_en: ["Mix the sesame and rice powder with a little warm water.", "Pour in hot water and stir to a paste.", "Sweeten lightly and eat warm."],
    freq_zh: "下午 3–4 点，一小碗，一周 3 次。", freq_en: "One small bowl at 3–4 pm, three times a week.",
    cautions_zh: ["容易腹泻的人少吃（芝麻油润）。", "体重或血糖需要控制时，糖可以完全不放。"],
    cautions_en: ["Use less if you get loose stools — sesame is lubricating.", "Skip the sugar entirely if you watch weight or blood sugar."],
    sources: [TEAM]
  },
  {
    cond: "afternoon_slump", id: "mulberry_goji_tea",
    zh: "桑椹枸杞茶", en: "Mulberry Goji Tea", mood_zh: "办公室 · 保温杯", mood_en: "Desk · thermos",
    why_zh: "干桑椹带自然的酸甜，配几粒枸杞泡水，比咖啡温和，不会喝完心跳快。适合下午想提神又怕晚上睡不着的人。",
    why_en: "Dried mulberry is naturally tart-sweet; with a few goji berries it lifts you more gently than coffee and will not race your heart. Suits people who need a lift but also need to sleep later.",
    items: [["mulberry", "10 克", "10 g"], ["goji", "10 粒", "10 berries"]],
    steps_zh: ["两样放进保温杯。", "加 80℃ 左右的水，焖 10 分钟。", "喝到一半再续一次水。"],
    steps_en: ["Put both into a thermos.", "Add water around 80°C and steep 10 minutes.", "Refill once when half empty."],
    freq_zh: "工作日每天一杯，下午 4 点前喝完。", freq_en: "One cup each workday, finished before 4 pm.",
    cautions_zh: ["正在服用抗凝药的人，枸杞量先问医生。", "感冒发热期间先停。"],
    cautions_en: ["If you take anticoagulants, ask about goji quantity first.", "Pause during a feverish cold."],
    sources: [TEAM]
  },

  /* ── 手脚冰凉（原来只有 1 条）── */
  {
    cond: "feel_cold", id: "chives_egg",
    zh: "韭菜炒鸡蛋", en: "Chive Scrambled Eggs", mood_zh: "下饭 · 10 分钟", mood_en: "With rice · 10 minutes",
    why_zh: "韭菜在传统食养里属温性，配鸡蛋一起炒，热乎、下饭、有蛋白。手脚凉又不想只喝甜汤的人，这道更实在。",
    why_en: "Chives are considered warming; scrambled with eggs it is hot, savoury and gives protein. For cold hands without wanting another sweet drink, this is more substantial.",
    items: [["chives", "150 克", "150 g"], ["egg", "2 个", "2 eggs"], ["sesame", "少许", "a pinch"]],
    steps_zh: ["韭菜洗净切段，鸡蛋打散。", "热锅快炒鸡蛋盛出。", "下韭菜大火 1 分钟，回锅拌匀。"],
    steps_en: ["Cut the chives; beat the eggs.", "Scramble the eggs quickly and set aside.", "Stir-fry the chives one minute on high, then fold the eggs back in."],
    freq_zh: "一周 2–3 次，当正餐的菜。", freq_en: "2–3 times a week as a main-dish side.",
    cautions_zh: ["口干、长痘、便秘时先别吃（偏温）。", "胃不好的人别空腹吃，容易烧心。"],
    cautions_en: ["Skip it when you are dry-mouthed, breaking out or constipated — it is warming.", "Do not eat it on an empty stomach if you are prone to heartburn."],
    sources: [TEAM]
  },

  /* ── 熬夜上火（原来只有 1 条）── */
  {
    cond: "heat", id: "daikon_honey_drink",
    zh: "白萝卜蜂蜜饮", en: "Daikon Honey Drink", mood_zh: "简单 · 睡前", mood_en: "Simple · before bed",
    why_zh: "熬夜后嗓子干、嘴里发苦，白萝卜煮水带一点辛香，放温后加蜂蜜润喉，比含糖饮料解渴也不刺激。",
    why_en: "After a late night with a dry throat and bitter mouth, daikon water has a mild pungency; cooled and sweetened with honey it soothes the throat without the sting of sugary drinks.",
    items: [["daikon", "150 克", "150 g"], ["honey", "1 小勺", "1 tsp"]],
    steps_zh: ["白萝卜切薄片，加水 400 毫升。", "煮 10 分钟，滤出汤水。", "放到不烫嘴（约 60℃ 以下）再加蜂蜜。"],
    steps_en: ["Slice the daikon thinly and add 400 ml water.", "Simmer 10 minutes and strain.", "Cool below about 60°C before adding honey."],
    freq_zh: "熬夜当晚喝一杯，一周不超过 3 次。", freq_en: "One cup on late nights, no more than three times a week.",
    cautions_zh: ["一岁以内婴儿不能吃蜂蜜。", "血糖控制的人不放蜂蜜；口疮两周不愈请就医。"],
    cautions_en: ["Never give honey to infants under one.", "Skip honey if you monitor blood sugar; see a doctor for mouth sores lasting two weeks."],
    sources: [TEAM]
  },

  /* ── 紧张胃胀（原来只有 1 条）── */
  {
    cond: "liver_stomach", id: "bergamot_peel_tea",
    zh: "佛手陈皮茶", en: "Bergamot Peel Tea", mood_zh: "办公室 · 饭前", mood_en: "Desk · before meals",
    why_zh: "佛手和陈皮都带柑橘类的清香，传统上用来理气、缓解胀闷。压力大、吃饭急的人，饭前半小时喝一杯，比饭后吃消食片温和。",
    why_en: "Bergamot and dried tangerine peel both carry a citrus aroma used traditionally to move qi and ease distension. Half an hour before meals it is gentler than a digestive tablet afterwards.",
    items: [["bergamot", "3 克（干片）", "3 g dried"], ["peel", "1 小片", "1 small piece"]],
    steps_zh: ["两样放进杯子。", "80℃ 水冲泡，焖 5 分钟。", "饭前半小时小口喝完。"],
    steps_en: ["Put both in a cup.", "Steep in 80°C water for five minutes.", "Sip it through, half an hour before eating."],
    freq_zh: "胀得厉害的几天，饭前一杯。", freq_en: "One cup before meals on bad days.",
    cautions_zh: ["口干舌燥、容易上火的人少喝。", "持续胃痛、体重下降、黑便，请立即就医。"],
    cautions_en: ["Use less if you are dry-mouthed or prone to heat.", "See a doctor urgently for persistent stomach pain, weight loss or black stools."],
    sources: [TEAM]
  },

  /* ── 焦虑（原来只有 1 条）── */
  {
    cond: "liver_fire_mind", id: "rose_lily_tea",
    zh: "玫瑰百合饮", en: "Rose and Lily Drink", mood_zh: "睡前 · 气味舒缓", mood_en: "Bedtime · soothing aroma",
    why_zh: "干玫瑰花香气温和，百合润，两样一起泡，睡前喝一小杯，主要是把「躺下还在想事情」这个状态断开一下。",
    why_en: "Dried rose is gently aromatic and lily bulb is moistening; a small cup before bed mainly helps break the loop of thinking in bed.",
    items: [["rose", "4–5 朵", "4–5 buds"], ["lily", "10 克（干）", "10 g dried"], ["rock_sugar", "少许（可省）", "a little, optional"]],
    steps_zh: ["百合先用温水泡 10 分钟。", "和玫瑰一起用 85℃ 水冲泡，焖 6 分钟。", "睡前半小时温着喝完。"],
    steps_en: ["Soak the lily bulb in warm water for ten minutes.", "Steep with the rose buds at 85°C for six minutes.", "Finish it warm about half an hour before bed."],
    freq_zh: "睡不踏实的晚上，一杯。", freq_en: "One cup on restless nights.",
    cautions_zh: ["孕期喝之前先问医生。", "焦虑已经影响工作或睡眠超过两周，请寻求专业帮助。"],
    cautions_en: ["Check with a doctor before using it in pregnancy.", "If anxiety has affected work or sleep for over two weeks, seek professional help."],
    sources: [TEAM]
  },

  /* ── 血瘀质（原来只有 1 条）── */
  {
    cond: "blood_stasis", id: "woodear_dates_soup",
    zh: "黑木耳红枣汤", en: "Wood Ear and Date Soup", mood_zh: "温和 · 常备", mood_en: "Gentle · make ahead",
    why_zh: "黑木耳在传统食养里偏活血，配红枣回甘，煮成甜汤不寒不燥。面色偏暗、容易淤青的人，规律吃比一次吃很多更有意义。",
    why_en: "Wood ear is traditionally used to move blood, and red dates add sweetness, so the soup is neither cold nor harsh. For a dull complexion or easy bruising, regularity matters more than quantity.",
    items: [["woodear", "10 克（干）", "10 g dried"], ["dates", "4 颗（去核）", "4 pcs, pitted"], ["rock_sugar", "少许（可省）", "a little, optional"]],
    steps_zh: ["木耳泡开撕小朵。", "和红枣一起煮 20 分钟。", "喜欢甜的关火前加一点冰糖。"],
    steps_en: ["Soak the wood ear and tear into small pieces.", "Simmer with the dates for 20 minutes.", "Sweeten lightly at the end if you like."],
    freq_zh: "一周 2–3 次。", freq_en: "2–3 times a week.",
    cautions_zh: ["正在服用抗凝药、或经量偏多时先别吃。", "不明原因淤青增多，请查血常规。"],
    cautions_en: ["Avoid it if you take anticoagulants or have heavy periods.", "Get a blood count if bruising increases for no clear reason."],
    sources: [TEAM]
  },

  /* ── 便秘（原来只有 1 条）── */
  {
    cond: "constipation", id: "spinach_tofu_soup",
    zh: "菠菜豆腐汤", en: "Spinach Tofu Soup", mood_zh: "清淡 · 晚饭", mood_en: "Light · dinner",
    why_zh: "菠菜补纤维和水分，豆腐给一点蛋白，做汤比炒菜好入口，晚上吃也不压肚子。便秘的人常常是水没喝够、菜没吃够，这锅两样都占。",
    why_en: "Spinach adds fibre and water, tofu adds a little protein, and as soup it goes down easier than a stir-fry without sitting heavy at night. Constipation usually means too little water and vegetables — this covers both.",
    items: [["spinach", "200 克", "200 g"], ["tofu", "150 克", "150 g"], ["sesame", "少许", "a pinch"]],
    steps_zh: ["菠菜先焯 30 秒去涩，捞出切段。", "水开下豆腐煮 2 分钟，再放菠菜。", "几滴香油、少盐即可。"],
    steps_en: ["Blanch the spinach for 30 seconds, then cut it up.", "Boil the tofu for two minutes, then add the spinach.", "A few drops of sesame oil and a little salt."],
    freq_zh: "一周 3–4 次，晚饭吃。", freq_en: "3–4 times a week at dinner.",
    cautions_zh: ["有草酸钙结石史的人，菠菜要焯水后再吃、别过量。", "便秘伴腹痛、便血或体重下降，请就医。"],
    cautions_en: ["With a history of calcium-oxalate stones, blanch it and keep portions modest.", "See a doctor for constipation with pain, bleeding or weight loss."],
    sources: [TEAM]
  },

  /* ── 腹泻（全新证型，2 条）── */
  {
    cond: "diarrhea", id: "roasted_rice_porridge",
    zh: "焦米粥", en: "Toasted Rice Porridge", mood_zh: "最稳 · 拉肚子时", mood_en: "Steadiest · during loose stools",
    why_zh: "把米干炒到微黄再煮粥，是老一辈最常给的止泻吃法：炒过的米更好消化，汤水补回流失的水分和一点盐分。",
    why_en: "Dry-toasting rice until lightly golden before boiling is the oldest home remedy for loose stools: toasted rice digests more easily, and the broth restores water and a little salt.",
    items: [["rice", "50 克", "50 g"], ["ginger", "1 片", "1 slice"]],
    steps_zh: ["米不放油，小火干炒到微黄出香。", "加水 600 毫升，煮 30 分钟成稀粥。", "少许盐，温热小口吃。"],
    steps_en: ["Toast the rice in a dry pan over low heat until lightly golden.", "Add 600 ml water and simmer 30 minutes into a thin porridge.", "A little salt; eat warm in small amounts."],
    freq_zh: "拉肚子那两天当主食，一天 2–3 次。", freq_en: "As the staple for two days, 2–3 times a day.",
    cautions_zh: ["一天水样便超过 3 次、伴发热或明显口渴乏力，必须就医补液。", "儿童、老人腹泻容易脱水，别只靠饮食。"],
    cautions_en: ["More than three watery stools a day with fever or marked thirst and weakness needs medical rehydration.", "Children and older adults dehydrate fast — do not rely on food alone."],
    sources: [TEAM]
  },
  {
    cond: "diarrhea", id: "yam_lotus_porridge",
    zh: "山药莲子粥", en: "Yam Lotus Porridge", mood_zh: "温和 · 恢复期", mood_en: "Gentle · recovery",
    why_zh: "山药和莲子都偏收敛，煮成软烂的粥，适合拉肚子刚缓过来、还不敢吃硬东西的时候。比白粥多一层营养。",
    why_en: "Yam and lotus seed are mildly astringent; cooked soft into porridge they suit the day after loose stools when solid food still feels risky, with more nutrition than plain rice water.",
    items: [["yam", "100 克", "100 g"], ["lotus", "15 克（干）", "15 g dried"], ["rice", "40 克", "40 g"]],
    steps_zh: ["莲子泡软，山药去皮切块。", "和米一起煮 30 分钟到软烂。", "不加糖，温热吃。"],
    steps_en: ["Soak the lotus seeds; peel and cube the yam.", "Simmer with the rice for 30 minutes until soft.", "No sugar; eat warm."],
    freq_zh: "恢复期一周 3–4 次。", freq_en: "3–4 times a week while recovering.",
    cautions_zh: ["腹胀、排气多时先少吃莲子。", "腹泻超过一周、或大便带黏液血丝，请就医。"],
    cautions_en: ["Go easy on lotus seeds if you are bloated or passing a lot of gas.", "See a doctor for diarrhoea lasting over a week, or with mucus or blood."],
    sources: [TEAM]
  },

  /* ── 胃口差（补到 2 条）── */
  {
    cond: "poor_appetite", id: "peel_hawthorn_drink",
    zh: "陈皮山楂饮", en: "Tangerine Peel Hawthorn Drink", mood_zh: "饭前 · 3 分钟", mood_en: "Before meals · 3 minutes",
    why_zh: "吃不下、闻到饭味就腻的时候，陈皮的清香配上山楂的酸，能让嘴里先有点反应。传统上这类搭配就是用来开胃的，饭前半小时喝几口就够。",
    why_en: "When nothing appeals, the citrus aroma of dried peel plus the tartness of hawthorn wakes the mouth up. Traditionally this pairing opens the appetite; a few sips half an hour before eating is enough.",
    items: [["peel", "1 小片", "1 small piece"], ["hawthorn", "3–4 片（干）", "3–4 dried slices"], ["rock_sugar", "少许（可省）", "a little, optional"]],
    steps_zh: ["陈皮和山楂片冲洗一下。", "80℃ 水冲泡，焖 6 分钟。", "饭前半小时小口喝完。"],
    steps_en: ["Rinse the peel and hawthorn slices.", "Steep in 80°C water for six minutes.", "Sip it through half an hour before a meal."],
    freq_zh: "没胃口的几天，饭前一杯。", freq_en: "One cup before meals on low-appetite days.",
    cautions_zh: ["胃酸多、烧心的人别空腹喝；孕期不用山楂。", "持续吃不下、体重明显下降，请就医查因。"],
    cautions_en: ["Avoid it on an empty stomach if you get heartburn or excess acid; skip hawthorn in pregnancy.", "See a doctor for ongoing poor appetite with weight loss."],
    sources: [TEAM]
  }
];

/* ------------------------------------------------------------------ 生成 */
(function main() {
  const conditionsById = {};
  const order = [];

  PLANS.forEach((p) => {
    const cid = p.cond;
    if (!conditionsById[cid]) {
      const meta = CONDS[cid];
      if (!meta) throw new Error("缺少证型定义：" + cid);
      conditionsById[cid] = Object.assign({ id: cid, directions: [] }, meta);
      order.push(cid);
    }
    conditionsById[cid].directions.push({
      id: p.id,
      title_zh: p.zh, title_en: p.en,
      mood_zh: p.mood_zh, mood_en: p.mood_en,
      why_zh: p.why_zh, why_en: p.why_en,
      freq_zh: p.freq_zh, freq_en: p.freq_en,
      steps_zh: p.steps_zh, steps_en: p.steps_en,
      cautions_zh: p.cautions_zh, cautions_en: p.cautions_en,
      items: p.items.map((x) => ({ id: x[0], q: x[2], q_zh: x[1] })),
      sources: p.sources
    });
  });

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const file = path.join(OUT_DIR, "manual-library-" + stamp + ".json");
  const doc = {
    _type: "import-candidate",
    _source: "manual-library",
    imported_at: new Date().toISOString(),
    imported_by: "团队手工补库（seed-library）",
    topic: "手工补充：" + order.length + " 个证型 " + PLANS.length + " 条方案",
    status: "pending_audit",
    note: "手工编写，非 AI 抽取。仍要过六项抽检与 AI 复核，再签字发布。",
    payload: { conditions: order.map((id) => conditionsById[id]), ingredients: {}, sources: {} }
  };

  store.writeJson(file, doc);

  console.log("");
  console.log("  知味 · 手工补库");
  console.log("");
  console.log("  证型 " + order.length + " 个 / 方案 " + PLANS.length + " 条");
  order.forEach((id) => {
    const c = conditionsById[id];
    console.log("    " + c.zh + "（" + c.directions.length + "）" + "：" + c.directions.map((d) => d.title_zh).join("、"));
  });
  console.log("");
  console.log("  已写入：" + path.relative(ROOT, file));
  console.log("  下一步：node tools/pipeline.js --by \"你的名字\"");
  console.log("");
})();
