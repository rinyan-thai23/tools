// 絞る → 数える（APIなし・無料）。 使い方：node tool/analyze.mjs <設定名> [--legacy] [--raw <market_raw.json>]
//   --legacy : 設定の legacy_body を使う（023の再現確認用）
// 出力：data/<slug>/body.json（本体一覧）, counts.json（価格帯・ブランド・検索・消耗品）
import path from 'node:path';
import {parseArgs, loadConfig, dataPath, readJson, writeJson, filterBody, brandOf, stars, votes, bandOf, bandLabels, MCP_ROOT} from './lib.mjs';

export function analyze(cfg, {legacy = false, rawPath, volumePath} = {}) {
  const raw = readJson(rawPath || dataPath(cfg, 'market_raw.json'));
  if (!raw) throw new Error('market_raw.json がありません。先に collect.mjs --steps market を実行（または --raw で指定）');
  const items = raw.amazon || raw.items || raw;
  const useCfg = legacy && cfg.legacy_body ? {...cfg, body: {...cfg.body, ...cfg.legacy_body}} : cfg;
  const {body, dropped, unique} = filterBody(items, useCfg);

  // 価格帯：商品数・評価件数合計・加重平均星（評価件数で重み）
  const labels = bandLabels(cfg.price_bands), bands = Object.fromEntries(labels.map(l => [l, {n: 0, votes: 0, wsum: 0}]));
  for (const i of body) {
    const b = bands[bandOf(i.price_from, cfg.price_bands)]; b.n++;
    if (stars(i) && votes(i)) { b.votes += votes(i); b.wsum += stars(i) * votes(i); }
  }
  for (const b of Object.values(bands)) { b.wavg = b.votes ? +(b.wsum / b.votes).toFixed(2) : null; delete b.wsum; }

  // ブランド別（評価件数の多い順）
  const br = {};
  for (const i of body) { const k = brandOf(i.title, cfg); br[k] ||= {n: 0, votes: 0, wsum: 0}; br[k].n++; if (stars(i) && votes(i)) { br[k].votes += votes(i); br[k].wsum += stars(i) * votes(i); } }
  const brands = Object.entries(br).map(([name, v]) => ({name, n: v.n, votes: v.votes, wavg: v.votes ? +(v.wsum / v.votes).toFixed(2) : null})).sort((a, b) => b.votes - a.votes);
  const totalVotes = brands.reduce((s, b) => s + b.votes, 0);

  // 上位N（評価件数順）
  const top = [...body].sort((a, b) => votes(b) - votes(a)).slice(0, cfg.top_n).map(i => ({asin: i.data_asin, title: i.title, price: i.price_from, rating: stars(i), votes: votes(i), bought: i.bought_past_month ?? null, best: !!i.is_best_seller, choice: !!i.is_amazon_choice}));

  // 消耗品の売れ方：本体でない商品のうち、消耗品語を含み、販売数の目安が出ているもの
  const bodySet = new Set(body.map(i => i.data_asin)), seen = new Set(), cons = [];
  for (const i of items) {
    if (!i.data_asin || bodySet.has(i.data_asin) || seen.has(i.data_asin)) continue; seen.add(i.data_asin);
    if ((cfg.consumable_words || []).some(w => i.title.includes(w))) cons.push({asin: i.data_asin, title: i.title.slice(0, 60), price: i.price_from, rating: stars(i), votes: votes(i), bought: i.bought_past_month ?? null});
  }
  cons.sort((a, b) => (b.bought || 0) - (a.bought || 0));

  // 検索の伸び：配列は新しい月から並ぶので、時系列（古い→新しい）に直してから見る
  const vol = readJson(volumePath || dataPath(cfg, 'volume.json'), []);
  const search = vol.map(v => {
    const chron = [...(v.monthly || [])].reverse(); // 古い→新しい
    const nums = chron.map(m => m[2]).filter(x => x != null);
    return {kw: v.kw, latest: chron.length ? chron[chron.length - 1] : null, first: chron[0] || null, min: nums.length ? Math.min(...nums) : null, max: nums.length ? Math.max(...nums) : null, cpc: v.cpc ?? null};
  });

  const med = a => { const s = a.filter(x => x != null).sort((p, q) => p - q); return s.length ? s[Math.floor(s.length / 2)] : null; };
  const counts = {
    genre: cfg.slug, legacy, search_total: items.length, unique, body_count: body.length, dropped,
    body_with_bought: body.filter(i => i.bought_past_month).length, rating_median: med(body.map(stars)), price_median: med(body.map(i => i.price_from)),
    bands, brands, top_share_of_votes: brands.slice(0, 2).map(b => ({name: b.name, share: totalVotes ? +(b.votes / totalVotes).toFixed(2) : null})),
    top, consumables: cons.slice(0, 15), search,
  };
  return {body, counts};
}

if (process.argv[1].endsWith('analyze.mjs')) {
  const args = parseArgs(); const cfg = loadConfig(args._[0]);
  const rawPath = args.raw ? path.resolve(args.raw) : (args.legacy && cfg.reproduce_from ? path.join(MCP_ROOT, cfg.reproduce_from) : undefined);
  const {body, counts} = analyze(cfg, {legacy: !!args.legacy, rawPath});
  writeJson(dataPath(cfg, 'body.json'), body.map(i => ({asin: i.data_asin, title: i.title, price: i.price_from, rating: stars(i), votes: votes(i), bought: i.bought_past_month ?? null})));
  writeJson(dataPath(cfg, 'counts.json'), counts);
  console.log(`本体 ${counts.body_count} 商品（検索${counts.search_total}件→ユニーク${counts.unique}→本体）。落とした内訳：`, counts.dropped);
  for (const [k, v] of Object.entries(counts.bands)) console.log(`  ${k}\t${v.n}商品\t評価${v.votes}件\t加重平均★${v.wavg}`);
  console.log('ブランド上位：', counts.brands.slice(0, 5).map(b => `${b.name}(${b.votes})`).join(' '));
  console.log(`→ ${dataPath(cfg, 'counts.json')}`);
}
