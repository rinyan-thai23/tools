// ジャンルの小テスト：「材料が足りるか」だけ測る（約2円）。 使い方：NODE_USE_ENV_PROXY=1 node tool/probe.mjs <設定名> [--go]
//   Amazon検索 → 本体の数・販売数の目安・星 → Googleショッピング（本体で口コミが取れるか）。
//   Googleショッピングは猫トイレの本体では薄かった（5〜6件）。ジャンルによって違うので、ここで確かめる。
//   Apify（Amazon要約）の有無は、collect.mjs --steps summary --only <ASIN> で1商品だけ試して確認する。
import {parseArgs, loadConfig, dataPath, writeJson, showEstimate, logCost, dfs, filterBody, stars} from './lib.mjs';
const args = parseArgs(); const cfg = loadConfig(args._[0]);
const est = {amazon: 0.0033, google: 0.012}; // 猫トイレの小テスト実測 合計$0.0153（google口コミ3商品ぶん含む）に合わせた概算
showEstimate(`小テスト：${cfg.label_ja}`, [
  {what: 'Amazon商品検索', n: 1, usd: est.amazon},
  {what: 'Googleショッピング商品検索＋口コミ（最大3商品）', n: '1+最大3', usd: est.google},
], args);

const sleep = ms => new Promise(r => setTimeout(r, ms));
const m = await dfs();
const wait = async p => { for (let i = 0; i < 40; i++) { await sleep(3000); const g = await m.api(p, undefined, {method: 'GET'}); const t = g.tasks?.[0]; if (t?.status_code === 20000) return t.result?.[0]; if (t && ![20100, 40601, 40602].includes(t.status_code)) return null; } return null; };
try {
  const s = cfg.search;
  const a = await m.api('/v3/merchant/amazon/products/live/advanced', [{keyword: s.keyword, location_code: s.location_code, language_code: s.language_code, depth: s.depth}]);
  const ai = (a.tasks?.[0]?.result?.[0]?.items || []).filter(i => i.data_asin);
  const {body, dropped, unique} = filterBody(ai, cfg);
  const p = await m.api('/v3/merchant/google/products/task_post', [{keyword: s.keyword, location_code: s.location_code, language_code: s.language_code.slice(0, 2), depth: 100}]);
  const gr = await wait(`/v3/merchant/google/products/task_get/advanced/${p.tasks[0].id}`);
  const gi = (gr?.items || []).filter(i => i.title);
  const bodyG = gi.filter(i => (cfg.body.must_all || []).every(w => i.title.includes(w)) && !(cfg.body.exclude || []).some(w => i.title.includes(w)));
  const targets = bodyG.filter(i => i.gid && i.product_rating?.votes_count > 0).sort((x, y) => y.product_rating.votes_count - x.product_rating.votes_count).slice(0, 3);
  const revs = [];
  for (const t of targets) {
    const rp = await m.api('/v3/merchant/google/reviews/task_post', [{gid: t.gid, location_code: s.location_code, language_code: s.language_code.slice(0, 2), depth: 40}]);
    const r = rp.tasks?.[0]?.id ? await wait(`/v3/merchant/google/reviews/task_get/advanced/${rp.tasks[0].id}`) : null;
    revs.push({title: t.title.slice(0, 30), total: r?.reviews_count ?? null, got: r?.items?.length ?? 0}); // 本文は保存しない
  }
  const sum = {
    keyword: s.keyword, amazon: {search: ai.length, unique, body: body.length, dropped, bought_shown: body.filter(i => i.bought_past_month).length, rating_shown: body.filter(stars).length},
    google: {items: gi.length, body_like: bodyG.length, body_with_gid: bodyG.filter(i => i.gid).length, body_with_votes: bodyG.filter(i => i.product_rating?.votes_count > 0).length}, google_reviews: revs, cost_usd: +m.cost.toFixed(4),
    verdict: judge(body.length, body.filter(i => i.bought_past_month).length, revs),
  };
  writeJson(dataPath(cfg, 'probe.json'), sum); console.log(JSON.stringify(sum, null, 1));
  logCost({genre: cfg.slug, step: 'probe', service: 'dataforseo', estUsd: est.amazon + est.google, actualUsd: m.cost});
} finally { await m.close(); }

// 目安の判定（機械的な目安。最終判断は人）。本体が30以上・販売数の目安が10以上でAmazon中心に作れる
function judge(bodyN, boughtN, revs) {
  const g = revs.reduce((s, r) => s + r.got, 0);
  return {amazon_main: bodyN >= 30 && boughtN >= 10 ? '十分' : bodyN >= 15 ? '薄い（要相談）' : '足りない', google_reviews: g >= 50 ? '使える' : '薄い（使わない）'};
}
