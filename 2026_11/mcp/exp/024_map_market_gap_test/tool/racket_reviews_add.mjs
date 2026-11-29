import fs from 'node:fs'; import path from 'node:path';
import {connect} from '../../../lib/mcp.mjs';
const out = path.resolve(path.dirname(process.argv[1]), '../data'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const raw = JSON.parse(fs.readFileSync(path.join(out, 'racket_maps_raw.json'))).all; const seen = {}; for (const a of Object.values(raw)) for (const s of a) seen[s.cid] = s;
const have = new Set(JSON.parse(fs.readFileSync(path.join(out, 'racket_shops.json'))).map(s => s.cid));
const add = Object.values(seen).filter(s => !have.has(s.cid) && /ピックルボールコート|パデルコート|パデルクラブ/.test(s.cat || '') && (s.votes || 0) >= 1).map(s => ({...s, sport: /パデル/.test(s.cat) ? 'パデル' : 'ピックルボール'}));
console.log('追加', add.length, add.map(s => s.title.slice(0, 16) + '(' + s.votes + ')').join(' / '));
const m = await connect(); const jobs = [];
for (const s of add) { const depth = Math.min(300, Math.ceil(s.votes / 10) * 10); const p = await m.api('/v3/business_data/google/reviews/task_post', [{cid: s.cid, location_code: 2392, language_code: 'ja', depth, sort_by: 'newest'}]); jobs.push({s, id: p.tasks?.[0]?.id, res: null}); }
for (let r = 0; r < 80 && jobs.some(j => j.id && !j.res); r++) { await sleep(4000);
  for (const j of jobs.filter(j => j.id && !j.res)) { const g = await m.api(`/v3/business_data/google/reviews/task_get/${j.id}`, undefined, {method: 'GET'}); const t = g.tasks?.[0];
    if (t?.status_code === 20000) j.res = (t.result?.[0]?.items || []).map(x => ({star: x.rating?.value, text: (x.review_text || '').trim(), time: x.timestamp, replied: !!x.owner_answer}));
    else if (t && ![20100, 40601, 40602].includes(t.status_code)) j.res = []; } }
const prev = JSON.parse(fs.readFileSync(path.join(out, 'racket_reviews_raw.json')));
const all = [...prev, ...jobs.map(j => ({cid: j.s.cid, title: j.s.title, sport: j.s.sport, votes: j.s.votes, items: j.res || []}))];
fs.writeFileSync(path.join(out, 'racket_reviews_raw.json'), JSON.stringify(all));
fs.writeFileSync(path.join(out, 'racket_shops.json'), JSON.stringify([...JSON.parse(fs.readFileSync(path.join(out, 'racket_shops.json'))), ...add]));
console.log('追加取得', jobs.reduce((a, j) => a + (j.res?.length || 0), 0), '件／合計', all.reduce((a, j) => a + j.items.length, 0), '件／費用', m.cost.toFixed(4)); await m.close();
