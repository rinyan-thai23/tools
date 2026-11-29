// 店数だけ数える（business_listings/search、limit=1）。1ジャンルあたり $0.012＋$0.00036。
// 使い方：NODE_USE_ENV_PROXY=1 node tool/count.mjs <設定名> --cats tennis_court,climbing_gym [--min-votes 1] [--go]
//   --cats を省くと、設定の substitutes[].categories を数える（B型の「代わりに使われているもの」）。
//   ⚠ 1カテゴリ＝1回の呼び出し。「1件以上」「20件以上」の2通りを数えると費用が2倍になる。基準は1つに決めてから呼ぶ。
//   ⚠ カテゴリ名が合わないと 0 が返る（futsal_court で 0）。0 は「無い」ではなく「名前が合わない」かもしれない→店名検索で確認。
import {parseArgs, loadConfig, dataPath, readJson, writeJson, showEstimate, logCost, dfs, PRICE, center} from './lib.mjs';

const args = parseArgs(); const cfg = loadConfig(args._[0]);
const cats = args.cats ? String(args.cats).split(',') : (cfg.substitutes || []).flatMap(s => s.categories || []);
const minVotes = +(args['min-votes'] ?? 1); const radius = +(args.radius || cfg.area.radius_km);
const est = cats.length * (PRICE.listing_base + PRICE.listing_item);
showEstimate(cfg, '店数カウント', [{what: `カテゴリの店数（口コミ${minVotes}件以上・半径${radius}km）`, n: `${cats.length}ジャンル：${cats.slice(0, 6).join(',')}${cats.length > 6 ? '…' : ''}`, usd: est}], args);
const m = await dfs(); const out = [];
for (const cat of cats) {
  const r = await m.api('/v3/business_data/business_listings/search/live', [{categories: [cat], location_coordinate: `${center(cfg)},${radius}`, limit: 1, filters: [['address_info.country_code', '=', 'JP'], 'and', ['rating.votes_count', '>=', minVotes]]}]);
  out.push({cat, total: r.tasks?.[0]?.result?.[0]?.total_count ?? null});
}
const file = dataPath(cfg, args.out || 'counts.json'); const prev = readJson(file, {rows: []});
writeJson(file, {fetched_at: new Date().toISOString(), min_votes: minVotes, radius_km: radius, rows: [...prev.rows.filter(r => !out.some(o => o.cat === r.cat)), ...out]}, 0);
console.log(out.map(o => `${o.cat}: ${o.total}`).join('\n'));
logCost(cfg, {step: 'count', service: 'business_listings/search(limit1)', estUsd: est, actualUsd: m.cost, note: `${cats.length}ジャンル`});
await m.close();
