// メンズ脱毛の店（クリニック・サロン）：地図検索（東京）→ 口コミ数の多い順12店 → 最低評価順20件。約$0.03
import fs from 'node:fs'; import path from 'node:path';
import {connect} from '../../../lib/mcp.mjs';
const out = path.resolve(path.dirname(process.argv[1]), '../data'); const sleep = ms => new Promise(r => setTimeout(r, ms)); const m = await connect();
const r = await m.api('/v3/serp/google/maps/live/advanced', [{keyword: 'メンズ脱毛', location_coordinate: '35.68,139.76,11z', language_code: 'ja', depth: 100}]);
const shops = (r.tasks?.[0]?.result?.[0]?.items || []).filter(i => i.cid && (i.rating?.votes_count || 0) >= 30).map(i => ({cid: i.cid, title: i.original_title || i.title, cat: i.category, rating: i.rating?.value, votes: i.rating?.votes_count, address: i.address}));
console.log('地図で見つかった店', (r.tasks?.[0]?.result?.[0]?.items || []).length, '／口コミ30件以上', shops.length);
const top = shops.sort((a, b) => b.votes - a.votes).slice(0, 12); const posted = [];
for (const s of top) { const p = await m.api('/v3/business_data/google/reviews/task_post', [{cid: s.cid, location_code: 2392, language_code: 'ja', depth: 20, sort_by: 'lowest_rating'}]); posted.push({s, id: p.tasks?.[0]?.id, res: null}); }
for (let k = 0; k < 60 && posted.some(p => p.id && !p.res); k++) { await sleep(4000);
  for (const p of posted.filter(p => p.id && !p.res)) { const g = await m.api(`/v3/business_data/google/reviews/task_get/${p.id}`, undefined, {method: 'GET'}); const t = g.tasks?.[0];
    if (t?.status_code === 20000) p.res = (t.result?.[0]?.items || []).map(x => ({star: x.rating?.value, text: (x.review_text || '').trim(), time: x.timestamp})); else if (t && ![20100, 40601, 40602].includes(t.status_code)) p.res = []; } }
fs.writeFileSync(path.join(out, 'maps_mens.json'), JSON.stringify({all: shops, top, reviews: posted.map(p => ({...p.s, items: p.res || []}))}));
console.log(top.map(s => `${s.title.slice(0, 18)}｜${s.cat}｜★${s.rating}(${s.votes})`).join('\n')); console.log('口コミ', posted.reduce((a, p) => a + (p.res?.length || 0), 0), '費用', m.cost.toFixed(4)); await m.close();
