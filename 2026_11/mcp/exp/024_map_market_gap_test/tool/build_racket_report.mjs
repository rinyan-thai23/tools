import fs from 'node:fs'; import path from 'node:path';
const D = path.resolve(path.dirname(process.argv[1]), '../data'), O = path.resolve(path.dirname(process.argv[1]), '../report/racket');
const T = JSON.parse(fs.readFileSync(path.join(D, 'racket_trends.json'), 'utf8')).data, SV = JSON.parse(fs.readFileSync(path.join(D, 'racket_demand.json'), 'utf8')).sv;
// 折れ線（Googleトレンド：5語を同じ目盛りで比べた指数）
const W = 720, H = 260, pad = 30, series = [['ピックルボール', 1, '#c4541c'], ['ボルダリング', 2, '#2f8a57'], ['フットサル', 3, '#5b7fa6'], ['パデル', 0, '#b3372f']];
const X = i => pad + i * (W - pad - 8) / (T.length - 1), Y = v => H - 24 - v * (H - 44) / 100;
let lines = ''; for (const [n, k, c] of series) lines += `<polyline fill="none" stroke="${c}" stroke-width="${n === 'ピックルボール' ? 3 : 1.8}" points="${T.map((p, i) => X(i).toFixed(1) + ',' + Y(p.values[k]).toFixed(1)).join(' ')}"/>`;
let ticks = ''; T.forEach((p, i) => { if (p.date_from.slice(5, 7) === '01') ticks += `<text x="${X(i).toFixed(0)}" y="${H - 6}" font-size="11" text-anchor="middle" fill="currentColor" opacity=".6">${p.date_from.slice(0, 4)}</text><line x1="${X(i).toFixed(0)}" x2="${X(i).toFixed(0)}" y1="14" y2="${H - 22}" stroke="currentColor" opacity=".1"/>`; });
const leg = series.map(([n, , c]) => `<span><i style="background:${c}"></i>${n}</span>`).join('');
const chart = `<div class="lg">${leg}</div><svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="検索の関心の推移" style="background:var(--card);border:1px solid var(--ln);border-radius:12px">${ticks}${lines}</svg>`;
// 検索回数の表
const g = k => SV.find(x => x.kw === k); const row = k => { const x = g(k); if (!x || !x.monthly.length) return ''; const m = x.monthly.slice(0, 12).reverse().map(y => y[2]); const a = m[0], b = m[m.length - 1]; return `<tr><td>${k}</td><td class="n">${a?.toLocaleString() ?? '—'}</td><td class="n"><b>${b?.toLocaleString() ?? '—'}</b></td><td class="n">${a && b ? (b / a).toFixed(1) + '倍' : '—'}</td></tr>`; };
const kwRows = ['ピックルボール', 'ピックルボール ラケット', 'ピックルボール ルール', 'ピックルボール 東京', 'ピックルボール コート', 'ピックルボール 体験', 'パデル', 'パデル ラケット', 'パデル 東京', 'パデル コート', 'パデル 体験', 'テニス コート', 'ボルダリング', 'テニススクール', 'フットサル コート'].map(row).join('');
const html = fs.readFileSync(path.join(O, '_template.html'), 'utf8').replace('__CHART__', chart).replace('__KWROWS__', kwRows);
fs.writeFileSync(path.join(O, 'index.html'), html); console.log('出力', html.length);
