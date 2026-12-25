// 重複を消し（place_id、なければcid）、current_status で数えて cafes.csv を作る。API不使用。
import fs from 'node:fs';
import path from 'node:path';
const here = path.dirname(new URL(import.meta.url).pathname), raw = path.join(here, '../_local_raw');
const seen = new Map(); const per = {};
for (const cat of ['cafe', 'coffee_shop']) {
  const j = JSON.parse(fs.readFileSync(path.join(raw, `listings_${cat}.json`))); const items = j.tasks[0].result[0].items; per[cat] = items.length;
  for (const i of items) { const key = i.place_id || i.cid; if (!key) continue; const o = seen.get(key); if (o) o.cats.add(cat); else seen.set(key, {i, cats: new Set([cat])}); }
}
const status = i => i.work_time?.work_hours?.current_status ?? '不明';
const rows = [...seen.values()].map(({i, cats}) => ({name: i.title, status: status(i), rating: i.rating?.value ?? '', votes: i.rating?.votes_count ?? 0, price: i.price_level ?? '', cat: i.category ?? '', cats: [...cats].join('+'),
  first_seen: i.first_seen ?? '', updated: i.last_updated_time ?? '', address: i.address ?? '', place_id: i.place_id ?? '', cid: i.cid ?? ''}));
const q = s => `"${String(s).replace(/"/g, '""')}"`;
const head = ['店名', '状況', '星', '口コミ数', '価格帯', '業種', '取得カテゴリ', 'first_seen', '更新日', '住所', 'place_id', 'cid'];
fs.writeFileSync(path.join(here, '../data/cafes.csv'), '\ufeff' + head.join(',') + '\n' + rows.map(r => [r.name, r.status, r.rating, r.votes, r.price, r.cat, r.cats, r.first_seen, r.updated, r.address, r.place_id, r.cid].map(q).join(',')).join('\n') + '\n');
const cnt = {}; for (const r of rows) cnt[r.status] = (cnt[r.status] || 0) + 1;
const closed = rows.filter(r => r.status === 'closed_forever');
console.log('取得件数', per, '重複除去後', rows.length, '両方に出た店', rows.filter(r => r.cats.includes('+')).length);
console.log('状況', cnt);
console.log('完全閉店', closed.length, 'うち口コミ10件以上', closed.filter(r => r.votes >= 10).length);
console.log('閉店店名（口コミ数）：'); for (const r of closed.sort((a, b) => b.votes - a.votes)) console.log(`  ${r.name}（${r.votes}）`);
const miss = k => rows.filter(r => r[k] === '' || r[k] == null).length; console.log('欠け：星なし', miss('rating'), '価格帯なし', miss('price'), 'first_seenなし', miss('first_seen'), '更新日なし', miss('updated'), '住所なし', miss('address'));
// 他の場所に状況が入っていないか
const alt = [...seen.values()].filter(({i}) => i.current_status !== undefined || i.permanently_closed !== undefined).length; console.log('トップ階層に別の状況項目がある店', alt);
const stateKeys = new Set(); for (const {i} of seen.values()) for (const k of Object.keys(i)) if (/clos|status|open/i.test(k)) stateKeys.add(k); console.log('状況っぽい項目名', [...stateKeys]);
