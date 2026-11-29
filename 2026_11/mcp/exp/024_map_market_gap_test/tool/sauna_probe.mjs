// サウナの店リスト(100店)と、上位3店の口コミ(最低評価順30件)を取る
import fs from 'node:fs'; import path from 'node:path';
import {connect} from '../../../lib/mcp.mjs';
const out = path.resolve(path.dirname(process.argv[1]), '../data'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const m = await connect();
const r = await m.api('/v3/business_data/business_listings/search/live', [{categories: ['sauna'], location_coordinate: '35.68,139.76,25', limit: 100,
  filters: [['address_info.country_code', '=', 'JP'], 'and', ['rating.votes_count', '>=', 20]], order_by: ['rating.votes_count,desc']}]);
const x = r.tasks?.[0]?.result?.[0]; const items = (x?.items || []).map(i => ({cid: i.cid, title: i.original_title || i.title, rating: i.rating?.value, votes: i.rating?.votes_count, city: i.address_info?.city, borough: i.address_info?.borough, address: i.address, category: i.category, additional: i.additional_categories, lat: i.latitude, lng: i.longitude}));
fs.writeFileSync(path.join(out, 'sauna_list.json'), JSON.stringify({total: x?.total_count, items}));
console.log('総数', x?.total_count, '取得', items.length, '費用', m.cost.toFixed(4));
const top = items.slice(0, 3); const posted = [];
for (const s of top) { const p = await m.api('/v3/business_data/google/reviews/task_post', [{cid: s.cid, location_code: 2392, language_code: 'ja', depth: 30, sort_by: 'lowest_rating'}]); posted.push({s, id: p.tasks?.[0]?.id}); }
const res = [];
for (const p of posted) { let it = null; for (let i = 0; i < 40; i++) { await sleep(3000); const g = await m.api(`/v3/business_data/google/reviews/task_get/${p.id}`, undefined, {method: 'GET'}); const t = g.tasks?.[0]; if (t?.status_code === 20000) { it = t.result?.[0]; break; } if (t && ![20100, 40601, 40602].includes(t.status_code)) break; }
  res.push({shop: p.s.title, votes: p.s.votes, got: it?.items?.length ?? 0, stars: (it?.items || []).map(r => r.rating?.value).join(''), items: (it?.items || []).map(r => ({star: r.rating?.value, text: (r.review_text || '').slice(0, 400), time: r.timestamp})) }); }
fs.writeFileSync(path.join(out, 'sauna_reviews_probe.json'), JSON.stringify(res));
console.log(res.map(r => `${r.shop.slice(0, 20)}｜${r.votes}件中 取れた${r.got}｜星 ${r.stars}`).join('\n')); console.log('費用合計', m.cost.toFixed(4)); await m.close();
