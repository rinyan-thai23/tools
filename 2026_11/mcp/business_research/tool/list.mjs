// A型：店リストを取る（business_listings/search）。使い方：NODE_USE_ENV_PROXY=1 node tool/list.mjs <設定名> [--go]
//   --go が無い／--dry-run の時は、見積りだけ出して止まる（API未実行）。
//   コツ：呼ぶ回数ぶん基本料金($0.012)がかかる。100件ずつ呼ばず、chunk=250 を基本にする（limit500で接続が切れた例あり）。
import {parseArgs, loadConfig, dataPath, writeJson, showEstimate, logCost, dfs, PRICE, center, slimListing} from './lib.mjs';

const args = parseArgs(); const cfg = loadConfig(args._[0]);
if (cfg.type !== 'A') { console.log('A型の設定ではありません（B型は maps.mjs を使う）'); process.exit(1); }
const L = cfg.list, chunk = L.chunk || 250, expected = Math.min(L.expected_total || L.max || 500, L.max || 500);
const calls = Math.ceil(expected / chunk);
const est = calls * PRICE.listing_base + expected * PRICE.listing_item;
showEstimate(cfg, '店リスト', [{what: `店リスト（${L.categories.join('/')}・中心${center(cfg)}・半径${cfg.area.radius_km}km・口コミ${L.min_votes}件以上）`, n: `${expected}店を${chunk}件×${calls}回`, usd: est,
  note: `店数は事前に分からないので expected_total=${L.expected_total ?? '未設定(maxで概算)'} で見積り。基本料金は回数ぶん。`}], args);

const m = await dfs(); const items = []; let total = null;
for (let off = 0; off < (L.max || 500); off += chunk) {
  const r = await m.api('/v3/business_data/business_listings/search/live', [{categories: L.categories, location_coordinate: `${center(cfg)},${cfg.area.radius_km}`, limit: chunk, offset: off,
    filters: [['address_info.country_code', '=', L.country || 'JP'], 'and', ['rating.votes_count', '>=', L.min_votes ?? 1]], order_by: ['rating.votes_count,desc']}]);
  const x = r.tasks?.[0]?.result?.[0]; total = x?.total_count; const it = x?.items || []; items.push(...it);
  console.log('offset', off, '取得', it.length, '累計費用', m.cost.toFixed(4));
  if (it.length < chunk || items.length >= total) break;
}
writeJson(dataPath(cfg, 'list_slim.json'), {fetched_at: new Date().toISOString(), total, calls: m.calls, items: items.map(slimListing)}, 0);
console.log('総数', total, '取得', items.length);
logCost(cfg, {step: 'list', service: 'business_listings/search', estUsd: est, actualUsd: m.cost, note: `総数${total} 取得${items.length} 呼び出し${m.calls}回`});
await m.close();
