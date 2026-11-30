import fs from 'node:fs'; import path from 'node:path';
import {connect} from '../../../lib/mcp.mjs';
const out = path.resolve(path.dirname(process.argv[1]), '../data'); const cand = JSON.parse(fs.readFileSync(path.join(out, 'cand.json')));
const m = await connect(); const r = await m.api('/v3/keywords_data/google_ads/search_volume/live', [{keywords: cand.map(c => c.kw), location_code: 2392, language_code: 'ja'}]);
const by = Object.fromEntries((r.tasks?.[0]?.result || []).map(i => [i.keyword, i])); 
const x = cand.map(c => { const i = by[c.kw] || {}; return {...c, vol: i.search_volume ?? null, cpc: i.cpc ?? null, comp: i.competition ?? null, monthly: (i.monthly_searches || []).map(y => [y.year, y.month, y.search_volume])}; });
fs.writeFileSync(path.join(out, 'volumes.json'), JSON.stringify(x)); console.log(r.tasks?.[0]?.status_code, '語', x.length, 'データあり', x.filter(i => i.vol).length, '費用', m.cost.toFixed(4)); await m.close();
