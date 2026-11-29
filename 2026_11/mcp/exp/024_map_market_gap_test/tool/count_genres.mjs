// 新ジャンルの「東京に何店あるか」を数える（business_listings/search・limit=1・1回約$0.012）
// 使い方：NODE_USE_ENV_PROXY=1 node count_genres.mjs "<緯度,経度,半径km>" <カテゴリ...>
import fs from 'node:fs'; import path from 'node:path';
import {connect} from '../../../lib/mcp.mjs';
const [center, ...cats] = process.argv.slice(2);
const m = await connect(); const out = [];
for (const cat of cats) for (const minVotes of [1, 20]) {
  const r = await m.api('/v3/business_data/business_listings/search/live', [{categories: [cat], location_coordinate: center, limit: 1,
    filters: [['address_info.country_code', '=', 'JP'], 'and', ['rating.votes_count', '>=', minVotes]]}]);
  out.push({cat, minVotes, total: r.tasks?.[0]?.result?.[0]?.total_count ?? null});
}
fs.writeFileSync(path.resolve(path.dirname(process.argv[1]), '../data/genre_counts.json'), JSON.stringify({center, cost: m.cost, out}));
console.log(JSON.stringify(out), 'cost', m.cost.toFixed(4)); await m.close();
