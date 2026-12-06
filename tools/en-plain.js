/* =========================================================================
   知味 ZhiWei · 英文「说人话」映射（en-plain）
   ------------------------------------------------------------------
   问题：英文界面上的证型名原来是 `Qi-deficient: easily tired, sweats easily`
        —— 术语在前。外国人看到 qi / yang / damp 直接卡住；中文评委又需要
        看到术语，否则不知道是什么体系。

   做法：名字改成「先说人话，括号里放术语」：
        Always tired, easily out of breath (qi deficiency)

   为什么放在编译期：这一层只影响**对外展示**，不改数据字典本身。
        字典里仍保留原始英文名，审计记录不会被打乱。

   用法：build-web-data.js 编译时按 id 覆盖 en / pattern_en。
   ========================================================================= */
"use strict";

/* id → { en, pattern_en } */
module.exports = {
  /* ── 九种体质 ── */
  balanced: {
    en: "Feeling fine — keep it steady",
    pattern_en: "No strong imbalance; the goal is maintenance, not correction"
  },
  qi_deficiency: {
    en: "Always tired, out of breath easily (qi deficiency)",
    pattern_en: "Low energy: tired on waking, winded with little effort, sweats easily"
  },
  yang_deficiency: {
    en: "Always cold, low energy (yang deficiency)",
    pattern_en: "Runs cold: hands and feet cold, needs more layers than everyone"
  },
  yin_deficiency: {
    en: "Hot palms, night sweats, dry mouth (yin deficiency)",
    pattern_en: "Runs dry and hot: burning palms and soles, night sweats, thirsty"
  },
  phlegm_damp: {
    en: "Puffy, heavy, sluggish (phlegm-damp)",
    pattern_en: "Feels heavy and puffy: thick tongue coating, stools that cling, low drive"
  },
  damp_heat: {
    en: "Breakouts, bitter taste, oily skin (damp-heat)",
    pattern_en: "Runs hot and sticky: breakouts, bitter mouth, oily skin, heavy stools"
  },
  blood_stasis: {
    en: "Dull complexion, bruises easily (blood stasis)",
    pattern_en: "Blood moves slowly: dark lips or complexion, easy bruising, fixed pain"
  },
  qi_stagnation: {
    en: "Sighing a lot, tight chest, lump in throat (qi stagnation)",
    pattern_en: "Tension held in the body: sighing, tight chest, throat feels blocked"
  },
  special_constitution: {
    en: "Reacts to seasons: itchy skin, sneezing (allergy-prone)",
    pattern_en: "Over-reactive to environment: itching, sneezing, seasonal flare-ups"
  },

  /* ── 具体不适 ── */
  cold: { en: "Cold hands and feet", pattern_en: "Runs cold, especially hands, feet and lower belly" },
  stomach: { en: "Bloating after cold food or drinks", pattern_en: "Stomach feels cold and swells up after cold food" },
  heat: { en: "Late nights: dry mouth, breakouts, bitter taste", pattern_en: "Heat builds up after late nights and rich food" },
  damp: { en: "Heavy and puffy: water retention", pattern_en: "Fluids sit still: puffiness, heaviness, sluggishness" },
  sleep: { en: "Hard to sleep, wake up often", pattern_en: "Sleep is light or broken; mind will not switch off" },
  fatigue: { en: "Constant tiredness, weak voice", pattern_en: "Low stamina: tired all day, quiet voice, little strength" },
  period: { en: "Period cramps with a cold lower belly", pattern_en: "Cramping relieved by warmth; lower belly feels cold" },
  liver_qi: { en: "Sighing a lot, tight chest", pattern_en: "Emotions held in: sighing, chest tightness, low mood" },
  liver_stomach: { en: "Bloating whenever you are stressed", pattern_en: "Stress goes straight to the stomach" },
  liver_blood: { en: "Dry eyes, blurry vision, dizziness", pattern_en: "Eyes and head run dry: screen strain, dizziness, hair loss" },
  liver_fire_mind: { en: "Anxious, overthinking, restless sleep", pattern_en: "Mind will not settle; sleep is shallow" },
  liver_fire_heart: { en: "Short fuse, bad insomnia", pattern_en: "Irritable and hot: quick temper, bitter mouth, no sleep" },

  /* ── 后来补进来的 ── */
  constipation: { en: "Constipation: hard stools, straining", pattern_en: "Too little fibre and fluid; bowels move slowly" },
  cough_with_phlegm: { en: "Cough with phlegm", pattern_en: "Cough that brings up phlegm" },
  poor_appetite: { en: "No appetite, full after a few bites", pattern_en: "Digestion is weak; food does not appeal" },
  mouth_ulcers: { en: "Recurring mouth ulcers", pattern_en: "Sores in the mouth that keep coming back" },
  afternoon_slump: { en: "Afternoon crash around 3–4 pm", pattern_en: "Energy dips after lunch; cravings for something sweet" },
  diarrhea: { en: "Loose stools, especially after cold food", pattern_en: "Digestion is easily upset; stools loose or urgent" },
  difficulty_falling_asleep_at_nig: { en: "Cannot fall asleep at night", pattern_en: "Lying awake; sleep comes late and is shallow" },
  general: { en: "Gentle everyday eating", pattern_en: "Nothing specific — just eat steadily and warmly" }
};

/* ── 方案的英文「为什么」：把 qi / damp / tonify 这类词加一句人话解释 ──
   原则：术语不是不能用，而是必须紧跟一句「它到底指什么」。 */
module.exports.plans = {
  lamb_soup: {
    why_en: "In traditional food therapy lamb is warming, so it is cooked with ginger to push out the chill and with dong quai (danggui, a blood-nourishing root) plus red dates for sweetness — a standard winter pot in northern China. The idea is simply to warm the body with a hot meal; some people report feeling warmer after eating it."
  },
  astragalus_chicken: {
    why_en: "Astragalus is traditionally used to build qi (qi = the body's usable energy), chicken adds protein and red dates add flavour. One pot lasting three days is cheaper and easier than takeout, and some people report staying full for longer."
  },
  rose_peel_tea: {
    why_en: "Rose aroma is traditionally used to loosen stuck qi (the feeling of everything being held tight); dried tangerine peel does the same for the chest and belly. Neither is a tonic — the point is to get things moving again."
  },
  bergamot_malt: {
    why_en: "Finger citron and toasted malt are both used to move qi (relieve that stuck, swollen feeling) and help digestion — for post-meal fullness, burping, or feeling stuffed after a small meal."
  },
  peel_poria_porridge: {
    why_en: "Tangerine peel loosens what feels stuck, poria (a mild edible fungus used in Chinese cooking) helps drain retained fluid, and rice turns it into an actual meal — the household answer to after-dinner bloating and stress-related loose stools."
  },
  bergamot_peel_tea: {
    why_en: "Bergamot and dried tangerine peel both carry a citrus aroma traditionally used to relieve that tight, swollen feeling after eating. Half an hour before a meal it is gentler than a digestive tablet afterwards."
  },
  lily_rose_lotus: {
    why_en: "Lily bulb moistens, lotus seed settles, and rose loosens that held-tight feeling — the logic is 'breathe out first, then sleep', for a mind that will not stop."
  },
  five_grain_porridge: {
    why_en: "Japonica rice, millet and oats together give a richer texture, and yam makes it smoother. Everyday eating does not need to be fancy — regular and balanced beats any 'tonic'."
  },
  astragalus_codonopsis_porridge: {
    why_en: "Astragalus and codonopsis are a classic pairing traditionally used to build qi (usable energy), with red dates for flavour. It is meant as a proper breakfast, not as medicine."
  },
  kumquat_peel_water: {
    why_en: "Citrus aroma is the most direct, and sweet-sour is easier to keep up than bitter tea. Simmering kumquats whole, peel included, works best on that stuck, tight feeling in the chest."
  },
  garland_tofu_soup: {
    why_en: "Garland chrysanthemum has a distinctive aroma and is traditionally said to calm that wound-up feeling; tofu brings protein. An effortless dinner."
  },
  cough_with_phlegm_d1: {
    why_en: "Tangerine peel adds a light aroma, and short-grain rice makes a soft, mild porridge that is easy to get down when a cough is bringing up phlegm."
  },
  cough_with_phlegm_d2: {
    why_en: "Pear is juicy and mildly sweet; steamed soft with a little honey it makes an easy snack when the throat feels raw from coughing."
  }
};
/* ── 少数解释里的中医专名（liver blood / heart-spleen）换成能感知的描述 ── */
const READS = {
  fatigue: "What we hear is: my battery never fills. Tired even after sleeping, winded after two flights of stairs, a quiet voice. The lever is not a tonic — it is enough protein, enough slow carbs, and sleep at a regular hour.",
  liver_qi: "Sighing, a tight chest, a full feeling under the ribs — the sense of everything being held too tight. It gets worse under pressure and eases after a walk. Food helps only as a habit: warm, light meals, eaten slowly.",
  liver_stomach: "One stressful meeting and the stomach balloons; one rush and you are running to the toilet. That is stress going straight to the gut. Eat smaller, warmer, slower — and do not eat while still wound up.",
  liver_blood: "Dry eyes, blurry vision after screen time, dizziness on standing, brittle nails, hair shedding. Traditionally grouped as needing more 'blood-building' foods — in practice: iron-rich food, protein, dark greens, and less screen time at night.",
  qi_stagnation: "Pessimistic, tense, sleeping badly, a feeling of something stuck in the throat. Everything is wound tight. Warm aromatic drinks and walking after meals do more here than any supplement.",
  difficulty_falling_asleep_at_nig: "Lying awake, or waking at three and not getting back down. Usually a mix of late screens, late meals and a mind still running. Keep dinner early and light, and replace caffeine after 2 pm with something warm.",
  afternoon_slump: "An afternoon crash that coffee does not fix usually comes down to lunch: too much refined starch, too little protein, plus mild low energy. Add protein and vegetables, switch to whole grains, and keep a small warm snack for 3 pm."
};
module.exports.reads = READS;