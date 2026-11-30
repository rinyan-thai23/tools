// 第2段階B：バンコクの地図（ラーメン・日本料理店）と、口コミ（日本語に翻訳して取得）。約$0.03
import fs from 'node:fs'; import path from 'node:path';
import {connect} from '../../../lib/mcp.mjs';
const D = path.resolve(path.dirname(process.argv[1]), '../data'); const sleep = ms => new Promise(r => setTimeout(r, ms)); const m = await connect();
const r = await m.api('/v3/serp/google/maps/live/advanced', [{keyword: 'ร้านราเมน', location_coordinate: '13.7563,100.5018,11z', language_code: 'th', depth: 100}]);
const items = (r.tasks?.[0]?.result?.[0]?.items || []).filter(i => i.cid);
const shops = items.map(i => ({cid: i.cid, title: i.original_title || i.title, cat: i.category, rating: i.rating?.value, votes: i.rating?.votes_count, address: (i.address || '').slice(0, 40), lat: i.latitude, lng: i.longitude}));
fs.writeFileSync(path.join(D, 'th_maps_ramen.json'), JSON.stringify(shops));
const cnt = a => Object.entries(a.reduce((o, x) => (o[x] = (o[x] || 0) + 1, o), {})).sort((x, y) => y[1] - x[1]).slice(0, 8).map(([k, v]) => k + ':' + v).join(' ');
console.log('地図で見つかった店', shops.length, '| カテゴリ', cnt(shops.map(s => s.cat)));
const v = shops.map(s => s.votes || 0).sort((a, b) => b - a); console.log('口コミ数 合計', v.reduce((a, b) => a + b, 0), '上位5', v.slice(0, 5).join(','), '星の平均', (shops.reduce((a, s) => a + (s.rating || 0), 0) / shops.length).toFixed(2));
const jp = shops.filter(s => /日本|japan|Japan|ラーメン|ราเมน|Ramen|ramen/i.test(s.title + s.cat)).sort((a, b) => b.votes - a.votes);
console.log('上位', shops.sort((a, b) => b.votes - a.votes).slice(0, 6).map(s => `${s.title.slice(0, 22)}｜★${s.rating}(${s.votes})`).join('\n'));
// 口コミ：上位3店を、日本語翻訳で50件（新しい順）
const top = shops.slice(0, 3); const posted = [];
for (const s of top) { const p = await m.api('/v3/business_data/google/reviews/task_post', [{cid: s.cid, location_code: 2764, language_code: 'ja', depth: 50, sort_by: 'newest'}]); posted.push({s, id: p.tasks?.[0]?.id, res: null}); }
for (let k = 0; k < 40 && posted.some(p => p.id && !p.res); k++) { await sleep(4000); for (const p of posted.filter(p => p.id && !p.res)) { const g = await m.api(`/v3/business_data/google/reviews/task_get/${p.id}`, undefined, {method: 'GET'}); const t = g.tasks?.[0]; if (t?.status_code === 20000) p.res = (t.result?.[0]?.items || []).map(x => ({star: x.rating?.value, text: (x.review_text || '').trim(), orig: x.original_language, time: x.timestamp})); else if (t && ![20100, 40601, 40602].includes(t.status_code)) p.res = []; } }
fs.writeFileSync(path.join(D, 'th_reviews_ramen.json'), JSON.stringify(posted.map(p => ({shop: p.s.title, votes: p.s.votes, items: p.res || []}))));
for (const p of posted) { const it = p.res || []; console.log(p.s.title.slice(0, 20), '取得', it.length, '言語', cnt(it.map(x => x.orig || '?')), '本文あり', it.filter(x => x.text).length); it.filter(x => x.text).slice(0, 3).forEach(x => console.log('  ★' + x.star, '|', x.orig, '|', x.text.replace(/\s+/g, ' ').slice(0, 70))); }
const c = await m.api('/v3/business_data/business_listings/search/live', [{categories: ['ramen_restaurant'], location_coordinate: '13.7563,100.5018,25', limit: 1, filters: [['address_info.country_code', '=', 'TH']]}]);
console.log('バンコク中心25kmのラーメン店(カテゴリ)', c.tasks?.[0]?.result?.[0]?.total_count, '費用累計', m.cost.toFixed(4)); await m.close();
