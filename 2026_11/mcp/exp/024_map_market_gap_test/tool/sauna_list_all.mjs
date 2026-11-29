// サウナ(カテゴリ)の全店リストを取る：東京中心25km、口コミ1件以上。100件ずつ（約$0.16）
import fs from 'node:fs'; import path from 'node:path';
import {connect} from '../../../lib/mcp.mjs';
const out = path.resolve(path.dirname(process.argv[1]), '../data');
const m = await connect(); const items = []; let total = null;
for (let off = 0; off < 500; off += 100) {
  const r = await m.api('/v3/business_data/business_listings/search/live', [{categories: ['sauna'], location_coordinate: '35.68,139.76,25', limit: 100, offset: off,
    filters: [['address_info.country_code', '=', 'JP'], 'and', ['rating.votes_count', '>=', 1]], order_by: ['rating.votes_count,desc']}]);
  const x = r.tasks?.[0]?.result?.[0]; total = x?.total_count; const it = x?.items || []; items.push(...it); console.log('offset', off, '取得', it.length, '累計費用', m.cost.toFixed(4));
  fs.writeFileSync(path.join(out, 'sauna_all_raw.json'), JSON.stringify({total, items}));
  if (it.length < 100) break;
}
console.log('総数', total, '取得', items.length, '費用', m.cost.toFixed(4)); await m.close();
