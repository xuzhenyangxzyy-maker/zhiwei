/* =========================================================================
   知味 ZhiWei · 转化层词典（lifeword → 体质/证型）
   ------------------------------------------------------------------
   为什么这一层是产品核心：
     中医的词是「手足心热、五心烦热、面色晦暗」，用户说的是「手脚心发烫、
     脸色暗、整天没精神」。中间缺一层翻译——没有这层，用户说的再准也搜不到。

   为什么不做成大模型实时判断：
     这一层必须**可解释、可审计、可复现**。用户要能看见「你说的是 A，我理解
     成 B」；审核员要能逐条查「A→B 这个映射对不对」。模型做不到这两点。

   字段：
     p  说法（正则源串，用 | 分隔同义说法）
     to 目标证型 id
     w  权重：越具体越高。泛词（累、没劲）给低分，避免抢占一切
     why 一句话解释「为什么这么理解」，直接显示给用户

   改这里不用改代码，前端会自动加载。
   ========================================================================= */
window.ZW_LEXICON = {
  version: "2026-12-01",
  note: "口语/状态说法 → 体质或证型。每条都可被人工审：p 是用户可能怎么说，to 是我们怎么理解，why 是给用户的解释。",
  terms: [
    /* ───── 没有病、只想调理（这一层是「养生」入口，不是「看病」入口） ───── */
    { p: "没什么不舒服|没不舒服|没生病|没病|身体还行|身体还可以|状态不错", to: "balanced", w: 6, why: "没有明显不适，属于平和质，重点是维持而不是纠正" },
    { p: "想调|调一调|调理一下|调理身体|调理|调养|想调理|养身体|养一养|养好|把身体养好", to: "general", w: 7, why: "没有具体不适、只想把身体养好，走日常温和调理的方向" },
    { p: "日常保养|保养身体|养生|提前预防|预防为主|吃得健康|健康饮食|吃得好一点", to: "general", w: 7, why: "日常保养类需求，选温和、长期吃不腻的方向比进补更合适" },

    /* ───── 气虚方向：最典型的「说不清病但撑不住」 ───── */
    { p: "一动就出汗|出虚汗|虚汗|容易出汗", to: "qi_deficiency", w: 7, why: "稍动就出汗、出虚汗，传统上归到气虚不固表" },
    { p: "爬.{0,3}楼.{0,3}喘|上楼就喘|走两步就喘|气短", to: "qi_deficiency", w: 7, why: "稍一用力就气短，是气虚最典型的表现" },
    { p: "说话.{0,4}(没|没有).{0,2}力|声音小|说话都累", to: "qi_deficiency", w: 7, why: "说话没力气、声音提不起，传统上看作气虚" },
    { p: "容易感冒|老感冒|一累就病|恢复得慢", to: "qi_deficiency", w: 6, why: "容易反复受凉、病了恢复慢，多与气虚有关" },
    { p: "早上起不来|睡醒了还是累|睡多久都不够", to: "qi_deficiency", w: 5, why: "睡够了仍然起不来、醒了还是累，是气虚的常见描述" },
    { p: "每天都很累|总是很累|浑身没劲|提不起劲|没精神", to: "qi_deficiency", w: 5, why: "持续没劲、提不起精神，先按气虚方向调" },

    /* ───── 阳虚方向：怕冷 ───── */
    { p: "穿得比别人多|比别人怕冷|怕风|一冷就难受", to: "yang_deficiency", w: 7, why: "明显比周围人怕冷、怕风，是阳虚的典型感受" },
    { p: "手脚.{0,2}(冰|凉|冷)", to: "yang_deficiency", w: 5, why: "手脚常年偏凉，传统上属阳气不足" },
    { p: "爱睡觉|老想睡|睡不醒", to: "yang_deficiency", w: 4, why: "总想睡、睡不醒，常见于阳虚偏重的人" },

    /* ───── 阴虚方向：干与热 ───── */
    { p: "手脚心.{0,2}(烫|热|发热)|手心脚心热", to: "yin_deficiency", w: 7, why: "手心脚心发烫，中医叫「五心烦热」，是阴虚的典型" },
    { p: "盗汗|晚上.{0,4}出汗|睡着出汗", to: "yin_deficiency", w: 7, why: "睡着后出汗（盗汗）多与阴虚有关" },
    { p: "口干.{0,4}(想喝水|老想喝|总想喝)|老想喝水", to: "yin_deficiency", w: 5, why: "总觉得口干、老想喝水，是阴液不足的常见表现" },
    { p: "潮热|烘热|一阵阵发热|更年期", to: "yin_deficiency", w: 6, why: "一阵阵烘热、潮热，传统上从阴虚方向调" },

    /* ───── 痰湿方向：沉、粘、胖 ───── */
    { p: "大便.{0,3}(粘|黏)|粘马桶|黏马桶", to: "phlegm_damp", w: 7, why: "大便粘马桶冲不干净，是痰湿最直白的一个信号" },
    { p: "身体.{0,2}沉|发沉|身子重|懒得动", to: "phlegm_damp", w: 6, why: "身体发沉、懒得动，多与痰湿内停有关" },
    { p: "怎么睡都不够|睡不够|越睡越累", to: "phlegm_damp", w: 5, why: "越睡越累、睡不够，常见于痰湿偏重" },
    { p: "喝水都胖|虚胖|容易胖|赘肉", to: "phlegm_damp", w: 6, why: "容易发胖、虚胖松软，传统上看作痰湿" },
    { p: "舌苔.{0,3}(厚|腻)", to: "phlegm_damp", w: 5, why: "舌苔厚腻是痰湿的常见外在表现" },

    /* ───── 湿热方向 ───── */
    { p: "长痘|冒痘|痘痘", to: "damp_heat", w: 6, why: "反复长痘、冒痘，多从湿热方向看" },
    { p: "口苦|嘴里发苦|口气重", to: "damp_heat", w: 5, why: "口苦、口气重，常见于湿热偏盛" },
    { p: "脸.{0,2}油|头发油|爱出油", to: "damp_heat", w: 5, why: "脸和头发容易出油，是湿热的常见表现" },

    /* ───── 血瘀方向 ───── */
    { p: "容易.{0,2}(瘀青|淤青)|青一块紫一块|磕一下就青", to: "blood_stasis", w: 7, why: "轻微磕碰就淤青，传统上看作血行不畅" },
    { p: "脸色.{0,2}(暗|灰)|嘴唇.{0,2}(暗|紫)|长斑", to: "blood_stasis", w: 6, why: "面色晦暗、唇色偏暗，多与血瘀有关" },
    { p: "痛经.{0,6}血块|有血块", to: "blood_stasis", w: 6, why: "痛经伴血块，传统上从血瘀方向看" },

    /* ───── 气郁方向 ───── */
    { p: "总想叹气|老叹气|叹气", to: "qi_stagnation", w: 6, why: "总想叹气（善太息）是气郁的典型表现" },
    { p: "胸口.{0,3}(堵|闷)|喘不上气|喉咙.{0,3}堵", to: "qi_stagnation", w: 6, why: "胸口堵闷、喉咙像有东西，多与气机不畅有关" },
    { p: "容易紧张|一紧张|压力大|爱生气|憋屈", to: "qi_stagnation", w: 5, why: "情绪紧绷、容易憋着，先按气郁方向调" },

    /* ───── 特禀方向：过敏 ───── */
    { p: "皮肤.{0,2}(痒|干痒)|身上痒", to: "special_constitution", w: 6, why: "换季皮肤干痒，常见于特禀（过敏）体质" },
    { p: "鼻子痒|打喷嚏|换季.{0,4}(过敏|痒|喷嚏)", to: "special_constitution", w: 6, why: "打喷嚏、鼻子痒，多与过敏体质有关" },
    { p: "过敏", to: "special_constitution", w: 5, why: "容易被忽略的过敏反应，先按特禀方向调" },

    /* ───── 具体不适（不是体质，但有明确方向） ───── */
    { p: "感冒|着凉|受凉|吹风|风寒|冻着", to: "cold", w: 7, why: "受凉后不舒服，先按温散寒邪的方向" },
    { p: "肚子胀|腹胀|吃撑|消化不好|不消化", to: "stomach", w: 7, why: "吃凉的、吃多了就胀，先按脾胃虚寒方向" },
    { p: "溃疡|嘴烂|口疮|嘴里长泡", to: "mouth_ulcers", w: 8, why: "嘴里反复长溃疡，多与内热有关" },
    { p: "拉不出|大便干|排便费劲", to: "constipation", w: 8, why: "大便干、排得费劲，先从纤维和水分方向调" },
    { p: "拉肚子|大便稀|稀便|跑厕所", to: "diarrhea", w: 8, why: "大便偏稀、吃凉就拉，先按脾胃偏弱方向" },
    { p: "咳嗽|咳痰|有痰", to: "cough_with_phlegm", w: 7, why: "咳嗽带痰，先按化痰方向调" },
    { p: "吃不下|没胃口|不想吃|没食欲", to: "poor_appetite", w: 7, why: "吃不下、没食欲，先按开胃方向调" },
    { p: "睡不着|夜里总醒|夜里醒|入睡难", to: "sleep", w: 7, why: "入睡难、夜里总醒，先按安神方向调" },
    { p: "没劲|乏力|浑身没力", to: "fatigue", w: 4, why: "明显乏力，先按补气方向调" },
    { p: "痛经|姨妈痛|例假痛", to: "period", w: 7, why: "经期小腹凉痛，先按温经方向调" },
    { p: "想吃甜|注意力不集中|脑子转不动|下午顶不住|下午就撑不住|下午就困", to: "afternoon_slump", w: 6, why: "下午集中不了、想吃甜的，多与午餐结构和气血偏弱有关" },
    { p: "掉头发|脱发", to: "liver_blood", w: 4, why: "掉头发常与肝血不足同提到" },
    { p: "眼干|眼睛干|看屏幕.{0,3}(晕|累)", to: "liver_blood", w: 5, why: "眼睛干涩、看屏幕就累，传统上从肝血方向调" },
    /* ═══════════════════════════════════════════════════════════
       英文口语层（p_en）：同一批证型，换英文说法。
       为什么不单建英文库：方案数据本身就有完整英文（why_en/steps_en/
       cautions_en），缺的只是「英文怎么问」这一层。所以这里只补问法。
       ═══════════════════════════════════════════════════════════ */

    /* 气虚：英文里最常说的 "wiped out / no energy" */
    { p: "", p_en: "exhausted|no energy|wiped out|always tired|run down|drained", to: "qi_deficiency", w: 5,
      why: "持续没劲、提不起精神，先按气虚方向调",
      why_en: "Ongoing low energy usually points to a qi-deficiency pattern" },
    { p: "", p_en: "breathless|short of breath|out of breath|two flights of stairs", to: "qi_deficiency", w: 7,
      why: "稍一用力就气短，是气虚最典型的表现",
      why_en: "Getting winded with little effort is the classic sign of qi deficiency" },
    { p: "", p_en: "sweat easily|sweat as soon as|break a sweat easily|night sweats?", to: "qi_deficiency", w: 6,
      why: "稍动就出汗，传统上归到气虚不固表",
      why_en: "Sweating at the slightest effort is traditionally read as qi not holding the surface" },
    { p: "", p_en: "catch colds easily|get sick easily|slow to recover", to: "qi_deficiency", w: 6,
      why: "容易反复受凉、病了恢复慢，多与气虚有关",
      why_en: "Falling sick easily and recovering slowly often tracks qi deficiency" },
    { p: "", p_en: "can't get up in the morning|wake up still tired|never feel rested", to: "qi_deficiency", w: 5,
      why: "睡够了仍然起不来、醒了还是累，是气虚的常见描述",
      why_en: "Waking up tired despite enough sleep is a common qi-deficiency description" },

    /* 阳虚：怕冷 */
    { p: "", p_en: "always cold|feel cold all the time|hands and feet (are )?(freezing|cold|icy)", to: "yang_deficiency", w: 6,
      why: "手脚常年偏凉，传统上属阳气不足",
      why_en: "Chronically cold hands and feet point to insufficient yang" },
    { p: "", p_en: "wear more layers than everyone|more sensitive to cold|hate the cold", to: "yang_deficiency", w: 7,
      why: "明显比周围人怕冷、怕风，是阳虚的典型感受",
      why_en: "Needing more layers than everyone around you is typical of yang deficiency" },

    /* 阴虚：干、热 */
    { p: "", p_en: "hot palms|hot soles|burning hands|hot hands and feet|five palms hot", to: "yin_deficiency", w: 7,
      why: "手心脚心发烫，中医叫「五心烦热」，是阴虚的典型",
      why_en: "Burning palms and soles — 'five-palm heat' — is the classic yin-deficiency sign" },
    { p: "", p_en: "night sweats|sweat while sleeping|wake up sweating", to: "yin_deficiency", w: 7,
      why: "睡着后出汗（盗汗）多与阴虚有关",
      why_en: "Sweating during sleep (night sweats) is usually linked to yin deficiency" },
    { p: "", p_en: "dry mouth|always thirsty|thirsty all the time|dry throat", to: "yin_deficiency", w: 5,
      why: "总觉得口干、老想喝水，是阴液不足的常见表现",
      why_en: "Constant dry mouth and thirst suggest insufficient yin fluids" },

    /* 痰湿：沉、粘、胖 */
    { p: "", p_en: "sticky stools?|stools? (are )?sticky|greasy stools?|clings? to the bowl|stools? stick", to: "phlegm_damp", w: 7,
      why: "大便偏稀、粘马桶，先按脾胃偏弱、湿重方向看",
      why_en: "Loose or sticky stools are read as weak digestion with dampness" },
    { p: "", p_en: "feel heavy|heavy body|sluggish|lethargic|no motivation to move", to: "phlegm_damp", w: 6,
      why: "身体发沉、懒得动，多与痰湿内停有关",
      why_en: "A heavy, sluggish body is commonly linked to phlegm-damp" },
    { p: "", p_en: "bloated after eating|puffy|water retention|swollen|gain weight easily", to: "phlegm_damp", w: 5,
      why: "容易浮肿、喝水都胖，传统上看作痰湿",
      why_en: "Puffiness and easy weight gain are traditionally seen as phlegm-damp" },
    { p: "", p_en: "thick tongue coating|coated tongue", to: "phlegm_damp", w: 5,
      why: "舌苔厚腻是痰湿的常见外在表现",
      why_en: "A thick tongue coating is a common outward sign of phlegm-damp" },

    /* 湿热 */
    { p: "", p_en: "break out|breaking out|acne|pimples|zits", to: "damp_heat", w: 6,
      why: "反复长痘、冒痘，多从湿热方向看",
      why_en: "Recurring breakouts are usually approached as damp-heat" },
    { p: "", p_en: "bitter taste|bitter mouth|bad breath", to: "damp_heat", w: 5,
      why: "口苦、口气重，常见于湿热偏盛",
      why_en: "A bitter taste or bad breath often accompanies damp-heat" },
    { p: "", p_en: "oily face|greasy hair|get oily easily", to: "damp_heat", w: 5,
      why: "脸和头发容易出油，是湿热的常见表现",
      why_en: "Oily skin and hair are typical of damp-heat" },

    /* 血瘀 */
    { p: "", p_en: "bruise easily|bruising easily|bruise at the slightest bump", to: "blood_stasis", w: 7,
      why: "轻微磕碰就淤青，传统上看作血行不畅",
      why_en: "Bruising from the slightest knock suggests sluggish blood movement" },
    { p: "", p_en: "dull complexion|sallow skin|dark lips|dark spots", to: "blood_stasis", w: 6,
      why: "面色晦暗、唇色偏暗，多与血瘀有关",
      why_en: "A dull complexion or dark lips are commonly linked to blood stasis" },
    { p: "", p_en: "period pain with clots|cramps with clots", to: "blood_stasis", w: 6,
      why: "痛经伴血块，传统上从血瘀方向看",
      why_en: "Period pain with clots is traditionally read as blood stasis" },

    /* 气郁 */
    { p: "", p_en: "keep sighing|sigh a lot|heavy sighing", to: "qi_stagnation", w: 6,
      why: "总想叹气（善太息）是气郁的典型表现",
      why_en: "Sighing frequently is the classic outward sign of qi stagnation" },
    { p: "", p_en: "tight chest|chest feels tight|lump in throat|lump in my throat", to: "qi_stagnation", w: 6,
      why: "胸口堵闷、喉咙像有东西，多与气机不畅有关",
      why_en: "A tight chest or a 'lump in the throat' suggests stagnant qi" },
    { p: "", p_en: "stressed|stress|anxious|anxiety|on edge|wound up", to: "qi_stagnation", w: 4,
      why: "情绪紧绷、容易憋着，先按气郁方向调",
      why_en: "Being wound up or holding things in points toward qi stagnation" },

    /* 特禀：过敏 */
    { p: "", p_en: "itchy skin|skin gets itchy|dry itchy skin|rash", to: "special_constitution", w: 6,
      why: "换季皮肤干痒，常见于特禀（过敏）体质",
      why_en: "Seasonal itchy skin is common in allergy-prone (special) constitution" },
    { p: "", p_en: "sneezing|sneeze a lot|itchy nose|seasonal allergy|hay fever", to: "special_constitution", w: 6,
      why: "打喷嚏、鼻子痒，多与过敏体质有关",
      why_en: "Sneezing and an itchy nose point to an allergy-prone constitution" },

    /* 具体不适 */
    { p: "", p_en: "caught a cold|got a chill|feeling cold and shivery", to: "cold", w: 7,
      why: "受凉后不舒服，先按温散寒邪的方向",
      why_en: "Feeling chilled after exposure — warm and disperse first" },
    { p: "", p_en: "bloated|bloating|too full|indigestion|heavy after eating", to: "stomach", w: 6,
      why: "吃凉的、吃多了就胀，先按脾胃虚寒方向",
      why_en: "Bloating after cold food or big meals points to a cold-weak stomach" },
    { p: "", p_en: "mouth ulcer|mouth ulcers|canker sore|sore in my mouth", to: "mouth_ulcers", w: 8,
      why: "嘴里反复长溃疡，多与内热有关",
      why_en: "Recurring mouth ulcers are usually read as internal heat" },
    { p: "", p_en: "constipated|constipation|hard stools|can't poop|strain to go", to: "constipation", w: 8,
      why: "大便干、排得费劲，先从纤维和水分方向调",
      why_en: "Hard stools and straining — start with fibre and fluids" },
    { p: "", p_en: "diarrh(o)?ea|loose stools?|stools? (are |is )?loose|watery stools?|runny stools?|stomach (is )?upset|run to the bathroom", to: "diarrhea", w: 8,
      why: "大便偏稀、吃凉就拉，先按脾胃偏弱方向",
      why_en: "Loose stools, especially after cold food, point to a weak stomach-spleen" },
    { p: "", p_en: "cough|coughing|phlegm|mucus", to: "cough_with_phlegm", w: 7,
      why: "咳嗽带痰，先按化痰方向调",
      why_en: "A cough with phlegm — work on transforming phlegm" },
    { p: "", p_en: "no appetite|don't feel like eating|not hungry at all", to: "poor_appetite", w: 7,
      why: "吃不下、没食欲，先按开胃方向调",
      why_en: "No appetite — start by opening the appetite" },
    { p: "", p_en: "can't sleep|insomnia|trouble falling asleep|wake up at night|mind keeps racing", to: "sleep", w: 7,
      why: "入睡难、夜里总醒，先按安神方向调",
      why_en: "Hard to fall asleep or waking at night — calm the spirit first" },
    { p: "", p_en: "period cramps|period pain|cramps|menstrual pain", to: "period", w: 7,
      why: "经期小腹凉痛，先按温经方向调",
      why_en: "Cramping with a cold lower belly — warm the channels" },
    { p: "", p_en: "afternoon slump|sleepy in the afternoon|crash at 3pm|need sugar in the afternoon", to: "afternoon_slump", w: 6,
      why: "下午集中不了、想吃甜的，多与午餐结构和气血偏弱有关",
      why_en: "An afternoon crash often follows lunch composition and mild qi-blood weakness" },
    { p: "", p_en: "hair falling out|hair loss|losing hair", to: "liver_blood", w: 4,
      why: "掉头发常与肝血不足同提到",
      why_en: "Hair loss is often discussed alongside insufficient liver blood" },
    { p: "", p_en: "dry eyes|eyes feel dry|screen makes my eyes tired", to: "liver_blood", w: 5,
      why: "眼睛干涩、看屏幕就累，传统上从肝血方向调",
      why_en: "Dry, screen-tired eyes are traditionally addressed through liver blood" },

    /* 养生：只想吃好一点 */
    { p: "", p_en: "nothing is really wrong|just want to eat better|want to eat healthier|general wellbeing|stay healthy|prevent", to: "general", w: 7,
      why: "日常保养类需求，选温和、长期吃不腻的方向比进补更合适",
      why_en: "For everyday maintenance, gentle and repeatable beats tonics" },    { p: "", p_en: "bloated (when|if|whenever) (i'?m )?(stressed|nervous|anxious)|nervous stomach|stress(ed)? (makes|and) my stomach|stomach (bloats|acts up) (when|under) stress|bloating when (i'?m )?(stressed|nervous)", to: "liver_stomach", w: 12,
      why: "一紧张就胃胀、打嗝，多与情绪影响胃肠动力有关",
      why_en: "Bloating triggered by stress usually means emotions are affecting gut motility" },  ]
};
