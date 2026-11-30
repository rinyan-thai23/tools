import fs from 'node:fs'; import path from 'node:path';
import {connect} from '../../../lib/mcp.mjs';
const D = path.resolve(path.dirname(process.argv[1]), '../data/en_issue');
const cand = fs.readFileSync(path.join(D, 'cand_en.txt'), 'utf8').trim().split('\n').flatMap(l => { const [g, k] = l.split('|'); return k.split(',').map(x => { const [jp, en] = x.split('='); return {group: g, jp: jp.trim(), en: en.trim()}; }); });
const m = await connect(); const r = await m.api('/v3/keywords_data/google_ads/search_volume/live', [{keywords: cand.map(c => c.jp), location_code: 2392, language_code: 'ja'}]);
const by = Object.fromEntries((r.tasks?.[0]?.result || []).map(i => [i.keyword, i]));
const x = cand.map(c => { const i = by[c.jp] || {}; return {...c, vol: i.search_volume ?? null, cpc: i.cpc ?? null, monthly: (i.monthly_searches || []).map(y => [y.year, y.month, y.search_volume])}; });
fs.writeFileSync(path.join(D, 'volumes.json'), JSON.stringify(x)); console.log(r.tasks?.[0]?.status_code, '語', x.length, 'データあり', x.filter(i => i.vol).length, '費用', m.cost.toFixed(4)); await m.close();
