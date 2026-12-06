// 工程6：入りやすさ判定。UGC＝みんなが書くサイト（私の分類）。弱いドメイン＝被リンク由来のrank≤250。強い＝rank≥500のUGC以外
import fs from 'node:fs';
const d = new URL('../data/', import.meta.url);
const rd = f => JSON.parse(fs.readFileSync(new URL(f, d), 'utf8')); const S = {...rd('s5_serp.json'), ...rd('s5_serp_nodata.json')}, RK = Object.fromEntries([...rd('s5b_ranks.json').tasks[0].result[0].items, ...rd('s5c_ranks.json').tasks[0].result[0].items].map(i => [i.target, i.rank]));
const T = Object.fromEntries(JSON.parse(fs.readFileSync(new URL('s3_x_table.json', d), 'utf8')).map(o => [o.x, o]));
const UGC = /^(detail\.chiebukuro\.yahoo\.co\.jp|chiebukuro\.yahoo\.co\.jp|note\.com|youtube\.com|komachi\.yomiuri\.co\.jp|ameblo\.jp|instagram\.com|milltalk\.jp|reddit\.com|cosme\.net|x\.com|twitter\.com|lemon8-app\.com|facebook\.com|jp\.quora\.com|bbs\.kakaku\.com|5ch\.net|.*\.5ch\.net|blog\.livedoor\.jp|.*\.hatenablog\.com|.*\.hatenablog\.jp|b\.hatena\.ne\.jp|anond\.hatelabo\.jp|fc2\.com|.*\.fc2\.com|oshiete\.goo\.ne\.jp|okwave\.jp|tiktok\.com|pinterest\.com|.*\.jugem\.jp|lipscosme\.com|blog\.goo\.ne\.jp|plaza\.rakuten\.co\.jp|mixi\.jp|ameblo\.jp)$/;
const rows = [];
for (const [kw, v] of Object.entries(S)) {
  const org = v.items.filter(i => i.type === 'organic' && i.domain).map(i => ({dom: i.domain.replace(/^www\./, ''), rank: i.rank}));
  const n = org.length; if (!n) continue;
  let ugc = 0, weak = 0, strong = 0;
  for (const o of org) { const r = RK[o.dom] ?? 0; if (UGC.test(o.dom)) ugc++; else if (r <= 250) weak++; else if (r >= 500) strong++; }
  const t = T[v.x] || {};
  rows.push({kw, x: v.x, vol: (t.a || 0) + (t.b || 0), n, ugc, weak, strong, easy: +((ugc + weak) / n).toFixed(2), ai: v.items.some(i => i.type === 'ai_overview'), top: org.slice(0, 3).map(o => o.dom)});
}
fs.writeFileSync(new URL('s6_judged.json', d), JSON.stringify(rows));
const hit = rows.filter(r => r.easy >= 0.7 && r.strong <= 2).sort((a, b) => b.easy - a.easy || b.vol - a.vol);
console.log('判定', rows.length, '／狙い目(入りやすさ70%以上・強い企業2以下)', hit.length);
console.log(hit.map(r => `${r.kw}|${r.vol}|入${r.easy}|ugc${r.ugc}弱${r.weak}強${r.strong}/${r.n}${r.ai ? '|AI' : ''}`).join('\n'));
console.log('--- 参考 掃除機 ---', JSON.stringify(rows.find(r => r.x === '掃除機')));
const dist = {}; rows.forEach(r => { const k = r.easy >= .8 ? '80+' : r.easy >= .6 ? '60-79' : r.easy >= .4 ? '40-59' : '<40'; dist[k] = (dist[k] || 0) + 1; }); console.log(dist);
