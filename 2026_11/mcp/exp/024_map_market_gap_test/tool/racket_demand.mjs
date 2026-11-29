// 需要：検索回数（12か月）と、Googleトレンド（5年）。見込み約$0.1
import fs from 'node:fs'; import path from 'node:path';
import {connect} from '../../../lib/mcp.mjs';
const out = path.resolve(path.dirname(process.argv[1]), '../data'); const m = await connect();
const kws = ['パデル','パデル 東京','パデル コート','パデル 体験','パデル ラケット','パデル とは','パデル 料金','ピックルボール','ピックルボール 東京','ピックルボール コート','ピックルボール ラケット','ピックルボール ルール','ピックルボール 体験','ピックルボール 料金','ピックルボール 大会','テニススクール','テニス コート','フットサル コート','ボルダリング','バドミントン 体験'];
const sv = await m.api('/v3/keywords_data/google_ads/search_volume/live', [{keywords: kws, location_code: 2392, language_code: 'ja'}]);
const svr = (sv.tasks?.[0]?.result || []).map(x => ({kw: x.keyword, vol: x.search_volume, cpc: x.cpc, monthly: (x.monthly_searches || []).map(y => [y.year, y.month, y.search_volume])}));
const tr = await m.api('/v3/keywords_data/dataforseo_trends/explore/live', [{keywords: ['パデル', 'ピックルボール', 'ボルダリング', 'フットサル', 'テニススクール'], location_code: 2392, language_code: 'ja', type: 'web', date_from: '2021-01-01'}]);
const t0 = tr.tasks?.[0]; const tgraph = t0?.result?.[0]?.items?.[0]?.data || [];
fs.writeFileSync(path.join(out, 'racket_demand.json'), JSON.stringify({sv: svr, trends_status: t0?.status_code, trends: tgraph}));
console.log('SV', svr.length, 'trends', t0?.status_code, t0?.status_message, tgraph.length, '費用', m.cost.toFixed(4));
for (const x of svr.sort((a, b) => (b.vol || 0) - (a.vol || 0))) { const mm = x.monthly.slice(0, 12).reverse().map(y => y[2]); console.log(x.kw, '|', x.vol, '|12か月前', mm[0], '→直近', mm[mm.length - 1], '|CPC', x.cpc); }
await m.close();
