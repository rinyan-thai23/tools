// 24語＋ベース語の検索回数と広告単価（google_ads/search_volume、$0.09）
import fs from 'node:fs'; import path from 'node:path';
import {connect} from '../../../lib/mcp.mjs';
const out = path.resolve(path.dirname(process.argv[1]), '../data');
const kws = fs.readFileSync(path.join(out, 'kws.txt'), 'utf8').trim().split('\n').map(l => l.split('|')[2]).concat(['ヒゲ脱毛 おすすめ', '髭脱毛 後悔']);
const m = await connect(); const r = await m.api('/v3/keywords_data/google_ads/search_volume/live', [{keywords: kws, location_code: 2392, language_code: 'ja'}]);
const x = (r.tasks?.[0]?.result || []).map(i => ({kw: i.keyword, vol: i.search_volume, cpc: i.cpc, comp: i.competition, monthly: (i.monthly_searches || []).map(y => [y.year, y.month, y.search_volume])}));
fs.writeFileSync(path.join(out, 'volumes.json'), JSON.stringify(x)); console.log(x.length, '語 費用', m.cost.toFixed(4)); x.forEach(i => console.log(i.kw, '|', i.vol, '| $' + i.cpc)); await m.close();
