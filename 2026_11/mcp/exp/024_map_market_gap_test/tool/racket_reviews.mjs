// パデル／ピックルボールの実在施設の口コミを全件（新しい順、最大300件/店）。見込み約$0.12
import fs from 'node:fs'; import path from 'node:path';
import {connect} from '../../../lib/mcp.mjs';
const out = path.resolve(path.dirname(process.argv[1]), '../data'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const raw = JSON.parse(fs.readFileSync(path.join(out, 'racket_maps_raw.json'))).all; const seen = {};
for (const a of Object.values(raw)) for (const s of a) seen[s.cid] = s;
const bad = /人材派遣|衣料品|ゴルフ場|鍼灸|スポーツ用品店/; const re = /パデル|padel|ピックル|pickle/i;
const shops = Object.values(seen).filter(s => re.test(s.title) && !bad.test(s.cat || '') && !/ピックル株式会社|ブティック|Dink Lounge/.test(s.title) && (s.votes || 0) >= 1).map(s => ({...s, sport: /パデル|padel/i.test(s.title + (s.cat || '')) ? 'パデル' : 'ピックルボール'}));
fs.writeFileSync(path.join(out, 'racket_shops.json'), JSON.stringify(shops)); console.log('対象', shops.length, '店 / 口コミ合計', shops.reduce((a, s) => a + s.votes, 0));
const m = await connect(); const jobs = [];
for (const s of shops) { const depth = Math.min(300, Math.ceil(s.votes / 10) * 10); const p = await m.api('/v3/business_data/google/reviews/task_post', [{cid: s.cid, location_code: 2392, language_code: 'ja', depth, sort_by: 'newest'}]); jobs.push({s, id: p.tasks?.[0]?.id, res: null}); }
for (let r = 0; r < 80 && jobs.some(j => j.id && !j.res); r++) { await sleep(4000);
  for (const j of jobs.filter(j => j.id && !j.res)) { const g = await m.api(`/v3/business_data/google/reviews/task_get/${j.id}`, undefined, {method: 'GET'}); const t = g.tasks?.[0];
    if (t?.status_code === 20000) j.res = (t.result?.[0]?.items || []).map(x => ({star: x.rating?.value, text: (x.review_text || '').trim(), time: x.timestamp, replied: !!x.owner_answer}));
    else if (t && ![20100, 40601, 40602].includes(t.status_code)) j.res = []; } }
fs.writeFileSync(path.join(out, 'racket_reviews_raw.json'), JSON.stringify(jobs.map(j => ({cid: j.s.cid, title: j.s.title, sport: j.s.sport, votes: j.s.votes, items: j.res || []}))));
console.log('取得', jobs.reduce((a, j) => a + (j.res?.length || 0), 0), '件 / 費用', m.cost.toFixed(4)); await m.close();
