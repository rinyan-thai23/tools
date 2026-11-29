// business_research 共通部品：設定・見積り・費用ログ・店の絞り込み・区の割り当て・地図/折れ線のSVG
// 使い方は ../PLAYBOOK.md。API を叩くスクリプトは「--go」を付けない限り、見積りを出して止まる（--dry-run も同じ）。
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const MCP_ROOT = path.resolve(ROOT, '..');
export const JPY = 150; // 円換算（概算）

// 単価（USD・実測。2026-11-29）
export const PRICE = {
  listing_base: 0.012,      // business_listings/search 1回ごと（←100件ずつ呼ぶとこれが回数ぶんかかる）
  listing_item: 0.00036,    // 同・1店ごと
  maps: 0.002,              // SERP maps 1回（depth100でも同額）
  review_per10: 0.00075,    // google/reviews 10件ごと
  volume: 0.09,             // google_ads/search_volume 1回（最大1000語）
  trends: 0.0012,           // dataforseo_trends/explore 1回（5語まで同じ目盛り）
};

export function parseArgs(argv = process.argv.slice(2)) {
  const args = {_: []};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) { const k = a.slice(2); const v = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true; args[k] = v; }
    else args._.push(a);
  }
  return args;
}

// ---------- 設定 ----------
export function loadConfig(nameOrPath) {
  if (!nameOrPath) throw new Error('設定名が必要です。例：node tool/define.mjs sauna_tokyo');
  const p = fs.existsSync(nameOrPath) ? nameOrPath : path.join(ROOT, 'config', nameOrPath.replace(/\.json$/, '') + '.json');
  const cfg = JSON.parse(fs.readFileSync(p, 'utf8'));
  cfg._path = p;
  cfg.type ||= 'A';
  cfg.dataDir = path.join(ROOT, 'data', cfg.slug);
  cfg.rawDir = path.join(cfg.dataDir, '_local_raw');
  fs.mkdirSync(cfg.rawDir, {recursive: true});
  return cfg;
}
export const dataPath = (cfg, f) => path.join(cfg.dataDir, f);
export const rawPath = (cfg, f) => path.join(cfg.rawDir, f);
export const readJson = (p, fallback = null) => (fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : fallback);
export const writeJson = (p, o, indent = 1) => fs.writeFileSync(p, JSON.stringify(o, null, indent));
export const center = cfg => { const [la, ln] = cfg.area.center; return `${la},${ln}`; };

// ---------- 見積り・実行ガード ----------
export function showEstimate(cfg, step, rows, args) {
  const total = rows.reduce((s, r) => s + r.usd, 0);
  console.log(`\n■ 見積り：${cfg.label_ja}（${cfg.slug}）／ ${step}`);
  console.log('種類\t件数\tおよその金額');
  for (const r of rows) console.log(`${r.what}\t${r.n}\t$${r.usd.toFixed(4)}（約${Math.round(r.usd * JPY)}円）`);
  console.log(`合計\t\t$${total.toFixed(4)}（約${Math.round(total * JPY)}円）`);
  for (const r of rows.filter(r => r.note)) console.log(`  ※${r.note}`);
  if (!args.go || args['dry-run']) {
    console.log('\n→ 見積りだけです（APIは叩いていません）。オーナーの「やって」をもらってから --go を付けて実行します。');
    process.exit(0);
  }
  return total;
}

// ---------- 費用ログ ----------
export const COST_LOG = path.join(ROOT, 'cost_log.tsv');
export function logCost(cfg, {step, service, estUsd, actualUsd, note = ''}) {
  if (!fs.existsSync(COST_LOG)) fs.writeFileSync(COST_LOG, 'date\tgenre\tstep\tservice\test_usd\tactual_usd\tdiff_usd\tnote\n');
  const diff = actualUsd == null || estUsd == null ? '' : (actualUsd - estUsd).toFixed(4);
  fs.appendFileSync(COST_LOG, [new Date().toISOString().slice(0, 16), cfg.slug, step, service, estUsd?.toFixed(4) ?? '', actualUsd?.toFixed(4) ?? '', diff, note.replace(/\t|\n/g, ' ')].join('\t') + '\n');
  console.log(`費用：見積り$${estUsd?.toFixed(4)} → 実費$${actualUsd?.toFixed(4)}`);
  if (actualUsd != null && estUsd != null && Math.abs(actualUsd - estUsd) > Math.max(0.01, estUsd * 0.3))
    console.log(`⚠ 見積りとのズレが大きい（見積り$${estUsd.toFixed(4)} → 実費$${actualUsd.toFixed(4)}）。オーナーに正直に報告する。`);
}
export function costSummary(cfg) {
  if (!fs.existsSync(COST_LOG)) return {est: 0, actual: 0, rows: []};
  const rows = fs.readFileSync(COST_LOG, 'utf8').trim().split('\n').slice(1).map(l => l.split('\t')).filter(r => r[1] === cfg.slug);
  return {est: rows.reduce((s, r) => s + (+r[4] || 0), 0), actual: rows.reduce((s, r) => s + (+r[5] || 0), 0), rows};
}

// ---------- DataForSEO（公式MCP） ----------
export async function dfs() {
  const {connect} = await import(path.join(MCP_ROOT, 'lib/mcp.mjs'));
  return connect(); // 実行は NODE_USE_ENV_PROXY=1
}
export const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------- 店の形（スリム） ----------
export function slimListing(i) {
  const a = i.address_info || {};
  return {cid: i.cid, title: i.title, original_title: i.original_title && i.original_title !== i.title ? i.original_title : undefined, cat: i.category, cat_ids: i.category_ids, add: i.additional_categories || [],
    region: a.region, city: a.city, borough: a.borough, address: i.address, lat: i.latitude, lng: i.longitude, rating: i.rating?.value ?? null, votes: i.rating?.votes_count ?? 0,
    dist: i.rating_distribution || null, first_seen: i.first_seen, claimed: i.is_claimed ?? null, price: i.price_level ?? null};
}

// ---------- 区（エリア）の割り当て ----------
export const normCity = s => String(s || '').toLowerCase().replace(/[ōô]/g, 'o').replace(/\s+(city|ward|shi|ku)$/i, '').trim();
export function areaOf(shop, areas) {
  const c = normCity(shop.city);
  if (c) for (const a of areas) { if (normCity(a.key) === c || (a.aliases || []).some(x => normCity(x) === c)) return a; }
  for (const a of areas) { if (a.label && (shop.address || '').includes(a.label)) return a; }
  return null;
}

// ---------- 統計 ----------
export const wavg = (xs, w, v) => { const t = xs.reduce((s, x) => s + w(x), 0); return t ? xs.reduce((s, x) => s + v(x) * w(x), 0) / t : null; };
export const median = a => { const s = [...a].sort((x, y) => x - y); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; };
export const r1 = (x, d = 1) => (x == null ? null : Math.round(x * 10 ** d) / 10 ** d);
export const lowShare = shops => { // ★1〜2の割合(%)
  let lo = 0, tt = 0;
  for (const s of shops) { const d = s.dist; if (!d) continue; lo += (d['1'] || 0) + (d['2'] || 0); tt += Object.values(d).reduce((a, x) => a + x, 0); }
  return tt ? (lo / tt) * 100 : null;
};

// ---------- SVG ----------
// 地図：店の位置を点で。丸の大きさ＝口コミ数、色＝評価。店名は入れない（レポートは店名なし）
export function mapSvg(shops, m, {colorOf} = {}) {
  const W = m.width || 720, [lo0, lo1] = m.lng, [la0, la1] = m.lat;
  const mid = (la0 + la1) / 2, H = Math.round(W * ((la1 - la0) / (lo1 - lo0)) / Math.cos(mid * Math.PI / 180));
  const x = lng => ((lng - lo0) / (lo1 - lo0)) * W, y = lat => ((la1 - lat) / (la1 - la0)) * H;
  const col = colorOf || (r => (r >= 4.5 ? '#2f8a57' : r >= 4.0 ? '#d08a1e' : '#b3372f'));
  let dots = '';
  for (const s of shops) if (s.lat && s.lng && s.lat > la0 && s.lat < la1 && s.lng > lo0 && s.lng < lo1)
    dots += `<circle cx="${x(s.lng).toFixed(1)}" cy="${y(s.lat).toFixed(1)}" r="${(3 + Math.min(7, Math.log10(Math.max(1, s.votes)) * 2.2)).toFixed(1)}" fill="${col(s.rating)}" fill-opacity=".62" stroke="#fff" stroke-width=".6"><title>★${s.rating}（${s.votes}件）</title></circle>`;
  const labels = (m.labels || []).map(([n, la, ln]) => `<text x="${x(ln).toFixed(0)}" y="${y(la).toFixed(0)}" font-size="11" text-anchor="middle" fill="currentColor" opacity=".55">${n}</text>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${m.aria || '店の分布地図'}" style="background:var(--card);border:1px solid var(--ln);border-radius:12px">${labels}${dots}</svg>`;
}
// 折れ線（Googleトレンドなど）：series=[{name,color,values:[..],bold}]、ticks=[{i,text}]
export function lineSvg(series, ticks, {W = 720, H = 260, pad = 30, max = 100, aria = '推移'} = {}) {
  const n = series[0].values.length, X = i => pad + i * (W - pad - 8) / (n - 1), Y = v => H - 24 - v * (H - 44) / max;
  let g = '';
  for (const t of ticks) g += `<text x="${X(t.i).toFixed(0)}" y="${H - 6}" font-size="11" text-anchor="middle" fill="currentColor" opacity=".6">${t.text}</text><line x1="${X(t.i).toFixed(0)}" x2="${X(t.i).toFixed(0)}" y1="14" y2="${H - 22}" stroke="currentColor" opacity=".1"/>`;
  for (const s of series) g += `<polyline fill="none" stroke="${s.color}" stroke-width="${s.bold ? 3 : 1.8}" points="${s.values.map((v, i) => X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join(' ')}"/>`;
  const leg = `<div class="lg">${series.map(s => `<span><i style="background:${s.color}"></i>${s.name}</span>`).join('')}</div>`;
  return `${leg}<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${aria}" style="background:var(--card);border:1px solid var(--ln);border-radius:12px">${g}</svg>`;
}
export const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const fmt = n => (n == null ? '—' : Number(n).toLocaleString('en-US'));
