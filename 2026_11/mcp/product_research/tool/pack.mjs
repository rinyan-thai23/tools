// 材料パックJSONを出す（APIなし・無料）。 使い方：node tool/pack.mjs <設定名>
// 集めた数字（counts.json）、要約の数字（summaries.json）、AIが読んで作った分類（reading.json）、費用、限界を1枚にまとめる。
// reading.json は人（AI）が口コミを読んで作る。形：{read:{products:N,reviews:N}, categories:[{name,count,what,scenes:["言い換えた場面",...]}], products:[{asin,brand,note}]}
// 口コミ本文・要約の文章は入れない（数字と言い換えだけ）。
import fs from 'node:fs';
import {parseArgs, loadConfig, dataPath, readJson, writeJson, COST_LOG} from './lib.mjs';

const args = parseArgs(); const cfg = loadConfig(args._[0]);
const counts = readJson(dataPath(cfg, 'counts.json')); if (!counts) { console.log('counts.json が無い。先に analyze.mjs'); process.exit(1); }
const summaries = readJson(dataPath(cfg, 'summaries.json'), []);
const reading = readJson(dataPath(cfg, 'reading.json'), null);
const meta = readJson(dataPath(cfg, 'critical_meta.json'), []);

// 費用：cost_log から、このジャンルの実費の合計
let costs = {dataforseo: 0, apify: 0};
if (fs.existsSync(COST_LOG)) for (const l of fs.readFileSync(COST_LOG, 'utf8').trim().split('\n').slice(1)) { const c = l.split('\t'); if (c[1] === cfg.slug && c[5]) costs[c[3]] = (costs[c[3]] || 0) + +c[5]; }

// 1商品あたりの低評価の割合（星の分布から）
const lowShare = summaries.filter(s => s.hist).map(s => { const h = s.hist, g = k => +(h[k] ?? h[String(k)] ?? 0); return {asin: s.asin, low12: g(1) + g(2)}; });

const warnings = [];
if (!summaries.some(s => s.aspects?.length)) warnings.push('Amazon要約が1商品も無い（項目別の言及数が使えない）');
if (!reading) warnings.push('reading.json が無い（口コミを読んだ分類がまだ）');
if (meta.some(m => m.got < cfg.reviews.critical_max)) warnings.push('低評価の全文が上限件数に届かない商品がある');
if (counts.body_with_bought < 10) warnings.push('販売数の目安が出る本体が10未満（売れ方の根拠が弱い）');

const pack = {
  genre: cfg.slug, label: cfg.label_ja, who: cfg.who, built_at: new Date().toISOString().slice(0, 10),
  market: {search_total: counts.search_total, unique: counts.unique, body_count: counts.body_count, dropped: counts.dropped, rating_median: counts.rating_median, price_median: counts.price_median, body_with_bought: counts.body_with_bought, bands: counts.bands, brands: counts.brands, top_share_of_votes: counts.top_share_of_votes, top: counts.top, consumables: counts.consumables},
  demand: counts.search, summaries, low_share: lowShare, reading, critical_meta: meta,
  cost_usd: costs, warnings,
  limits: ['低評価の全文は商品ごとに最大10件（Amazonのログインなしの上限）', '集計は人（AI）が読んで分類した手作業で、重複がある', '口コミは個人の体験で、商品の品質を断定しない', '販売数の目安はAmazon表示の粗い値'],
};
writeJson(dataPath(cfg, 'material_pack.json'), pack);
console.log(`材料パック → ${dataPath(cfg, 'material_pack.json')}`);
console.log(warnings.length ? '注意：\n- ' + warnings.join('\n- ') : '注意なし');
