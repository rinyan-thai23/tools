// B型：需要の先行指標。検索回数（12か月の推移）＋Googleトレンド（5語まで同じ目盛り）。
// 使い方：NODE_USE_ENV_PROXY=1 node tool/demand.mjs <設定名> [--go]   見積り：検索回数 $0.09（最大1000語）＋トレンド $0.0012
import {parseArgs, loadConfig, dataPath, writeJson, showEstimate, logCost, dfs, PRICE} from './lib.mjs';

const args = parseArgs(); const cfg = loadConfig(args._[0]); const Dm = cfg.demand;
if (Dm.trend_keywords.length > 5) { console.log('トレンドは5語まで（同じ目盛りで比べるため）'); process.exit(1); }
const est = PRICE.volume + PRICE.trends;
showEstimate(cfg, '需要', [{what: '検索回数（Google広告データ・12か月推移つき）', n: `${Dm.volume_keywords.length}語`, usd: PRICE.volume}, {what: 'トレンド（Google）', n: `${Dm.trend_keywords.length}語`, usd: PRICE.trends}], args);
const m = await dfs();
const sv = await m.api('/v3/keywords_data/google_ads/search_volume/live', [{keywords: Dm.volume_keywords, location_code: cfg.area.location_code || 2392, language_code: cfg.area.language_code || 'ja'}]);
const svr = (sv.tasks?.[0]?.result || []).map(x => ({kw: x.keyword, vol: x.search_volume, cpc: x.cpc, monthly: (x.monthly_searches || []).map(y => [y.year, y.month, y.search_volume])})); // 新しい月から並ぶ
const tr = await m.api('/v3/keywords_data/dataforseo_trends/explore/live', [{keywords: Dm.trend_keywords, location_code: cfg.area.location_code || 2392, language_code: cfg.area.language_code || 'ja', type: 'web', date_from: Dm.trend_from || '2021-01-01'}]);
const t0 = tr.tasks?.[0]; const tgraph = t0?.result?.[0]?.items?.[0]?.data || [];
writeJson(dataPath(cfg, 'demand.json'), {fetched_at: new Date().toISOString(), sv: svr, trend_keywords: Dm.trend_keywords, trends: tgraph, trends_status: t0?.status_code}, 0);
console.log('検索回数', svr.length, '語 / トレンド', tgraph.length, '点', t0?.status_code, t0?.status_message);
logCost(cfg, {step: 'demand', service: 'search_volume+trends', estUsd: est, actualUsd: m.cost});
await m.close();
