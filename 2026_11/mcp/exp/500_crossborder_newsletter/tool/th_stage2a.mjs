// 第2段階A：タイの前年比（トレンド）とタイ語キーワード候補（Labs）。約$0.04
import fs from 'node:fs'; import path from 'node:path';
import {connect} from '../../../lib/mcp.mjs';
const D = path.resolve(path.dirname(process.argv[1]), '../data'); const m = await connect();
const kws = ['ชาบู','อาหารญี่ปุ่น','ร้านอาหารญี่ปุ่น','ยูนิโคล่','ราเมน','ดองกิ','มูจิ','ไดโซะ','เที่ยวญี่ปุ่น','เรียนภาษาญี่ปุ่น','ชาเขียว','ข้าวหน้าเนื้อ']; const anchor = 'ซูชิ'; const res = {};
for (let i = 0; i < kws.length; i += 4) { const batch = kws.slice(i, i + 4); const r = await m.api('/v3/keywords_data/dataforseo_trends/explore/live', [{keywords: [...batch, anchor], location_code: 2764, type: 'web', date_from: '2021-01-01'}]);
  const g = (r.tasks?.[0]?.result?.[0]?.items || []).find(x => x.type === 'dataforseo_trends_graph'); const data = g?.data || [];
  [...batch, anchor].forEach((k, j) => { if (k === anchor && res[k]) return; res[k] = {dates: data.map(p => p.date_from.slice(0, 7)), v: data.map(p => p.values[j])}; }); }
fs.writeFileSync(path.join(D, 'th_trends.json'), JSON.stringify(res));
const avg = a => a.reduce((x, y) => x + y, 0) / a.length; console.log('語|直近12か月÷前12か月|前年の伸び|データ点');
for (const [k, o] of Object.entries(res)) { const n = o.v.length; const a = avg(o.v.slice(n - 12)), b = avg(o.v.slice(n - 24, n - 12)), c = avg(o.v.slice(n - 36, n - 24)); console.log(k, '|', b > 0 ? (a / b).toFixed(2) : '-', '|', c > 0 ? (b / c).toFixed(2) : '-', '|', n); }
console.log('トレンド費用', m.cost.toFixed(4));
const r2 = await m.api('/v3/dataforseo_labs/google/keyword_ideas/live', [{keywords: ['ราเมน'], location_code: 2764, language_code: 'th', limit: 100, order_by: ['keyword_info.search_volume,desc']}]);
const t = r2.tasks?.[0]; const items = t?.result?.[0]?.items || []; fs.writeFileSync(path.join(D, 'th_ideas_ramen.json'), JSON.stringify(items.map(i => ({kw: i.keyword, vol: i.keyword_info?.search_volume, cpc: i.keyword_info?.cpc, kd: i.keyword_properties?.keyword_difficulty, intent: i.search_intent_info?.main_intent}))));
console.log('Labs', t?.status_code, t?.status_message, '件数', items.length, '合計', t?.result?.[0]?.total_count, '費用累計', m.cost.toFixed(4));
items.slice(0, 22).forEach(i => console.log(i.keyword, '|', i.keyword_info?.search_volume, '|$' + (i.keyword_info?.cpc ?? '-'), '|kd', i.keyword_properties?.keyword_difficulty ?? '-', '|', i.search_intent_info?.main_intent));
await m.close();
