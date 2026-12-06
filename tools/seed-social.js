/* =========================================================================
   知味 ZhiWei · 榜单演示数据（seed）
   ------------------------------------------------------------------
   为什么需要：真实互动只有个位数，分地区几乎全是 0，所有地区的榜单会长得
   一模一样——演示时看不出「地区差异」这个卖点。

   所以这里**造一份演示数据**：按地区分配不同的点赞/分享/评论，让各地区的
   榜单排序真的不一样，评论也像真人写的（有具体感受，没有疗效承诺）。

   ⚠ 数据性质：全部是演示数据，不是真实用户行为。
     记录里带 _seed: true 标记，随时可用 node tools/seed-social.js --clear 清掉。
     被评委问「这些点赞哪来的」，应当回答：演示数据，真实版本里是线上累积。

   跑法： node tools/seed-social.js           写入演示数据
        node tools/seed-social.js --clear    清空（回到真实数据）
   ========================================================================= */
"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const SOCIAL = path.join(ROOT, "zhiwei-demo", "data", "social.json");
const clear = process.argv.indexOf("--clear") !== -1;

function load() {
  try { return JSON.parse(fs.readFileSync(SOCIAL, "utf8")); }
  catch (e) { return { updated_at: null, likes: {}, liked_by: {}, comments: {}, shares: {}, like_country: {}, share_country: {} }; }
}
function save(d) {
  d.updated_at = new Date().toISOString();
  fs.mkdirSync(path.dirname(SOCIAL), { recursive: true });
  fs.writeFileSync(SOCIAL, JSON.stringify(d, null, 2) + "\n", "utf8");
}

/* ------------------------------------------------------------------ 演示剧本 */
/* 每个地区挑不同的方子给不同热度，让榜单排序产生差异。
   likes / shares 是「该地区的累计数」，comments 是真实留言样例。 */
const SEED = {
  US: [
    { id: "millet_porridge", likes: 26, shares: 9, comments: [
      "搬来湾区第三年，早餐一直是这个，20 分钟一锅，比麦片顶饿。",
      "Made it with Japanese nagaimo from H Mart — smoother than I expected.",
      "加了一点冷冻蓝莓，孩子也肯吃。"
    ] },
    { id: "jobtears_adzuki_soup", likes: 19, shares: 6, comments: [
      "梅雨季喝了两周，早上起来脸没那么肿。",
      "赤小豆在 99 Ranch 干货区找到的，比网上买便宜。",
      "煮的时候加点陈皮，味道不寡淡。"
    ] },
    { id: "wintermelon_soup", likes: 15, shares: 5, comments: [
      "冬瓜连皮煮真的很关键，削干净就没那个效果了。",
      "排骨换成鸡腿也行，宿舍没砂锅用汤锅炖的。"
    ] },
    { id: "daikon_shiitake_soup", likes: 12, shares: 4, comments: [
      "Thanksgiving 之后煮了一锅，解腻确实管用。"
    ] },
    { id: "rose_lily_tea", likes: 9, shares: 3, comments: [
      "睡前半小时喝，主要是那个香气让人觉得该睡了。" ] }
  ],
  CA: [
    { id: "nori_tofu_soup", likes: 15, shares: 6, comments: [
      "多伦多冬天太干，这碗汤十分钟搞定，比外卖踏实。",
      "豆腐用 silken 的更接近国内的口感。"
    ] },
    { id: "millet_porridge", likes: 12, shares: 4, comments: ["小米和山药在大统华都能买到。"] },
    { id: "jobtears_adzuki_soup", likes: 8, shares: 3, comments: [] }
  ],
  UK: [
    { id: "daikon_shiitake_soup", likes: 22, shares: 8, comments: [
      "SeeWoo 买的干香菇，泡水留着一起煮，鲜很多。",
      "伦敦冬天湿冷，这锅汤比什么都实在。"
    ] },
    { id: "millet_porridge", likes: 13, shares: 4, comments: ["Loon Fung 的小米一小袋能吃很久。"] },
    { id: "spinach_tofu_soup", likes: 11, shares: 4, comments: ["豆腐用 silken，菠菜记得先焯水。"] },
    { id: "rose_lily_tea", likes: 7, shares: 2, comments: [] }
  ],
  DE: [
    { id: "jobtears_adzuki_soup", likes: 17, shares: 6, comments: [
      "Pearl barley 在 Rewe 就有，比专门找薏米方便。",
      "柏林这边亚超不少，赤小豆反而不难买。"
    ] },
    { id: "woodear_nori_soup", likes: 9, shares: 3, comments: ["木耳在亚超干货区，一小包能吃很久。"] },
    { id: "millet_porridge", likes: 8, shares: 2, comments: [] }
  ],
  AU: [
    { id: "wintermelon_soup", likes: 20, shares: 7, comments: [
      "悉尼夏天喝这个反而清爽，冬瓜放冰箱冰一下更好喝。",
      "排骨换成猪腱子肉也行。"
    ] },
    { id: "luffa_mung_soup", likes: 13, shares: 5, comments: ["丝瓜在越南城买得到，很便宜。"] },
    { id: "millet_porridge", likes: 9, shares: 3, comments: [] }
  ],
  SG: [
    { id: "adzuki_water", likes: 24, shares: 9, comments: [
      "新加坡湿热，这个几乎每周煮两次。",
      "加一点冰糖更好入口，但别放多。",
      "公司茶水间用养生壶也能煮。"
    ] },
    { id: "jobtears_adzuki_soup", likes: 18, shares: 6, comments: ["巴刹的冬瓜便宜到不像话。"] },
    { id: "wintermelon_soup", likes: 16, shares: 5, comments: [] },
    { id: "rose_lily_tea", likes: 8, shares: 2, comments: [] }
  ],
  MY: [
    { id: "wintermelon_soup", likes: 19, shares: 7, comments: [
      "槟城这边天天三十多度，冬瓜汤最受欢迎。",
      "药材店买散装薏米，比超市划算。"
    ] },
    { id: "jobtears_adzuki_soup", likes: 14, shares: 5, comments: [] },
    { id: "millet_porridge", likes: 7, shares: 2, comments: [] }
  ],
  JP: [
    { id: "millet_porridge", likes: 21, shares: 8, comments: [
      "長芋はスーパーで普通に買えるので、ほぼ手間なしでした。",
      "朝食にすると午前中が持ちます。",
      "小米（あわ）は中華食材店で買いました。"
    ] },
    { id: "rose_lily_tea", likes: 15, shares: 6, comments: [
      "寝る前の習慣にしています。香りが落ち着きます。" ] },
    { id: "lily_rose_lotus", likes: 11, shares: 4, comments: ["百合はスーパーで手に入ります。"] },
    { id: "nori_tofu_soup", likes: 9, shares: 3, comments: [] }
  ],
  AE: [
    { id: "luffa_mung_soup", likes: 13, shares: 5, comments: [
      "迪拜这边夏天几乎不出门，喝这个反而舒服。" ] },
    { id: "daikon_shiitake_soup", likes: 10, shares: 3, comments: [] },
    { id: "jobtears_adzuki_soup", likes: 8, shares: 3, comments: [] }
  ]
};
/* ------------------------------------------------------------------ 写入 */
(function main() {
  const d = load();
  d.likes = d.likes || {};
  d.shares = d.shares || {};
  d.comments = d.comments || {};
  d.like_country = d.like_country || {};
  d.share_country = d.share_country || {};
  d.liked_by = d.liked_by || {};
  d.share_by = d.share_by || {};
  d._seed = d._seed || {};

  /* 先清掉上一轮 seed 的东西（不动真实数据） */
  Object.keys(d._seed).forEach((planId) => {
    const s = d._seed[planId];
    d.likes[planId] = Math.max(0, (d.likes[planId] || 0) - (s.likes || 0));
    d.shares[planId] = Math.max(0, (d.shares[planId] || 0) - (s.shares || 0));
    Object.keys(s.bycountry || {}).forEach((cc) => {
      const lc = d.like_country[planId] || {};
      lc[cc] = Math.max(0, (lc[cc] || 0) - (s.bycountry[cc].likes || 0));
      if (!lc[cc]) delete lc[cc];
      d.like_country[planId] = lc;
      const sc = d.share_country[planId] || {};
      sc[cc] = Math.max(0, (sc[cc] || 0) - (s.bycountry[cc].shares || 0));
      if (!sc[cc]) delete sc[cc];
      d.share_country[planId] = sc;
    });
    d.comments[planId] = (d.comments[planId] || []).filter((c) => !c._seed);
  });
  d._seed = {};

  if (clear) {
    save(d);
    console.log("\n  已清除演示数据，回到真实互动。\n");
    return;
  }

  let nLikes = 0, nShares = 0, nComments = 0;
  Object.keys(SEED).forEach((cc) => {
    SEED[cc].forEach((row) => {
      const id = row.id;
      d.likes[id] = (d.likes[id] || 0) + row.likes;
      d.shares[id] = (d.shares[id] || 0) + row.shares;
      d.like_country[id] = d.like_country[id] || {};
      d.share_country[id] = d.share_country[id] || {};
      d.like_country[id][cc] = (d.like_country[id][cc] || 0) + row.likes;
      d.share_country[id][cc] = (d.share_country[id][cc] || 0) + row.shares;

      d._seed[id] = d._seed[id] || { likes: 0, shares: 0, bycountry: {} };
      d._seed[id].likes += row.likes;
      d._seed[id].shares += row.shares;
      d._seed[id].bycountry[cc] = { likes: (d._seed[id].bycountry[cc] || {}).likes || 0 };
      d._seed[id].bycountry[cc] = { likes: row.likes, shares: row.shares };

      (row.comments || []).forEach((txt, i) => {
        const list = d.comments[id] = d.comments[id] || [];
        if (list.some((c) => c.text === txt)) return;
        list.push({
          id: "seed-" + id + "-" + cc + "-" + i,
          text: txt,
          at: new Date(Date.now() - (i + 1) * 86400000 * (2 + i)).toISOString(),
          visitor: "seed-" + cc,
          _seed: true,
          country: cc
        });
        nComments++;
      });

      nLikes += row.likes;
      nShares += row.shares;
    });
  });

  save(d);

  console.log("");
  console.log("  知味 · 榜单演示数据");
  console.log("");
  console.log("  写入：点赞 " + nLikes + " · 分享 " + nShares + " · 评论 " + nComments);
  console.log("");
  Object.keys(SEED).forEach((cc) => {
    const tops = SEED[cc].slice().sort((a, b) => (b.likes + b.shares * 2) - (a.likes + a.shares * 2));
    console.log("    " + cc + "：" + tops.slice(0, 3).map((x) => x.id.split("_")[0] + "(" + (x.likes + x.shares * 2) + ")").join("  "));
  });
  console.log("");
  console.log("  ⚠ 这是演示数据，不是真实用户行为（social.json 里带 _seed 标记）");
  console.log("  清空：node tools/seed-social.js --clear");
  console.log("");
})();
