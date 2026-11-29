// 対象の定義（無料・APIなし）：取った店リストから、設定の定義どおりに「対象の店」を選び shops.json を作る。
// 使い方：node tool/define.mjs <設定名>
// A型：data/<slug>/list_slim.json（または reproduce_from）／B型：maps_raw.json から。
// 出力の内訳（含めた店の主カテゴリ・外した店の主カテゴリ・名前で拾った店）を、必ず目で見る。ここを間違えると全部の数字が狂う。
import path from 'node:path';
import {parseArgs, loadConfig, dataPath, readJson, writeJson, MCP_ROOT, slimListing} from './lib.mjs';

const args = parseArgs(); const cfg = loadConfig(args._[0]); const D = cfg.define || {};
const re = s => (s ? new RegExp(s, 'i') : null);
const incCats = new Set((D.include_categories || []).map(s => s.toLowerCase()));
const titleRe = re(D.title_regex), exCatRe = re(D.exclude_category_regex), exTitleRe = re(D.exclude_title_regex);
const incCid = new Set(D.include_cids || []), exCid = new Set(Object.keys(D.exclude_cids || {}));

let pool;
if (cfg.type === 'A') {
  // --reproduce：024で保存した生の店リストから定義し直す（定義の再現テスト。shops.json は書き換えない）
  const j = args.reproduce ? readJson(path.join(MCP_ROOT, cfg.reproduce_list_from)) : readJson(dataPath(cfg, 'list_slim.json'));
  if (!j) { console.log('店リストがありません。先に list.mjs を実行'); process.exit(1); }
  pool = args.reproduce ? j.items.map(slimListing) : j.items;
} else {
  const j = readJson(dataPath(cfg, 'maps_raw.json')); if (!j) { console.log('地図検索がありません。先に maps.mjs を実行'); process.exit(1); }
  const seen = new Map();
  for (const [kw, a] of Object.entries(j.all)) for (const s of a) { const o = seen.get(s.cid) || {...s, kws: []}; o.kws.push(kw); seen.set(s.cid, o); }
  pool = [...seen.values()].map(s => ({...s, votes: s.votes || 0}));
}
const inc = [], out = [], byName = [];
for (const s of pool) {
  const cat = (s.cat || '').toLowerCase(), text = `${s.title} ${s.original_title || ''} ${s.cat || ''}`;
  let why = null;
  if (exCid.has(s.cid)) { out.push({s, why: '個別除外'}); continue; }
  if (incCid.has(s.cid)) why = '個別追加';
  else if (incCats.has(cat)) why = '主カテゴリ';
  else if (titleRe && titleRe.test(text) && !(exCatRe && exCatRe.test(s.cat || ''))) why = '名前・語で拾った';
  if (why && exTitleRe && exTitleRe.test(s.title) && why !== '個別追加') { out.push({s, why: '除外語（店名）'}); continue; }
  if (why && (s.votes || 0) < (D.min_votes ?? 0)) { out.push({s, why: '口コミ数が足りない'}); continue; }
  if (why) { inc.push({...s, how: why}); if (why !== '主カテゴリ') byName.push(s); } else out.push({s, why: '対象外'});
}
// B型：区分（例：パデル／ピックルボール）
if (D.segments) for (const s of inc) s.segment = (D.segments.find(g => new RegExp(g.regex, 'i').test(`${s.title} ${s.cat || ''}`)) || {label: 'その他'}).label;
if (!args.reproduce || args.write) writeJson(dataPath(cfg, 'shops.json'), inc, 0);

const count = (arr, f) => Object.entries(arr.reduce((o, x) => ((o[f(x)] = (o[f(x)] || 0) + 1), o), {})).sort((a, b) => b[1] - a[1]);
console.log(`\n対象の店：${inc.length}（候補 ${pool.length} から）`);
console.log('含めた店の主カテゴリ：', count(inc, s => s.cat).map(([k, v]) => `${k}:${v}`).join(' / '));
console.log('外した店の主カテゴリ（上位）：', count(out, o => o.s.cat).slice(0, 12).map(([k, v]) => `${k}:${v}`).join(' / '));
console.log('外した理由：', count(out, o => o.why).map(([k, v]) => `${k}:${v}`).join(' / '));
console.log(`\n【目で見る】名前・語で拾った店 ${byName.length}件（主カテゴリが対象外なのに入れた店。違う業態が混ざっていないか）`);
for (const s of byName) console.log(`  ${s.cat}｜${s.title}`);
console.log(`\n【目で見る】閉店表記の店：${inc.filter(s => /閉店|closed/i.test(s.title)).length}件`);
if (D.expect_count != null) console.log(inc.length === D.expect_count ? `OK 期待件数 ${D.expect_count} と一致` : `NG 期待件数 ${D.expect_count} と違う（${inc.length}）`);
