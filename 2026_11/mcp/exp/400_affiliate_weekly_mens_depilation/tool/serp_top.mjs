// 検索結果の上位：8語。organic live advanced（resolve付き、1語約$0.004、1〜2分）
import fs from 'node:fs'; import path from 'node:path';
import {connect} from '../../../lib/mcp.mjs';
const out = path.resolve(path.dirname(process.argv[1]), '../data'); const m = await connect();
const kws = ['メンズ脱毛 おすすめ', 'ヒゲ脱毛 おすすめ', '髭脱毛 しないほうがいい', '髭脱毛 後悔', '髭脱毛 何回', 'メンズ脱毛 医療', 'メンズ 全身 脱毛', '髭 永久脱毛'];
const res = await Promise.all(kws.map(async kw => { try { const r = await m.api('/v3/serp/google/organic/live/advanced', [{keyword: kw, location_code: 2392, language_code: 'ja', device: 'desktop', depth: 10, resolve_goto_urls: true, resolve_poisoned_results: true}]);
  const t = r.tasks?.[0]; const it = (t?.result?.[0]?.items || []).filter(i => i.type === 'organic').map(i => ({rank: i.rank_group, domain: (i.domain || '').replace(/^www\./, ''), title: i.title, url: i.url}));
  const feats = [...new Set((t?.result?.[0]?.items || []).map(i => i.type))]; return {kw, status: t?.status_code, items: it, feats}; } catch (e) { return {kw, status: 'ERR ' + e.message.slice(0, 80), items: [], feats: []}; } }));
fs.writeFileSync(path.join(out, 'serp_top_raw.json'), JSON.stringify({cost: m.cost, res}));
for (const r of res) { console.log('\n##', r.kw, r.status, 'organic', r.items.length, '| 特殊枠', r.feats.filter(f => f !== 'organic').join(',')); r.items.forEach(i => console.log(' ', i.rank, i.domain, '|', (i.title || '').slice(0, 40))); }
console.log('費用', m.cost.toFixed(4)); await m.close();
