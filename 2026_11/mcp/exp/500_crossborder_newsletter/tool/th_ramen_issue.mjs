// 見本号「バンコクのラーメン市場」：検索回数(タイ語)・エリア別の地図・低評価の口コミ(日本語翻訳)。約$0.13
import fs from 'node:fs'; import path from 'node:path';
import {connect} from '../../../lib/mcp.mjs';
const D = path.resolve(path.dirname(process.argv[1]), '../data'); const sleep = ms => new Promise(r => setTimeout(r, ms)); const m = await connect();
// A 検索回数
const kws = ['ราเมน','ราเมง','ราเมนใกล้ฉัน','ร้านราเมน','ราเมน กรุงเทพ','ราเมน สุขุมวิท','ราเมน ทงคตสึ','ทงคตสึราเมน','ราเมนต้นตำรับ','ราเมนญี่ปุ่น','ราเมนหมู','ราเมนไก่','ซุปราเมน','เส้นราเมน','ราเมนสำเร็จรูป','ราเมน ราคา','ราเมน เมนู','โชริว ราเมน','shoryu ramen','บังคาระ ราเมน','bankara ramen','โทมิตะ ราเมน','tomita ramen','อิปปูโด','ippudo','อิจิรัน','ichiran','อาจิเซ็น ราเมน','ajisen ramen','ซันโตกะ','santouka','ramen bangkok','best ramen bangkok','ramen near me','ร้านอาหารญี่ปุ่น ใกล้ฉัน','ร้านอาหารญี่ปุ่น สุขุมวิท','ร้านอาหารญี่ปุ่น ทองหล่อ','ร้านอาหารญี่ปุ่น สีลม'];
const v = await m.api('/v3/keywords_data/google_ads/search_volume/live', [{keywords: kws, location_code: 2764, language_code: 'th'}]);
const vol = (v.tasks?.[0]?.result || []).map(i => ({kw: i.keyword, vol: i.search_volume, cpc: i.cpc, monthly: (i.monthly_searches || []).map(y => [y.year, y.month, y.search_volume])}));
fs.writeFileSync(path.join(D, 'th_ramen_vol.json'), JSON.stringify(vol)); console.log('A 検索回数', vol.length, 'データあり', vol.filter(x => x.vol).length, '費用', m.cost.toFixed(4));
// B エリア別の地図
const areas = {'プロンポン・スクンビット': '13.7300,100.5700', 'トンロー・エカマイ': '13.7240,100.5850', 'シーロム・サトーン': '13.7230,100.5290', 'サイアム・ラチャダムリ': '13.7460,100.5340', 'アーリー・チャトゥチャック': '13.7800,100.5450', 'ラチャダー・フアイクワン': '13.7750,100.5730', 'ターニヤ・日本人街': '13.7265,100.5320'};
const all = {};
for (const [name, c] of Object.entries(areas)) { const r = await m.api('/v3/serp/google/maps/live/advanced', [{keyword: 'ร้านราเมน', location_coordinate: c + ',14z', language_code: 'th', depth: 100}]);
  const it = (r.tasks?.[0]?.result?.[0]?.items || []).filter(i => i.cid && /ราเมน|ราเม็ง|ramen|Ramen|ラーメン/i.test((i.original_title || i.title || '') + (i.category || '')));
  it.forEach(i => { if (!all[i.cid]) all[i.cid] = {cid: i.cid, title: i.original_title || i.title, cat: i.category, rating: i.rating?.value, votes: i.rating?.votes_count, address: i.address, lat: i.latitude, lng: i.longitude, areas: []}; all[i.cid].areas.push(name); }); console.log('B', name, it.length); }
const shops = Object.values(all); fs.writeFileSync(path.join(D, 'th_ramen_shops.json'), JSON.stringify(shops)); console.log('B 店（重複除く）', shops.length, '費用', m.cost.toFixed(4));
// C 口コミ：口コミ数の多い12店、低評価順20件、日本語翻訳
const top = shops.filter(s => s.votes).sort((a, b) => b.votes - a.votes).slice(0, 12); let jobs = top.map(s => ({s, tries: 0, res: null}));
for (let attempt = 0; attempt < 2; attempt++) { const pend = jobs.filter(j => !j.res || !j.res.length); const posted = [];
  for (const j of pend) { const p = await m.api('/v3/business_data/google/reviews/task_post', [{cid: j.s.cid, location_code: 2764, language_code: 'ja', depth: 20, sort_by: attempt ? 'relevant' : 'lowest_rating'}]); posted.push({j, id: p.tasks?.[0]?.id}); }
  for (let k = 0; k < 40 && posted.some(p => p.id && !p.done); k++) { await sleep(4000); for (const p of posted.filter(p => p.id && !p.done)) { const g = await m.api(`/v3/business_data/google/reviews/task_get/${p.id}`, undefined, {method: 'GET'}); const t = g.tasks?.[0]; if (t?.status_code === 20000) { p.j.res = (t.result?.[0]?.items || []).map(x => ({star: x.rating?.value, text: (x.review_text || '').trim(), orig: x.original_language, time: x.timestamp})); p.done = true; } else if (t && ![20100, 40601, 40602].includes(t.status_code)) { p.j.res = []; p.done = true; } } } }
fs.writeFileSync(path.join(D, 'th_ramen_reviews.json'), JSON.stringify(jobs.map(j => ({shop: j.s.title, votes: j.s.votes, rating: j.s.rating, items: j.res || []}))));
console.log('C 口コミ', jobs.map(j => (j.res?.length || 0)).join(','), '合計', jobs.reduce((a, j) => a + (j.res?.length || 0), 0), '費用', m.cost.toFixed(4)); await m.close();
