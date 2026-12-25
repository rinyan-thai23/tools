// チェンライ市内（中心から5km）のカフェを取る：cafe と coffee_shop を別々に1回ずつ。
// 使い方：NODE_USE_ENV_PROXY=1 node fetch_cafes.mjs   （認証はプロキシが差し込む。鍵は扱わない）
// 生データは _local_raw/ に保存（gitignore）。各回の cost は cost_log.tsv に記録。
import fs from 'node:fs';
import path from 'node:path';
const here = path.dirname(new URL(import.meta.url).pathname);
const raw = path.join(here, '../_local_raw'); fs.mkdirSync(raw, {recursive: true});
const LOG = path.join(here, '../../../business_research/cost_log.tsv');
const log = (step, note, usd) => fs.appendFileSync(LOG, [new Date().toISOString().slice(0, 16), 'chiangrai_cafe', step, 'business_listings/search', '', usd.toFixed(4), '', note].join('\t') + '\n');
const out = {};
for (const cat of process.argv.slice(2)) {
  const t0 = Date.now();
  const r = await fetch('https://api.dataforseo.com/v3/business_data/business_listings/search/live', {method: 'POST', headers: {'content-type': 'application/json'},
    body: JSON.stringify([{categories: [cat], location_coordinate: '19.9105,99.8406,5', limit: 1000, filters: [['address_info.country_code', '=', 'TH']], order_by: ['rating.votes_count,desc']}])});
  const j = await r.json(); const t = j.tasks?.[0]; const x = t?.result?.[0];
  fs.writeFileSync(path.join(raw, `listings_${cat}.json`), JSON.stringify(j));
  const n = x?.items?.length ?? 0; out[cat] = {http: r.status, status: t?.status_code, msg: t?.status_message, total_count: x?.total_count, got: n, cost: j.cost, sec: (Date.now() - t0) / 1000};
  log('list_' + cat, `http${r.status} status${t?.status_code} total${x?.total_count} got${n}`, j.cost || 0);
  console.log(cat, JSON.stringify(out[cat]));
  if (!x) break; // 取れなかったら止める（再試行しない：課金が不明なため）
}
