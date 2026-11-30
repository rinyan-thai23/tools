// 候補語の12か月の検索回数と広告単価（google_ads/search_volume、$0.09、最大1000語）
import fs from 'node:fs'; import path from 'node:path';
import {connect} from '../../../lib/mcp.mjs';
const out = path.resolve(path.dirname(process.argv[1]), '../data'); const cand = JSON.parse(fs.readFileSync(path.join(out, 'cand.json')));
const m = await connect(); const r = await m.api('/v3/keywords_data/google_ads/search_volume/live', [{keywords: cand.map(c => c.kw), location_code: 2392, language_code: 'ja'}]);
const res = r.tasks?.[0]?.result || []; const g = Object.fromEntries(cand.map(c => [c.kw, c.g]));
const x = res.map(i => ({kw: i.keyword, genre: g[i.keyword], vol: i.search_volume, cpc: i.cpc, comp: i.competition, monthly: (i.monthly_searches || []).map(y => [y.year, y.month, y.search_volume])}));
fs.writeFileSync(path.join(out, 'rising_raw.json'), JSON.stringify(x)); console.log(r.tasks?.[0]?.status_code, '返却', x.length, '／データあり', x.filter(i => i.vol).length, '費用', m.cost.toFixed(4)); await m.close();
