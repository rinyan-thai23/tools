// 第1段階：英語（米国）・日本語（日本）・タイ語（タイ）の検索回数と広告単価。各$0.09
import fs from 'node:fs'; import path from 'node:path';
import {connect} from '../../../lib/mcp.mjs';
const D = path.resolve(path.dirname(process.argv[1]), '../data');
const load = f => fs.readFileSync(path.join(D, f), 'utf8').trim().split('\n').flatMap(l => { const [g, k] = l.split('|'); return k.split(',').map(x => ({g, kw: x.trim()})); });
const jobs = [['en', 'en.txt', 2840, 'en'], ['jp_th', 'jp_th.txt', 2392, 'ja'], ['th', 'th.txt', 2764, 'th']];
const m = await connect();
for (const [name, file, loc, lang] of jobs) { const cand = load(file); const r = await m.api('/v3/keywords_data/google_ads/search_volume/live', [{keywords: cand.map(c => c.kw), location_code: loc, language_code: lang}]);
  const by = Object.fromEntries((r.tasks?.[0]?.result || []).map(i => [i.keyword, i]));
  const x = cand.map(c => { const i = by[c.kw] || {}; return {...c, vol: i.search_volume ?? null, cpc: i.cpc ?? null, comp: i.competition ?? null, monthly: (i.monthly_searches || []).map(y => [y.year, y.month, y.search_volume])}; });
  fs.writeFileSync(path.join(D, 'vol_' + name + '.json'), JSON.stringify(x)); console.log(name, r.tasks?.[0]?.status_code, r.tasks?.[0]?.status_message, '語', x.length, 'データあり', x.filter(i => i.vol).length, '累計費用', m.cost.toFixed(4)); }
await m.close();
