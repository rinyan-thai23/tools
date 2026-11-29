// サウナ専業の「出店前の市場調査レポート」を、集計データから組み立てる（数字は全部データから）
import fs from 'node:fs'; import path from 'node:path';
const D = path.resolve(path.dirname(process.argv[1]), '../data'); const O = path.resolve(path.dirname(process.argv[1]), '../report');
const J = f => JSON.parse(fs.readFileSync(path.join(D, f), 'utf8'));
const S = J('sauna_specialist.json'), wards = J('sauna_ward_density.json'), themes = J('sauna_theme_counts.json');
const nShops = S.length, tokyo = S.filter(s => /Tokyo/.test(s.region || '')).length, votes = S.reduce((a, s) => a + s.votes, 0);
const wr = (S.reduce((a, s) => a + s.rating * s.votes, 0) / votes).toFixed(2);
const lowShops = S.filter(s => s.rating < 4).length, hiShops = S.filter(s => s.rating >= 4.5).length, big = S.filter(s => s.votes >= 100).length;
const closed = S.filter(s => /閉店/.test(s.title)).length;
const jw = {Minato: '港区', Shibuya: '渋谷区', Shinjuku: '新宿区', Taito: '台東区', Chuo: '中央区', Suginami: '杉並区', Chiyoda: '千代田区', Setagaya: '世田谷区', Shinagawa: '品川区', Meguro: '目黒区', Sumida: '墨田区', Koto: '江東区', Nakano: '中野区', Toshima: '豊島区', Ota: '大田区', Bunkyo: '文京区', Kita: '北区', Edogawa: '江戸川区', Itabashi: '板橋区', Nerima: '練馬区', Adachi: '足立区', Katsushika: '葛飾区', Arakawa: '荒川区'};
// 地図（SVG）
const W = 720, H = 622, x = lng => ((lng - 139.45) / 0.5) * W, y = lat => ((35.85 - lat) / 0.35) * H;
const col = r => r >= 4.5 ? '#2f8a57' : r >= 4.0 ? '#d08a1e' : '#b3372f';
let dots = '';
for (const s of S) if (s.lat && s.lng && s.lat > 35.5 && s.lat < 35.85 && s.lng > 139.45 && s.lng < 139.95) dots += `<circle cx="${x(s.lng).toFixed(1)}" cy="${y(s.lat).toFixed(1)}" r="${(3 + Math.min(7, Math.log10(Math.max(1, s.votes)) * 2.2)).toFixed(1)}" fill="${col(s.rating)}" fill-opacity=".62" stroke="#fff" stroke-width=".6"><title>${s.title}｜★${s.rating}（${s.votes}件）</title></circle>`;
const refs = [['新宿', 35.690, 139.700], ['渋谷', 35.658, 139.702], ['東京駅', 35.681, 139.767], ['品川', 35.629, 139.739], ['池袋', 35.730, 139.711], ['上野', 35.713, 139.777], ['練馬', 35.736, 139.652], ['足立(北千住)', 35.749, 139.805], ['葛飾', 35.743, 139.847], ['世田谷', 35.646, 139.653], ['杉並', 35.699, 139.636], ['大田(蒲田)', 35.562, 139.716]];
const labels = refs.map(([n, la, ln]) => `<text x="${x(ln).toFixed(0)}" y="${y(la).toFixed(0)}" font-size="11" text-anchor="middle" fill="currentColor" opacity=".55">${n}</text>`).join('');
const map = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="サウナ専業の分布地図" style="background:var(--card);border:1px solid var(--ln);border-radius:12px"><rect width="${W}" height="${H}" fill="none"/>${labels}${dots}</svg>`;
const wardRows = wards.map(r => `<tr><td>${jw[r.w] || r.w}</td><td class="n">${r.n}</td><td class="n">${r.pop}万</td><td class="n"><b>${r.per10}</b></td><td class="n">${r.wr ?? '—'}</td><td class="n">${r.low ?? '—'}${r.low != null ? '%' : ''}</td><td class="n">${r.votes}</td></tr>`).join('');
const themeRows = themes.rows.map(r => `<tr><td>${r.k}</td><td class="n">${r.n}</td><td class="n">${r.pct}%</td><td class="n">${r.shops}</td></tr>`).join('');
const html = fs.readFileSync(path.join(O, '_template.html'), 'utf8').replaceAll('__NSHOPS__', nShops).replaceAll('__TOKYO__', tokyo).replaceAll('__VOTES__', votes.toLocaleString()).replaceAll('__WR__', wr).replaceAll('__LOW4__', lowShops).replaceAll('__HI45__', hiShops).replaceAll('__BIG__', big).replaceAll('__CLOSED__', closed).replaceAll('__MAP__', map).replaceAll('__WARDROWS__', wardRows).replaceAll('__THEMEROWS__', themeRows).replaceAll('__THEMETOTAL__', themes.total);
fs.writeFileSync(path.join(O, 'index.html'), html); console.log('出力', html.length, '文字 / 閉店表記', closed, '/ 専業', nShops, tokyo);
