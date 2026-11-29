// product_research 共通部品：設定の読み込み・見積り・費用ログ・Apify呼び出し・絞り込み
// 使い方は PLAYBOOK.md。どのスクリプトも「--go」を付けない限り、見積りを出して止まる（--dry-run も同じ）。
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const MCP_ROOT = path.resolve(ROOT, '..');
export const JPY = 150; // 円換算（概算）
export const APIFY_STOP_USD = 4.0; // 月の使用がここに近づいたら止める（無料枠の上限は$5）

// ---------- 引数 ----------
export function parseArgs(argv = process.argv.slice(2)) {
  const args = {_: []};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2);
      const v = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
      args[k] = v;
    } else args._.push(a);
  }
  return args;
}

// ---------- 設定 ----------
export function loadConfig(nameOrPath) {
  if (!nameOrPath) throw new Error('設定名が必要です。例：node tool/probe.mjs cat_litter');
  const p = fs.existsSync(nameOrPath) ? nameOrPath : path.join(ROOT, 'config', nameOrPath.replace(/\.json$/, '') + '.json');
  const cfg = JSON.parse(fs.readFileSync(p, 'utf8'));
  cfg._path = p;
  cfg.dataDir = path.join(ROOT, 'data', cfg.slug);
  fs.mkdirSync(cfg.dataDir, {recursive: true});
  return cfg;
}
export const dataPath = (cfg, f) => path.join(cfg.dataDir, f);
export const readJson = (p, fallback = null) => (fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : fallback);
export const writeJson = (p, o) => fs.writeFileSync(p, JSON.stringify(o, null, 1));

// ---------- 見積り・実行ガード ----------
// 見積り表を出す。--go が無ければ、そこで止まる（exit 0）。
export function showEstimate(title, rows, args) {
  const total = rows.reduce((s, r) => s + r.usd, 0);
  console.log(`\n■ ${title}`);
  console.log('種類\t件数\tおよその金額');
  for (const r of rows) console.log(`${r.what}\t${r.n}\t$${r.usd.toFixed(4)}（約${Math.round(r.usd * JPY)}円）`);
  console.log(`合計\t\t$${total.toFixed(4)}（約${Math.round(total * JPY)}円）`);
  if (!args.go) {
    console.log('\n→ 見積りだけです（API未実行）。オーナーの「やって」をもらってから --go を付けて実行します。');
    process.exit(0);
  }
  return total;
}

// ---------- 費用ログ ----------
export const COST_LOG = path.join(ROOT, 'cost_log.tsv');
export function logCost({genre, step, service, estUsd, actualUsd, note = ''}) {
  if (!fs.existsSync(COST_LOG)) fs.writeFileSync(COST_LOG, 'date\tgenre\tstep\tservice\test_usd\tactual_usd\tdiff_usd\tnote\n');
  const diff = actualUsd == null || estUsd == null ? '' : (actualUsd - estUsd).toFixed(4);
  const row = [new Date().toISOString().slice(0, 16), genre, step, service, estUsd?.toFixed(4) ?? '', actualUsd?.toFixed(4) ?? '', diff, note.replace(/\t|\n/g, ' ')];
  fs.appendFileSync(COST_LOG, row.join('\t') + '\n');
  if (actualUsd != null && estUsd != null && Math.abs(actualUsd - estUsd) > Math.max(0.01, estUsd * 0.3))
    console.log(`⚠ 見積りとのズレ：見積り$${estUsd.toFixed(4)} → 実費$${actualUsd.toFixed(4)}（オーナーに正直に報告する）`);
}

// ---------- DataForSEO（公式MCP） ----------
export async function dfs() {
  const {connect} = await import(path.join(MCP_ROOT, 'lib/mcp.mjs'));
  return connect(); // 実行は NODE_USE_ENV_PROXY=1
}

// ---------- Apify ----------
export async function apifyUsage() {
  const r = await fetch('https://api.apify.com/v2/users/me/limits');
  const j = await r.json();
  return j.data.current.monthlyUsageUsd;
}
// 使用が上限に近づくなら止める
export async function apifyGuard(estUsd) {
  const cur = await apifyUsage();
  if (cur + estUsd >= APIFY_STOP_USD) {
    console.log(`⛔ Apifyの今月使用 $${cur.toFixed(2)} ＋ 今回見込み $${estUsd.toFixed(2)} が $${APIFY_STOP_USD} に近づきます。止めます。オーナーに相談してください。`);
    process.exit(2);
  }
  return cur;
}
export async function apifyRun(actor, input, {timeoutSec = 280} = {}) {
  const url = `https://api.apify.com/v2/acts/${actor.replace('/', '~')}/run-sync-get-dataset-items?timeout=${timeoutSec}&format=json`;
  const r = await fetch(url, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(input)});
  if (!r.ok) throw new Error(`Apify ${actor} ${r.status}: ${(await r.text()).slice(0, 300)}`);
  return r.json();
}

// ---------- 本体の絞り込み ----------
// タイトルの必須語・除外語・価格の下限・ASIN重複除外。ここを間違えると全部の数字が狂う。
export function filterBody(items, cfg) {
  const b = cfg.body, seen = new Set(), body = [];
  const dropped = {dup: 0, no_price: 0, below_min: 0, missing_must: 0, excluded: 0};
  for (const i of items) {
    if (!i.data_asin) continue;
    if (seen.has(i.data_asin)) { dropped.dup++; continue; }
    seen.add(i.data_asin);
    const t = i.title || '';
    if (!i.price_from) { dropped.no_price++; continue; }
    if (i.price_from < (b.min_price || 0)) { dropped.below_min++; continue; }
    const okAll = (b.must_all || []).every(w => t.includes(w));
    const okAny = !(b.must_any || []).length || b.must_any.some(w => t.includes(w));
    if (!okAll || !okAny) { dropped.missing_must++; continue; }
    if ((b.exclude || []).some(w => t.includes(w))) { dropped.excluded++; continue; }
    body.push(i);
  }
  return {body, dropped, unique: seen.size};
}

export const brandOf = (title, cfg) => {
  const t = title.toLowerCase();
  for (const b of cfg.brands || []) if (b.patterns.some(p => t.includes(p.toLowerCase()))) return b.name;
  return 'その他';
};
export const stars = i => i.rating?.value ?? null;
export const votes = i => i.rating?.votes_count ?? 0;
export function bandOf(price, cuts) {
  // cuts=[20000,30000,...] → "~2万","2~3万",...,"8万~"
  const man = v => v / 10000;
  if (price < cuts[0]) return `~${man(cuts[0])}万`;
  for (let k = 0; k < cuts.length - 1; k++) if (price < cuts[k + 1]) return `${man(cuts[k])}~${man(cuts[k + 1])}万`;
  return `${man(cuts[cuts.length - 1])}万~`;
}
export const bandLabels = cuts => [`~${cuts[0] / 10000}万`, ...cuts.slice(0, -1).map((c, k) => `${c / 10000}~${cuts[k + 1] / 10000}万`), `${cuts[cuts.length - 1] / 10000}万~`];
