import fs from 'node:fs'; import path from 'node:path';
const D = path.resolve(path.dirname(process.argv[1]), '../data'), O = path.resolve(path.dirname(process.argv[1]), '../report');
const rows = JSON.parse(fs.readFileSync(path.join(D, 'ranking.json'), 'utf8')); const yen = 150;
const withMoney = rows.map(r => ({...r, money: r.vol && r.cpc ? r.vol * r.cpc : null})); // 検索回数×広告単価($/月) お金の目安
const ylab = {1: '低', 2: '中', 3: '高'}; const col = {1: '#2f8a57', 2: '#d08a1e', 3: '#b3372f'};
// 散布図：x=入りやすさ%、y=お金の目安（対数）
const W = 720, H = 380, L = 56, B = 40, T = 16, R = 16; const pts = withMoney.filter(r => r.money);
const lo = Math.log10(30000), hi = Math.log10(800000); const X = e => L + (e / 60) * (W - L - R), Y = m => H - B - ((Math.log10(m) - lo) / (hi - lo)) * (H - B - T);
let svg = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="入りやすさとお金の目安" style="background:var(--card);border:1px solid var(--ln);border-radius:12px">`;
for (const m of [50000, 100000, 300000, 600000]) svg += `<line x1="${L}" x2="${W - R}" y1="${Y(m).toFixed(0)}" y2="${Y(m).toFixed(0)}" stroke="currentColor" opacity=".12"/><text x="${L - 6}" y="${(Y(m) + 4).toFixed(0)}" font-size="11" text-anchor="end" fill="currentColor" opacity=".6">${m >= 100000 ? m / 10000 + '万' : '5万'}$</text>`;
for (const e of [0, 20, 40, 60]) svg += `<line x1="${X(e).toFixed(0)}" x2="${X(e).toFixed(0)}" y1="${T}" y2="${H - B}" stroke="currentColor" opacity=".12"/><text x="${X(e).toFixed(0)}" y="${H - B + 16}" font-size="11" text-anchor="middle" fill="currentColor" opacity=".6">${e}%</text>`;
svg += `<text x="${(L + W - R) / 2}" y="${H - 6}" font-size="12" text-anchor="middle" fill="currentColor" opacity=".7">入りやすさ（上位に、強くないサイト・投稿サイトがいる割合）→</text><text x="14" y="${(T + H - B) / 2}" font-size="12" transform="rotate(-90 14 ${(T + H - B) / 2})" text-anchor="middle" fill="currentColor" opacity=".7">お金の目安（検索回数×広告単価）→</text>`;
for (const r of pts) { const x = X(r.easy), y = Y(r.money); svg += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9" fill="${col[r.ymyl]}" fill-opacity=".7" stroke="#fff"/><text x="${(x + 12).toFixed(0)}" y="${(y + 4).toFixed(0)}" font-size="11.5" fill="currentColor">${r.g.replace('(医療)', '')}</text>`; }
svg += '</svg>';
const money = r => r.money ? '約' + Math.round(r.money / 1000) * 1000 / 10000 + '万$' : '—';
const tbl = rows.map(r => { const m = r.vol && r.cpc ? r.vol * r.cpc : null; return `<tr><td>${r.g.replace('(医療)', '')}</td><td>${ylab[r.ymyl]}</td><td class="n"><b>${r.easy}%</b></td><td class="n">${r.small}／${r.mid}／${r.strong}</td><td class="n">${r.ugc}</td><td class="n">${r.vol?.toLocaleString() ?? '—'}</td><td class="n">${r.cpc ? '約' + Math.round(r.cpc * yen).toLocaleString() + '円' : '—'}</td><td class="n">${m ? Math.round(m * yen / 10000).toLocaleString() + '万円' : '—'}</td></tr>`; }).join('');
const html = fs.readFileSync(path.join(O, '_template.html'), 'utf8').replace('__CHART__', svg).replace('__TABLE__', tbl);
fs.writeFileSync(path.join(O, 'index.html'), html); console.log('出力', html.length);
