// 口コミを取る（google/reviews）。使い方：NODE_USE_ENV_PROXY=1 node tool/reviews.mjs <設定名> [--go] [--refetch]
// A型：口コミ n件以上の店から、plans（例：最低評価順20件＋最高評価順10件）。 lowest_rating で★1だけが取れる（不満探しに最適）
// B型：先行施設の全件（newest、1店最大 max 件）。
// 本文は _local_raw/（gitignore）に保存。リポジトリには入れない。取れた件数だけ reviews_meta.json に残す。
import fs from 'node:fs';
import {parseArgs, loadConfig, dataPath, rawPath, readJson, writeJson, showEstimate, logCost, dfs, sleep, PRICE} from './lib.mjs';

const args = parseArgs(); const cfg = loadConfig(args._[0]); const R = cfg.reviews;
const shops = readJson(dataPath(cfg, 'shops.json')); if (!shops) { console.log('先に define.mjs で shops.json を作る'); process.exit(1); }
const targets = shops.filter(s => (s.votes || 0) >= (R.min_votes ?? 1));
const plansFor = s => (R.plans || [{sort: 'newest', depth: 'all'}]).map(p => ({sort: p.sort, depth: p.depth === 'all' ? Math.min(R.max_depth || 300, Math.ceil(s.votes / 10) * 10) : p.depth}));
const rawFile = rawPath(cfg, 'reviews_raw.json'); const done = args.refetch ? [] : readJson(rawFile, []);
const doneKey = new Set(done.filter(d => d.items.length).map(d => d.cid + '|' + d.sort));
const jobsPlan = []; for (const s of targets) for (const p of plansFor(s)) if (!doneKey.has(s.cid + '|' + p.sort)) jobsPlan.push({cid: s.cid, sort: p.sort, depth: p.depth});
const usd = jobsPlan.reduce((a, j) => a + Math.ceil(j.depth / 10) * PRICE.review_per10, 0);
showEstimate(cfg, '口コミ', [{what: `口コミ（${(R.plans || [{sort: 'newest'}]).map(p => p.sort + (p.depth === 'all' ? '全件' : p.depth + '件')).join('＋')}）`, n: `${targets.length}店・${jobsPlan.length}取得（取得済みはスキップ ${done.length}）`, usd,
  note: '10件ごと$0.00075。初回の取得失敗の課金は確認できない場合がある。'}], args);

const m = await dfs(); const jobs = [];
for (const j of jobsPlan) { const p = await m.api('/v3/business_data/google/reviews/task_post', [{cid: j.cid, location_code: cfg.area.location_code || 2392, language_code: cfg.area.language_code || 'ja', depth: j.depth, sort_by: j.sort}]); jobs.push({...j, id: p.tasks?.[0]?.id, res: null}); }
console.log('投入', jobs.length, '費用', m.cost.toFixed(4));
for (let round = 0; round < 90 && jobs.some(j => j.id && !j.res); round++) {
  await sleep(4000);
  for (const j of jobs.filter(j => j.id && !j.res)) {
    const g = await m.api(`/v3/business_data/google/reviews/task_get/${j.id}`, undefined, {method: 'GET'}); const t = g.tasks?.[0];
    if (t?.status_code === 20000) j.res = (t.result?.[0]?.items || []).map(r => ({star: r.rating?.value, text: (r.review_text || '').trim(), time: r.timestamp, replied: !!r.owner_answer}));
    else if (t && ![20100, 40601, 40602].includes(t.status_code)) j.res = [];
  }
}
const merged = [...done.filter(d => !jobs.some(j => j.cid === d.cid && j.sort === d.sort)), ...jobs.map(j => ({cid: j.cid, sort: j.sort, items: j.res || []}))];
fs.writeFileSync(rawFile, JSON.stringify(merged));
const meta = {fetched_at: new Date().toISOString(), shops: new Set(merged.map(d => d.cid)).size, reviews: merged.reduce((a, d) => a + d.items.length, 0), by_sort: {}, empty_jobs: merged.filter(d => !d.items.length).length};
for (const d of merged) meta.by_sort[d.sort] = (meta.by_sort[d.sort] || 0) + d.items.length;
writeJson(dataPath(cfg, 'reviews_meta.json'), meta);
console.log('完了', jobs.filter(j => j.res).length, '/', jobs.length, '口コミ', meta.reviews, '空の取得', meta.empty_jobs);
logCost(cfg, {step: 'reviews', service: 'google/reviews', estUsd: usd, actualUsd: m.cost, note: `${jobs.length}取得 ${meta.reviews}件`});
await m.close();
