// 閉店 vs 続いている：数字の比較（API不使用）。時期をそろえた版も出す。 node analyze_cafe.mjs
import fs from 'node:fs'; import path from 'node:path';
const here = path.dirname(new URL(import.meta.url).pathname);
const d = JSON.parse(fs.readFileSync(path.join(here, '../_local_raw/reviews_raw.json')));
const sel = fs.readFileSync(path.join(here, '../data/selection.csv'), 'utf8').replace(/^\ufeff/, '').trim().split('\n').slice(1).map(l => l.split(',')); const votesOf = Object.fromEntries(sel.map(r => [r[5], +r[2]]));
const T = r => Date.parse(r.time?.replace(' +00:00', 'Z').replace(' ', 'T'));
const mean = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN, med = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
const stat = (name, shops, filt = () => true) => { const it = shops.flatMap(s => s.items.filter(filt)); const t = it.filter(i => i.text);
  const dist = [1, 2, 3, 4, 5].map(k => it.filter(i => i.star === k).length);
  return `${name}｜店${shops.filter(s => s.items.some(filt)).length} 口コミ${it.length} 平均★${mean(it.map(i => i.star)).toFixed(2)} ★1-2 ${(100 * (dist[0] + dist[1]) / it.length).toFixed(1)}% ★5 ${(100 * dist[4] / it.length).toFixed(0)}% 本文あり${(100 * t.length / it.length).toFixed(0)}% 本文長(中央)${med(t.map(i => i.text.length))}字 返信${(100 * it.filter(i => i.replied).length / it.length).toFixed(1)}%`; };
const G = g => d.filter(r => r.group === g && r.items.length);
for (const [lab, f] of [['全期間(新しい順100件)', () => true], ['2022-01〜2024-12（時期そろえ）', i => { const y = (i.time || '').slice(0, 4); return y >= '2022' && y <= '2024'; }], ['2023-01〜2024-12', i => { const y = (i.time || '').slice(0, 4); return y >= '2023' && y <= '2024'; }]]) { console.log('\n■ ' + lab); console.log(stat('閉店  ', G('完全閉店'), f)); console.log(stat('続いている', G('続いている'), f)); }
// 閉店店：最後の口コミの時期、最後の20件 vs その前
console.log('\n■ 閉店店の「最後の口コミ」の年');
const last = G('完全閉店').map(s => Math.max(...s.items.map(T))).map(t => new Date(t).getUTCFullYear()); console.log(JSON.stringify(last.reduce((o, y) => ((o[y] = (o[y] || 0) + 1), o), {})));
// 各店の「最新の口コミから遡って10件」の★平均 vs それ以前
const tail = [], earlier = [];
for (const s of G('完全閉店')) { const it = [...s.items].sort((a, b) => T(b) - T(a)); if (it.length >= 20) { tail.push(mean(it.slice(0, 10).map(i => i.star))); earlier.push(mean(it.slice(10).map(i => i.star))); } }
console.log(`\n■ 閉店店（20件以上の${tail.length}店）：最後の10件の平均★ ${mean(tail).toFixed(2)} ／ それ以前 ${mean(earlier).toFixed(2)}`);
const tailC = [], earlierC = [];
for (const s of G('続いている')) { const it = [...s.items].sort((a, b) => T(b) - T(a)); if (it.length >= 20) { tailC.push(mean(it.slice(0, 10).map(i => i.star))); earlierC.push(mean(it.slice(10).map(i => i.star))); } }
console.log(`続いている店（20件以上の${tailC.length}店）：直近10件 ${mean(tailC).toFixed(2)} ／ それ以前 ${mean(earlierC).toFixed(2)}`);
// 口コミのペース（年あたり件数）：最初と最後の口コミの間
const pace = shops => shops.filter(s => s.items.length >= 20).map(s => { const ts = s.items.map(T); const yrs = (Math.max(...ts) - Math.min(...ts)) / 3.15e10; return s.items.length / Math.max(yrs, 0.25); });
console.log(`\n■ 口コミのペース（件/年、20件以上の店）中央値：閉店 ${med(pace(G('完全閉店'))).toFixed(1)}（${pace(G('完全閉店')).length}店）／続いている ${med(pace(G('続いている'))).toFixed(1)}（${pace(G('続いている')).length}店）`);
// 返信率（店主が返信しているか）
const rep = shops => shops.map(s => s.items.filter(i => i.replied).length / s.items.length);
console.log(`■ 店主の返信がある口コミ割合（店ごと中央値）：閉店 ${(100 * med(rep(G('完全閉店')))).toFixed(0)}% ／ 続いている ${(100 * med(rep(G('続いている')))).toFixed(0)}%`);
console.log(`■ 返信を1件でもした店：閉店 ${G('完全閉店').filter(s => s.items.some(i => i.replied)).length}/${G('完全閉店').length} ／ 続いている ${G('続いている').filter(s => s.items.some(i => i.replied)).length}/${G('続いている').length}`);
