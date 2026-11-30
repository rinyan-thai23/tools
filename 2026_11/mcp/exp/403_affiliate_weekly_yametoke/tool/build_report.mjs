import fs from 'node:fs'; import path from 'node:path';
const D = path.resolve(path.dirname(process.argv[1]), '../data'), O = path.resolve(path.dirname(process.argv[1]), '../report');
const J = f => JSON.parse(fs.readFileSync(path.join(D, f), 'utf8')); const yen = 150;
const V = J('volumes.json'), S = J('serp403_rows.json');
const f = x => x == null ? '—' : x.toLocaleString();
const serpRows = S.sort((a, b) => b.easy - a.easy || b.vol - a.vol).map(r => `<tr><td>${r.kw}</td><td>${r.type}</td><td class="n">${f(r.vol)}</td><td class="n">${r.cpc ? '約' + Math.round(r.cpc * yen).toLocaleString() + '円' : '—'}</td><td class="n"><b>${r.easy}%</b></td><td class="n">${r.aff}%</td><td class="n">${r.small}／${r.ugc}／${r.strong}</td></tr>`).join('');
const G = {}; V.forEach(x => { const g = G[x.genre] = G[x.genre] || {不安: 0, 評判: 0, 乗り換え: 0, 比較: 0, おすすめ: 0}; g[x.type] += x.vol || 0; });
const map = Object.entries(G).map(([g, o]) => ({g, ...o, sum: o.不安 + o.評判 + o.乗り換え + o.比較})).sort((a, b) => b.sum - a.sum).map(o => {
  const mx = Math.max(o.不安, o.評判, o.乗り換え, o.比較); const main = mx < 50 ? 'まだ検索が少ない' : o.不安 === mx ? 'やめとけ・不安' : o.比較 === mx ? '比較' : o.乗り換え === mx ? '乗り換え・解約' : '評判・口コミ';
  return `<tr><td>${o.g}</td><td class="n">${f(o.不安)}</td><td class="n">${f(o.評判)}</td><td class="n">${f(o.乗り換え)}</td><td class="n">${f(o.比較)}</td><td class="n">${f(o.おすすめ)}</td><td>${main}</td></tr>`; }).join('');
const html = fs.readFileSync(path.join(O, '_template.html'), 'utf8').replace('__SERP__', serpRows).replace('__MAP__', map);
fs.writeFileSync(path.join(O, 'index.html'), html); console.log('出力', html.length);
