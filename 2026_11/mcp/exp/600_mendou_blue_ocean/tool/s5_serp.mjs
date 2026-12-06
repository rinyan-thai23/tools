// 工程5：検索結果（SERP）取得。1語 $0.004、1〜2分。並列で直接API呼び出し。保存は順位・ドメイン・種類のみ（他人のタイトル・本文は保存しない）
import fs from 'node:fs';
const d = new URL('../data/', import.meta.url);
const T = JSON.parse(fs.readFileSync(new URL('s3_x_table.json', d), 'utf8')).filter(o => o.t > 0);
const jobs = T.map(o => ({x: o.x, kw: `${o.x} ${(o.b || 0) >= (o.a || 0) ? 'めんどくさい' : '面倒'}`}));
const outf = new URL('s5_serp.json', d); const done = fs.existsSync(outf) ? JSON.parse(fs.readFileSync(outf, 'utf8')) : {};
let cost = 0, n = 0;
async function one(j) {
  if (done[j.kw]) return;
  for (let t = 0; t < 3; t++) {
    try {
      const r = await fetch('https://api.dataforseo.com/v3/serp/google/organic/live/advanced', {method: 'POST', headers: {'Content-Type': 'application/json'}, signal: AbortSignal.timeout(290000),
        body: JSON.stringify([{keyword: j.kw, location_code: 2392, language_code: 'ja', depth: 10, device: 'desktop', resolve_goto_urls: true, resolve_poisoned_results: true}])});
      const J = await r.json(); const tk = J.tasks?.[0];
      if (tk?.status_code === 20000) { cost += J.cost || 0; const items = tk.result?.[0]?.items || [];
        done[j.kw] = {x: j.x, items: items.map(i => ({type: i.type, rank: i.rank_group, domain: i.domain || null, url: i.url || null})).filter(i => i.type !== 'related_searches')};
        n++; fs.writeFileSync(outf, JSON.stringify(done)); return; }
    } catch (e) { /* 再試行 */ }
  }
  console.log('失敗', j.kw);
}
const q = [...jobs]; await Promise.all(Array.from({length: 12}, async () => { while (q.length) await one(q.shift()); }));
console.log('完了', n, '費用', cost.toFixed(4), '保存', Object.keys(done).length);
