/* 重复检测：标题相似度 + 食材指纹
   目标是「同一个方被复制成两条」和「不同源导入的同一个方」，不是文风相似。 */
"use strict";

const PUNCT = /[\s·・、，,。.（）()【】\[\]「」“”"'’!！?？:：;；—\-_/]/g;

function norm(s) {
  return String(s || "").replace(PUNCT, "").toLowerCase();
}

/* 字符二元组（中文按字切，英文按词切再补二元组） */
function bigrams(s) {
  const t = norm(s);
  if (t.length < 2) return t ? [t] : [];
  const out = [];
  for (let i = 0; i < t.length - 1; i++) out.push(t.slice(i, i + 2));
  return out;
}

function dice(a, b) {
  const A = bigrams(a), B = bigrams(b);
  if (!A.length || !B.length) return 0;
  const m = new Map();
  A.forEach((x) => m.set(x, (m.get(x) || 0) + 1));
  let hit = 0;
  B.forEach((x) => {
    const c = m.get(x) || 0;
    if (c > 0) { hit++; m.set(x, c - 1); }
  });
  return (2 * hit) / (A.length + B.length);
}

/* 食材指纹：方案用到的 food_id 集合 */
function fingerprint(plan) {
  return Array.from(new Set((plan.items || []).map((i) => i.food_id).filter(Boolean))).sort();
}

function jaccard(a, b) {
  if (!a.length || !b.length) return 0;
  const A = new Set(a), B = new Set(b);
  let inter = 0;
  A.forEach((x) => { if (B.has(x)) inter++; });
  return inter / (A.size + B.size - inter);
}

/**
 * 找重复对
 * @param {Array} plans
 * @param {Object} opt { titleSim: 0.82, foodSim: 0.8 }
 * @returns {Array} [{a, b, titleSim, foodSim, reason, level}]
 */
function findDuplicates(plans, opt) {
  const o = Object.assign({ titleSim: 0.82, foodSim: 0.8 }, opt || {});
  const fps = plans.map(fingerprint);
  const out = [];

  for (let i = 0; i < plans.length; i++) {
    for (let j = i + 1; j < plans.length; j++) {
      const ts = dice(plans[i].title_zh, plans[j].title_zh);
      const fs2 = jaccard(fps[i], fps[j]);
      if (ts >= o.titleSim || fs2 >= o.foodSim) {
        const sameTitle = norm(plans[i].title_zh) === norm(plans[j].title_zh);
        out.push({
          a: { id: plans[i].id, title: plans[i].title_zh, symptom: plans[i].symptom_id },
          b: { id: plans[j].id, title: plans[j].title_zh, symptom: plans[j].symptom_id },
          title_sim: Number(ts.toFixed(2)),
          food_sim: Number(fs2.toFixed(2)),
          level: sameTitle ? "high" : (ts >= 0.9 ? "mid" : "low"),
          reason: sameTitle ? "标题完全相同" : (fs2 >= o.foodSim ? "食材组合高度重合" : "标题高度相似")
        });
      }
    }
  }
  /* 高置信度在前 */
  const rank = { high: 0, mid: 1, low: 2 };
  return out.sort((x, y) => rank[x.level] - rank[y.level] || y.title_sim - x.title_sim);
}

module.exports = { norm, dice, fingerprint, jaccard, findDuplicates };
