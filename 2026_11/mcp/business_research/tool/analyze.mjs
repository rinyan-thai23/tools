// 集計（無料・APIなし）。使い方：node tool/analyze.mjs <設定名> [--reproduce]
// A型：区別（店数・10万人あたり・加重★・★1〜2割合・口コミ数）、全体の数字、不満の分類（言葉の数え上げ。分類不能の割合つき）
// B型：区分別の店数・口コミの星・年別件数、需要（検索回数12か月の推移・トレンド）、代わりの店数
// 結果は data/<slug>/analysis.json
import fs from 'node:fs';
import path from 'node:path';
import {parseArgs, loadConfig, dataPath, rawPath, readJson, writeJson, MCP_ROOT, areaOf, wavg, median, r1, lowShare} from './lib.mjs';

export function areaTable(shops, areas) {
  const by = new Map(areas.map(a => [a.key, []])); const other = [];
  for (const s of shops) { const a = areaOf(s, areas); if (a) by.get(a.key).push(s); else other.push(s); }
  const rows = areas.map(a => { const xs = by.get(a.key); const n = xs.length;
    return {key: a.key, label: a.label, n, pop: a.pop, per10: a.pop ? r1(n / a.pop * 10, 2) : null, votes: xs.reduce((s, x) => s + x.votes, 0),
      wr: n ? r1(wavg(xs, x => x.votes, x => x.rating), 2) : null, low: n ? Math.round(lowShare(xs) ?? NaN) : null}; })
    .sort((a, b) => a.per10 - b.per10 || b.votes - a.votes);
  return {rows, other_n: other.length, other_votes: other.reduce((s, x) => s + x.votes, 0), other_regions: [...new Set(other.map(s => s.region).filter(Boolean))]};
}
export function classify(texts, themes) {
  const rows = themes.map(t => ({k: t.k, n: 0, shops: new Set()})); let unclassified = 0;
  for (const {cid, text} of texts) { let hit = false;
    themes.forEach((t, i) => { if (t.words.some(w => text.includes(w))) { rows[i].n++; rows[i].shops.add(cid); hit = true; } });
    if (!hit) unclassified++; }
  const total = texts.length;
  return {total, unclassified, unclassified_pct: total ? Math.round(unclassified / total * 100) : null, note: '言葉の数え上げ（粗い）・1件に複数当たれば重複して数える',
    rows: rows.map(r => ({k: r.k, n: r.n, pct: total ? Math.round(r.n / total * 100) : 0, shops: r.shops.size})).sort((a, b) => b.n - a.n)};
}
const loadReviews = cfg => readJson(rawPath(cfg, 'reviews_raw.json'), null);

function analyzeA(cfg, shops) {
  const T = areaTable(shops, cfg.areas); const votes = shops.reduce((s, x) => s + x.votes, 0);
  const out = {kind: 'A', shops: shops.length, in_areas: shops.length - T.other_n, votes, wr: r1(wavg(shops, x => x.votes, x => x.rating), 2), low_pct_all: r1(lowShare(shops), 1),
    shops_below4: shops.filter(s => s.rating < 4).length, shops_45up: shops.filter(s => s.rating >= 4.5).length, shops_100votes: shops.filter(s => s.votes >= 100).length,
    votes_median: median(shops.map(s => s.votes)), votes_max: Math.max(...shops.map(s => s.votes)), closed: shops.filter(s => /閉店/.test(s.title)).length, area: T};
  const rv = loadReviews(cfg);
  if (rv) {
    const seen = new Set(), lows = [];
    for (const d of rv) for (const r of d.items) { if (r.star != null && r.star <= 2 && r.text) { const k = d.cid + '|' + r.text; if (!seen.has(k)) { seen.add(k); lows.push({cid: d.cid, text: r.text}); } } }
    out.themes = classify(lows, cfg.themes || []);
    out.reviews = {fetched: rv.reduce((s, d) => s + d.items.length, 0), shops: new Set(rv.map(d => d.cid)).size, low_with_text: lows.length};
  } else out.themes = readJson(dataPath(cfg, 'analysis.json'))?.themes ?? null;
  return out;
}

function chrono(monthly) { return (monthly || []).slice().reverse(); } // 新しい月から並ぶ→時系列
function analyzeB(cfg, shops) {
  const segs = [...new Set(shops.map(s => s.segment))];
  const out = {kind: 'B', shops: shops.length, by_segment: segs.map(g => { const xs = shops.filter(s => s.segment === g); return {segment: g, n: xs.length, votes: xs.reduce((s, x) => s + x.votes, 0)}; })};
  const rv = loadReviews(cfg);
  if (rv) {
    const bySeg = {}; const texts = []; const years = {};
    for (const d of rv) { const s = shops.find(x => x.cid === d.cid); const g = s?.segment || '不明'; const b = (bySeg[g] ||= {reviews: 0, star_sum: 0, low: 0, five: 0, with_text: 0});
      for (const r of d.items) { b.reviews++; b.star_sum += r.star || 0; if (r.star <= 2) b.low++; if (r.star === 5) b.five++; if (r.text) { b.with_text++; if (r.star <= 3) texts.push({cid: d.cid, text: r.text}); }
        const y = (r.time || '').slice(0, 4); if (y) years[y] = (years[y] || 0) + 1; } }
    out.reviews = {total: rv.reduce((s, d) => s + d.items.length, 0), by_segment: Object.entries(bySeg).map(([g, b]) => ({segment: g, ...b, mean: r1(b.star_sum / b.reviews, 2)})), by_year: years};
    out.themes_low = classify(texts, cfg.themes || []);
  }
  const dm = readJson(dataPath(cfg, 'demand.json'));
  if (dm) {
    out.demand = dm.sv.map(x => { const m = chrono(x.monthly).slice(-12).map(y => y[2]); return {kw: x.kw, vol: x.vol, cpc: x.cpc, series: m, first: m[0] ?? null, last: m[m.length - 1] ?? null, ratio: m[0] && m[m.length - 1] ? r1(m[m.length - 1] / m[0], 1) : null}; });
    out.trend = {keywords: dm.trend_keywords, points: dm.trends.length};
  }
  out.substitutes = readJson(dataPath(cfg, 'counts.json'))?.rows ?? null;
  return out;
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const args = parseArgs(); const cfg = loadConfig(args._[0]);
  const shops = readJson(dataPath(cfg, 'shops.json')); if (!shops) { console.log('先に define.mjs'); process.exit(1); }
  const out = cfg.type === 'A' ? analyzeA(cfg, shops) : analyzeB(cfg, shops);
  writeJson(dataPath(cfg, 'analysis.json'), out);
  console.log(JSON.stringify(out, null, 1).slice(0, 2500));
  if (out.themes) console.log(`\n不満の分類：低評価本文 ${out.themes.total}件、分類不能 ${out.themes.unclassified_pct}%（レポートに必ず書く）`);
}
