// 工程3・4：X × {面倒, めんどくさい} の検索回数を Google Ads で一括取得（1回 $0.09）
import fs from 'node:fs'; import {connect} from '../../../lib/mcp.mjs';
const d = new URL('../data/', import.meta.url);
const xs = [...new Set(fs.readFileSync(new URL('s2_x_things.txt', d), 'utf8').split('\n').map(s => s.trim()).filter(Boolean))];
const extra = ['ぼんじり 下処理', '裾上げ', '身支度', '帰省', '飲み会', '労災', 'ahamo', '報連相', '課題', '研修', '説明', '雑談', '咀嚼', '身だしなみ', 'エクステ', '合理的配慮', '客注', 'せいろ', 'スーパー'];
const all = [...new Set([...xs, ...extra])];
const kws = all.flatMap(x => [`${x} 面倒`, `${x} めんどくさい`]);
const m = await connect();
const r = await m.api('/v3/keywords_data/google_ads/search_volume/live', [{keywords: kws, location_code: 2392, language_code: 'ja'}]);
const items = r.tasks[0].result || [];
const rows = items.map(i => ({k: i.keyword, v: i.search_volume, cpc: i.cpc, comp: i.competition, m: (i.monthly_searches || []).map(y => y.search_volume)}));
fs.writeFileSync(new URL('s3_volumes.json', d), JSON.stringify({x: all.length, sent: kws.length, rows}));
console.log('費用', m.cost, '送信', kws.length, '返り', rows.length, 'ありの語', rows.filter(r => r.v).length);
await m.close();
