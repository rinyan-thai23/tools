// B型：地図の店名検索（SERP maps）。カテゴリ名で漏れる施設を、店名・語で拾う。1回$0.002（depth100でも同額）
// 使い方：NODE_USE_ENV_PROXY=1 node tool/maps.mjs <設定名> [--go]
import {parseArgs, loadConfig, dataPath, writeJson, showEstimate, logCost, dfs, PRICE, center} from './lib.mjs';

const args = parseArgs(); const cfg = loadConfig(args._[0]);
const M = cfg.maps; const est = M.keywords.length * PRICE.maps;
showEstimate(cfg, '地図の店名検索', [{what: `地図検索（${M.keywords.join('／')}・中心${center(cfg)} ${M.zoom || '11z'}・depth${M.depth || 100}）`, n: `${M.keywords.length}語`, usd: est}], args);
const m = await dfs(); const all = {};
for (const kw of M.keywords) {
  const r = await m.api('/v3/serp/google/maps/live/advanced', [{keyword: kw, location_coordinate: `${center(cfg)},${M.zoom || '11z'}`, language_code: cfg.area.language_code || 'ja', depth: M.depth || 100}]);
  const items = (r.tasks?.[0]?.result?.[0]?.items || []).filter(i => i.cid);
  all[kw] = items.map(i => ({cid: i.cid, title: i.original_title || i.title, cat: i.category, rating: i.rating?.value, votes: i.rating?.votes_count, address: i.address, lat: i.latitude, lng: i.longitude}));
  console.log(kw, '→', items.length, '件');
}
writeJson(dataPath(cfg, 'maps_raw.json'), {fetched_at: new Date().toISOString(), all}, 0);
logCost(cfg, {step: 'maps', service: 'serp/google/maps', estUsd: est, actualUsd: m.cost});
await m.close();
