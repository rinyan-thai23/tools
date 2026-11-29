// サウナ専業(口コミ20件以上)の口コミ：最低評価順20件＋最高評価順10件。生データを先に保存。見込み約$0.28
import fs from 'node:fs'; import path from 'node:path';
import {connect} from '../../../lib/mcp.mjs';
const out = path.resolve(path.dirname(process.argv[1]), '../data'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const shops = JSON.parse(fs.readFileSync(path.join(out, 'sauna_specialist.json'))).filter(s => s.votes >= 20);
const m = await connect(); const jobs = [];
for (const s of shops) for (const [sort, depth] of [['lowest_rating', 20], ['highest_rating', 10]]) {
  const p = await m.api('/v3/business_data/google/reviews/task_post', [{cid: s.cid, location_code: 2392, language_code: 'ja', depth, sort_by: sort}]);
  jobs.push({cid: s.cid, sort, id: p.tasks?.[0]?.id, res: null, tries: 0}); }
console.log('投入', jobs.length, '費用', m.cost.toFixed(4));
for (let round = 0; round < 80 && jobs.some(j => j.id && !j.res); round++) { await sleep(4000);
  for (const j of jobs.filter(j => j.id && !j.res)) { const g = await m.api(`/v3/business_data/google/reviews/task_get/${j.id}`, undefined, {method: 'GET'}); const t = g.tasks?.[0];
    if (t?.status_code === 20000) j.res = (t.result?.[0]?.items || []).map(r => ({star: r.rating?.value, text: (r.review_text || '').trim(), time: r.timestamp, replied: !!r.owner_answer}));
    else if (t && ![20100, 40601, 40602].includes(t.status_code)) j.res = []; } }
fs.writeFileSync(path.join(out, 'sauna_reviews_raw.json'), JSON.stringify(jobs.map(({cid, sort, res}) => ({cid, sort, items: res || []}))));
console.log('完了', jobs.filter(j => j.res).length, '/', jobs.length, '口コミ', jobs.reduce((s, j) => s + (j.res?.length || 0), 0), '費用', m.cost.toFixed(4)); await m.close();
