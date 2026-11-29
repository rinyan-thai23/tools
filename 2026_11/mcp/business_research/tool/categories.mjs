// カテゴリ辞書（無料・5,316種・英語ID）を引く。使い方：NODE_USE_ENV_PROXY=1 node tool/categories.mjs <語> [<語>…] [--refresh]
// 辞書は data/_shared/categories.json に保存して使い回す（無料のAPI）。ジャンルの「カテゴリID」を決める時に使う。
import fs from 'node:fs';
import path from 'node:path';
import {ROOT, parseArgs, dfs} from './lib.mjs';

const args = parseArgs(); const dir = path.join(ROOT, 'data/_shared'); fs.mkdirSync(dir, {recursive: true}); const file = path.join(dir, 'categories.json');
if (!fs.existsSync(file) || args.refresh) {
  const m = await dfs(); const r = await m.api('/v3/business_data/business_listings/categories', undefined, {method: 'GET'});
  const res = r.tasks?.[0]?.result || []; fs.writeFileSync(file, JSON.stringify(res)); console.log('辞書を保存', res.length, '種 / 費用', m.cost); await m.close();
}
const dict = JSON.parse(fs.readFileSync(file, 'utf8'));
const shape = dict[0]; const idOf = x => (typeof x === 'string' ? x : x.category_name || x.category_id || x.id), nameOf = idOf; // 辞書の形：{category_name: 英語ID, business_count: 世界の店数}
for (const q of args._) { const hit = dict.filter(x => (idOf(x) + ' ' + nameOf(x)).toLowerCase().includes(q.toLowerCase())); console.log(`\n「${q}」${hit.length}件：`, hit.slice(0, 40).map(x => `${idOf(x)}(${x.business_count ?? '?'})`).join(', ')); }
if (!args._.length) console.log('辞書の形の例：', JSON.stringify(shape), '全', dict.length);
