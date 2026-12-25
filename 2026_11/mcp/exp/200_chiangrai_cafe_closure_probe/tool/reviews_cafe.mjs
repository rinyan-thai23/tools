// 口コミ取得（案A）：閉店41店＋比較41店（同じ口コミ帯・cid順で決定）、新しい順・1店最大100件。
// 使い方：NODE_USE_ENV_PROXY=1 node reviews_cafe.mjs pilot   ／   NODE_USE_ENV_PROXY=1 node reviews_cafe.mjs full
// 本文は _local_raw/（gitignore）。費用は cost_log.tsv。予算 $0.35 を超えそうなら止める。
import fs from 'node:fs';
import path from 'node:path';
const here = path.dirname(new URL(import.meta.url).pathname), raw = path.join(here, '../_local_raw'), data = path.join(here, '../data');
const LOG = path.join(here, '../../../business_research/cost_log.tsv'), BUDGET = 0.35, sleep = ms => new Promise(r => setTimeout(r, ms));
const mode = process.argv[2] || 'pilot';
// ---- 選ぶ（決定的：口コミ帯ごとに、cid順で先頭から）----
const lines = fs.readFileSync(path.join(data, 'cafes.csv'), 'utf8').replace(/^\ufeff/, '').trim().split('\n'); const head = lines[0].split(',').map(s => s.replace(/"/g, ''));
const parse = l => { const o = []; let cur = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === ',' && !q) { o.push(cur); cur = ''; } else cur += ch; } o.push(cur); return Object.fromEntries(head.map((h, i) => [h, o[i]])); };
const rows = lines.slice(1).map(parse).map(r => ({name: r['店名'], status: r['状況'], votes: +r['口コミ数'], cid: r['cid'], place_id: r['place_id']}));
const bands = [[10, 19], [20, 49], [50, 99], [100, 1e9]], bandOf = v => bands.findIndex(([a, b]) => v >= a && v <= b);
const closed = rows.filter(r => r.status === 'closed_forever' && r.votes >= 10).sort((a, b) => a.cid.localeCompare(b.cid));
const cont = rows.filter(r => ['open', 'close'].includes(r.status) && r.votes >= 10).sort((a, b) => a.cid.localeCompare(b.cid));
const comp = []; bands.forEach((_, bi) => { const n = closed.filter(r => bandOf(r.votes) === bi).length; comp.push(...cont.filter(r => bandOf(r.votes) === bi).slice(0, n)); });
const sel = [...closed.map(r => ({...r, group: '完全閉店'})), ...comp.map(r => ({...r, group: '続いている'}))].map(r => ({...r, band: bandOf(r.votes), depth: Math.ceil(Math.min(r.votes, 100) / 10) * 10}));
fs.writeFileSync(path.join(data, 'selection.csv'), '\ufeffgroup,band,votes,depth,status,cid,place_id\n' + sel.map(r => [r.group, r.band, r.votes, r.depth, r.status, r.cid, r.place_id].join(',')).join('\n') + '\n');
const estAll = sel.reduce((s, r) => s + r.depth / 10 * 0.00075, 0);
console.log('選んだ店', sel.length, '（閉店', closed.length, '／比較', comp.length, '）見積り$' + estAll.toFixed(4));
// ---- 取得 ----
const targets = mode === 'pilot' ? [sel.filter(r => r.group === '完全閉店').sort((a, b) => a.votes - b.votes)[0]] : sel;
const file = path.join(raw, 'reviews_raw.json'); const done = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : [];
const todo = targets.filter(t => !done.some(d => d.cid === t.cid && d.items.length));
let spent = 0; const post = async (body, p, method = 'POST') => { const r = await fetch('https://api.dataforseo.com' + p, {method, headers: {'content-type': 'application/json'}, body: method === 'POST' ? JSON.stringify(body) : undefined}); const j = await r.json(); spent += j.cost || 0; return j; };
const jobs = [];
for (const t of todo) { const j = await post([{cid: t.cid, location_code: 2764, language_code: 'th', depth: t.depth, sort_by: 'newest'}], '/v3/business_data/google/reviews/task_post'); const tk = j.tasks?.[0];
  jobs.push({t, id: tk?.id, status: tk?.status_code, msg: tk?.status_message, res: null}); if (spent > BUDGET) { console.log('予算超過の恐れ。止める'); break; } }
console.log('投入', jobs.length, '費用', spent.toFixed(4), jobs.slice(0, 2).map(j => j.status + ' ' + j.msg).join(' | '));
for (let round = 0; round < 90 && jobs.some(j => j.id && !j.res); round++) { await sleep(4000);
  for (const j of jobs.filter(j => j.id && !j.res)) { const g = await post(null, `/v3/business_data/google/reviews/task_get/${j.id}`, 'GET'); const t = g.tasks?.[0];
    if (t?.status_code === 20000) j.res = (t.result?.[0]?.items || []).map(r => ({star: r.rating?.value, text: (r.review_text || '').trim(), time: r.timestamp, replied: !!r.owner_answer, lang: r.original_language || null}));
    else if (t && ![20100, 40601, 40602].includes(t.status_code)) { j.res = []; j.err = t.status_code + ' ' + t.status_message; } } }
const merged = [...done.filter(d => !jobs.some(j => j.t.cid === d.cid)), ...jobs.map(j => ({cid: j.t.cid, group: j.t.group, depth: j.t.depth, items: j.res || [], err: j.err}))];
fs.writeFileSync(file, JSON.stringify(merged));
const n = jobs.reduce((s, j) => s + (j.res?.length || 0), 0);
fs.appendFileSync(LOG, [new Date().toISOString().slice(0, 16), 'chiangrai_cafe', 'reviews_' + mode, 'google/reviews', mode === 'full' ? estAll.toFixed(4) : '', spent.toFixed(4), '', `${jobs.length}店 ${n}件 空${jobs.filter(j => !j.res?.length).length}`].join('\t') + '\n');
console.log(mode, '完了', jobs.filter(j => j.res?.length).length, '/', jobs.length, '店、口コミ', n, '件、費用$' + spent.toFixed(4));
if (mode === 'pilot') { const x = merged.find(d => d.items.length); if (x) console.log('試運転：件数', x.items.length, '星', x.items.slice(0, 5).map(i => i.star).join(','), '本文あり', x.items.filter(i => i.text).length, '言語', [...new Set(x.items.map(i => i.lang))].join(',')); }
