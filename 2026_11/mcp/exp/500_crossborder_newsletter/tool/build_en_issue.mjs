import fs from 'node:fs'; import path from 'node:path';
const D = path.resolve(path.dirname(process.argv[1]), '../data/en_issue'), O = path.resolve(path.dirname(process.argv[1]), '../report/en');
const R = JSON.parse(fs.readFileSync(path.join(D, 'rows.json'), 'utf8')), Y = JSON.parse(fs.readFileSync(path.join(D, 'yoy_rows.json'), 'utf8'));
const items = R.filter(r => r.l >= 3000 && r.g >= 1.3 && Y[r.jp]?.yoy && !/brands/.test(r.group)).sort((a, b) => b.g - a.g);
const verdict = y => y >= 1.3 ? 'Real growth' : y >= 0.9 ? 'Flat / seasonal' : 'Cooling';
const rows = items.map(r => `<tr><td>${r.en}<br><span class="jp">${r.jp}</span></td><td class="n">${r.l.toLocaleString()}</td><td class="n">${r.g.toFixed(2)}×</td><td class="n"><b>${Y[r.jp].yoy.toFixed(2)}×</b></td><td class="v ${verdict(Y[r.jp].yoy) === 'Real growth' ? 'g' : verdict(Y[r.jp].yoy) === 'Cooling' ? 'r' : ''}">${verdict(Y[r.jp].yoy)}</td></tr>`).join('');
// scatter: x = 3-month change, y = year-over-year
const W = 720, H = 360, L = 52, B = 40, T = 14, Rr = 14, xmax = 3.8, ymax = 2.6;
const X = v => L + (v / xmax) * (W - L - Rr), Yy = v => H - B - (v / ymax) * (H - B - T);
let svg = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="3-month change vs year-over-year" style="background:var(--card);border:1px solid var(--ln);border-radius:12px">`;
for (const v of [1, 2]) svg += `<line x1="${L}" x2="${W - Rr}" y1="${Yy(v).toFixed(0)}" y2="${Yy(v).toFixed(0)}" stroke="currentColor" opacity="${v === 1 ? .35 : .12}" ${v === 1 ? 'stroke-dasharray="4 3"' : ''}/><text x="${L - 6}" y="${(Yy(v) + 4).toFixed(0)}" font-size="11" text-anchor="end" fill="currentColor" opacity=".6">${v}×</text>`;
for (const v of [1, 2, 3]) svg += `<line x1="${X(v).toFixed(0)}" x2="${X(v).toFixed(0)}" y1="${T}" y2="${H - B}" stroke="currentColor" opacity=".12"/><text x="${X(v).toFixed(0)}" y="${H - B + 16}" font-size="11" text-anchor="middle" fill="currentColor" opacity=".6">${v}×</text>`;
svg += `<text x="${(L + W - Rr) / 2}" y="${H - 6}" font-size="12" text-anchor="middle" fill="currentColor" opacity=".7">3-month change (Aug–Oct 2026 vs Nov 2025–Jan 2026) →</text><text x="13" y="${(T + H - B) / 2}" font-size="12" transform="rotate(-90 13 ${(T + H - B) / 2})" text-anchor="middle" fill="currentColor" opacity=".7">Year-over-year (last 12 months vs the 12 before) →</text>`;
const pos = new Map(); for (const r of items) { const x = X(r.g), y = Yy(Y[r.jp].yoy), c = Y[r.jp].yoy >= 1.3 ? '#2f8a57' : Y[r.jp].yoy < 0.9 ? '#b3372f' : '#8a8076'; svg += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="${c}" fill-opacity=".8" stroke="#fff"/>`; }
const lab = ['pickleball', 'padel', 'camping', 'solo camping', 'electric fan', 'raincoat', 'dehumidifier', 'protein powder', 'portable power station', 'hiking']; for (const r of items) if (lab.includes(r.en)) svg += `<text x="${(X(r.g) + 9).toFixed(0)}" y="${(Yy(Y[r.jp].yoy) + 4).toFixed(0)}" font-size="11.5" fill="currentColor">${r.en}</text>`;
svg += '</svg>';
const html = fs.readFileSync(path.join(O, '_template.html'), 'utf8').replace('__ROWS__', rows).replace('__CHART__', svg).replaceAll('__N__', items.length);
fs.writeFileSync(path.join(O, 'index.html'), html); console.log('出力', html.length, '対象', items.length, '実際に伸びた', items.filter(r => Y[r.jp].yoy >= 1.3).map(r => r.en).join(','));
