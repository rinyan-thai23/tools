// 店数だけ数える（口コミ1件以上、limit=1）。使い方：node count_one.mjs <出力名> <カテゴリ...>。1ジャンル約$0.0124
import fs from 'node:fs'; import path from 'node:path';
import {connect} from '../../../lib/mcp.mjs';
const [name, ...cats] = process.argv.slice(2); const m = await connect(); const out = [];
for (const cat of cats) { const r = await m.api('/v3/business_data/business_listings/search/live', [{categories: [cat], location_coordinate: '35.68,139.76,25', limit: 1, filters: [['address_info.country_code', '=', 'JP']]}]);
  out.push({cat, total: r.tasks?.[0]?.result?.[0]?.total_count ?? null}); }
fs.writeFileSync(path.resolve(path.dirname(process.argv[1]), '../data', name + '.json'), JSON.stringify({cost: m.cost, out}));
console.log(out.map(o => `${o.cat}: ${o.total}`).join('\n'), '\n費用', m.cost.toFixed(4)); await m.close();
