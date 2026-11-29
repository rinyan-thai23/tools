// 材料を集める。 使い方：NODE_USE_ENV_PROXY=1 node tool/collect.mjs <設定名> --steps market,volume,summary,critical [--go]
//   --go が無い／--dry-run の時は、見積り（種類・件数・金額）を出して止まる。API は叩かない。
//   market   : DataForSEO Amazon商品検索（$0.0033）→ market_raw.json
//   volume   : DataForSEO 検索回数（$0.09 / 最大1000語）→ volume.json
//   summary  : Apify memo23（Amazonの「お客様の声」要約・星の分布）。上位N商品 → summaries.json（数字だけ）
//   critical : Apify junglee（低評価★1〜3の全文）。1商品ずつ別々に実行。本文は _local_raw/（gitignore）に置き、リポジトリには入れない
//   --only <asin,asin>   summary/critical の対象を指定（試運転用。例：1商品だけ）
// 見積りと実費は cost_log.tsv に追記。Apify は月の使用が $4 に近づくと止まる。
import fs from 'node:fs';
import path from 'node:path';
import {parseArgs, loadConfig, dataPath, readJson, writeJson, showEstimate, logCost, dfs, apifyGuard, apifyUsage, apifyRun} from './lib.mjs';

const PRICE = {market: 0.0033, volume: 0.09, summary_per_product: 0.025, critical_per_review: 0.006, critical_start_per_product: 0.0};
const args = parseArgs(); const cfg = loadConfig(args._[0]);
const steps = String(args.steps || 'market,volume').split(',');
const body = readJson(dataPath(cfg, 'body.json'));
const only = args.only ? String(args.only).split(',') : null;
const pick = (n) => (only ? only : (body || []).sort((a, b) => b.votes - a.votes).slice(0, n).map(b => b.asin));
const sumAsins = body || only ? pick(cfg.reviews.summary_top_n) : null;
const critAsins = body || only ? pick(cfg.reviews.critical_products) : null;

// ---- 見積り ----
const rows = [], est = {};
if (steps.includes('market')) { rows.push({what: `Amazon商品検索（${cfg.search.keyword}・depth ${cfg.search.depth}）`, n: 1, usd: est.market = PRICE.market}); }
if (steps.includes('volume')) { rows.push({what: '検索回数（Google広告データ・12か月推移つき）', n: cfg.volume_keywords.length + '語', usd: est.volume = PRICE.volume}); }
if (steps.includes('summary')) { const n = sumAsins ? sumAsins.length : cfg.reviews.summary_top_n; rows.push({what: `Apify要約（memo23）${sumAsins ? '' : '※body.json未作成のため設定の件数で概算'}`, n: n + '商品', usd: est.summary = n * PRICE.summary_per_product}); }
if (steps.includes('critical')) { const n = critAsins ? critAsins.length : cfg.reviews.critical_products; rows.push({what: `Apify低評価の全文（junglee・★1〜3・新しい順・1商品ずつ）`, n: `${n}商品×最大${cfg.reviews.critical_max}件`, usd: est.critical = n * cfg.reviews.critical_max * PRICE.critical_per_review}); }
console.log(`ジャンル：${cfg.label_ja}（${cfg.slug}）`);
showEstimate('見積り', rows, args);

// ---- 実行（--go の時だけ）----
const local = path.join(cfg.dataDir, '_local_raw'); fs.mkdirSync(local, {recursive: true});
let m;
if (steps.includes('market') || steps.includes('volume')) m = await dfs();
try {
  if (steps.includes('market')) {
    const c0 = m.cost;
    const a = await m.api('/v3/merchant/amazon/products/live/advanced', [{keyword: cfg.search.keyword, location_code: cfg.search.location_code, language_code: cfg.search.language_code, depth: cfg.search.depth}]);
    const items = (a.tasks?.[0]?.result?.[0]?.items || []).filter(i => i.data_asin);
    writeJson(dataPath(cfg, 'market_raw.json'), {kw: cfg.search.keyword, fetched_at: new Date().toISOString(), amazon: items});
    logCost({genre: cfg.slug, step: 'market', service: 'dataforseo', estUsd: est.market, actualUsd: m.cost - c0, note: `${items.length}件`});
    console.log(`market: ${items.length}件 → market_raw.json`);
  }
  if (steps.includes('volume')) {
    const c0 = m.cost;
    const v = await m.api('/v3/keywords_data/google_ads/search_volume/live', [{keywords: cfg.volume_keywords, location_code: cfg.search.location_code, language_code: cfg.search.language_code.slice(0, 2)}]);
    const res = v.tasks?.[0]?.result || [];
    const out = res.map(r => ({kw: r.keyword, vol: r.search_volume, cpc: r.cpc, comp: r.competition, monthly: (r.monthly_searches || []).map(x => [x.year, x.month, x.search_volume])}));
    writeJson(dataPath(cfg, 'volume.json'), out); // monthly は新しい月から並ぶ（analyze.mjs が時系列に直す）
    logCost({genre: cfg.slug, step: 'volume', service: 'dataforseo', estUsd: est.volume, actualUsd: m.cost - c0, note: `${out.length}語`});
    console.log(`volume: ${out.length}語 → volume.json`);
  }
} finally { if (m) await m.close(); }

// ---- Apify ----
const asinUrl = a => `https://www.amazon.co.jp/dp/${a}`;
if (steps.includes('summary')) {
  if (!sumAsins) { console.log('summary: body.json が無い。先に analyze.mjs'); process.exit(1); }
  const before = await apifyGuard(est.summary);
  const items = await apifyRun('memo23/amazon-reviews-scraper', {marketplaces: ['co.jp'], products: sumAsins, maxReviewsPerProduct: 1, includeProductSummary: true});
  fs.writeFileSync(path.join(local, 'summary_raw.local.json'), JSON.stringify(items)); // 生データはリポジトリに入れない
  const sums = extractSummaries(items, sumAsins, body);
  writeJson(dataPath(cfg, 'summaries.json'), sums); // 数字だけ（要約の文章・口コミ本文は入れない）
  const after = await apifyUsage();
  logCost({genre: cfg.slug, step: 'summary', service: 'apify', estUsd: est.summary, actualUsd: after - before, note: `${sums.filter(s => s.aspects?.length).length}/${sumAsins.length}商品で要約あり（月使用$${after.toFixed(2)}）`});
  console.log(`summary: 要約あり ${sums.filter(s => s.aspects?.length).length}/${sumAsins.length} → summaries.json`);
}
if (steps.includes('critical')) {
  if (!critAsins) { console.log('critical: body.json が無い。先に analyze.mjs'); process.exit(1); }
  const meta = [];
  for (const asin of critAsins) { // 必ず1商品ずつ（まとめると最初の1商品分しか返らなかった）
    const per = cfg.reviews.critical_max * PRICE.critical_per_review;
    const before = await apifyGuard(per);
    const items = await apifyRun('junglee/amazon-reviews-scraper', {productUrls: [{url: asinUrl(asin)}], filterByRatings: ['critical'], maxReviews: cfg.reviews.critical_max, sort: 'recent'});
    fs.writeFileSync(path.join(local, `critical_${asin}.local.json`), JSON.stringify(items)); // 本文はここ（gitignore）。読むのはAIがこのセッション内で
    const after = await apifyUsage();
    meta.push({asin, got: items.length});
    logCost({genre: cfg.slug, step: 'critical', service: 'apify', estUsd: per, actualUsd: after - before, note: `${asin} ${items.length}件（月使用$${after.toFixed(2)}）`});
    console.log(`critical ${asin}: ${items.length}件`);
  }
  writeJson(dataPath(cfg, 'critical_meta.json'), meta); // 件数だけ
}

// memo23 の出力の形は初回に確認が必要（未実走）。形が違えば、ここだけ直す。要約が無い商品は aspects が空。
function extractSummaries(items, asins, body) {
  const byAsin = {};
  for (const it of items) { const a = it.asin || it.productAsin || it.productId || it.product?.asin; if (a) (byAsin[a] ||= []).push(it); }
  return asins.map(asin => {
    const rows = byAsin[asin] || [];
    const sum = rows.map(r => r.productSummary || r.summary || r.product?.summary).find(Boolean) || {};
    const hist = sum.ratingDistribution || sum.histogram || sum.starsDistribution || null;
    const aspectsRaw = sum.aspects || sum.customersSay?.aspects || sum.reviewInsights?.aspects || [];
    const aspects = aspectsRaw.map(x => ({aspect: x.aspect || x.name || x.title, sentiment: x.sentiment || null, mentions: x.mentions ?? x.count ?? null})).filter(x => x.aspect);
    return {asin, title: body?.find(b => b.asin === asin)?.title ?? null, total: sum.totalReviews ?? sum.reviewsCount ?? null, hist, aspects};
  });
}
