// 材料パック（無料）：集計・地図/グラフ・自動で書ける文・実費を1つにまとめる → data/<slug>/pack.json
// 使い方：node tool/pack.mjs <設定名>      （先に define → analyze）
// このパックの数字が「正」。文章（narrative.json）を書く時は、ここの数字と1つずつ照合する。
import {parseArgs, loadConfig, dataPath, readJson, writeJson, costSummary, mapSvg, lineSvg, esc, fmt, r1} from './lib.mjs';

const args = parseArgs(); const cfg = loadConfig(args._[0]);
const an = readJson(dataPath(cfg, 'analysis.json')), shops = readJson(dataPath(cfg, 'shops.json'));
if (!an) { console.log('先に analyze.mjs'); process.exit(1); }
const date = new Date().toISOString().slice(0, 10), cost = costSummary(cfg);
const k = (b, t) => `<div><b>${b}</b>${t}</div>`;
const pack = {slug: cfg.slug, type: cfg.type, date, who: cfg.who, label: cfg.label_ja, genre: cfg.genre_ja, city: cfg.city_ja, definition: cfg.define?.note || '', cost: {est: +cost.est.toFixed(4), actual: +cost.actual.toFixed(4)}, analysis: an};
pack.cost_text = cost.rows.length ? `約$${cost.actual.toFixed(2)}（${cost.rows.length}回の取得の合計。cost_log.tsv）` : '（cost_log.tsv に記録なし）';

if (cfg.type === 'A') {
  const A = an, T = A.area, th = A.themes;
  pack.kpis = [k(`${A.shops}店`, `分析した${cfg.genre_ja}（区に割り当てられた店${A.in_areas}）`), k(`${fmt(A.votes)}件`, '対象店の口コミ総数'), k(`★${A.wr}`, '口コミ数で重みづけした平均評価'),
    k(th ? `${fmt(th.total)}件` : '—', '本文を分類した低評価（★1〜2）')].join('');
  pack.market_bullets = [`店舗数${A.shops}店のうち、口コミ100件以上の店は${A.shops_100votes}店。評価4.5以上は${A.shops_45up}店、<b>4.0未満は${A.shops_below4}店</b>。`,
    `店名に「閉店」とある店が${A.closed}店（閉店済みの記載。まだ名簿に残るため、実際の稼働店数はこれより少ない可能性）。`,
    `口コミ数は上位店に集中（最大は約${fmt(A.votes_max)}件。中央値は約${fmt(A.votes_median)}件）。`].map(s => `<li>${s}</li>`).join('');
  pack.area_rows = T.rows.map(r => `<tr><td>${r.label}</td><td class="n">${r.n}</td><td class="n">${r.pop ? r.pop + '万' : '—'}</td><td class="n"><b>${r.per10 ?? '—'}</b></td><td class="n">${r.wr ?? '—'}</td><td class="n">${r.low ?? '—'}${r.low != null ? '%' : ''}</td><td class="n">${fmt(r.votes)}</td></tr>`).join('');
  pack.theme_rows = th ? th.rows.map(r => `<tr><td>${esc(r.k)}</td><td class="n">${r.n}</td><td class="n">${r.pct}%</td><td class="n">${r.shops}</td></tr>`).join('') : '';
  pack.map_svg = mapSvg(shops, cfg.map);
  pack.method = [`<b>データ</b>：Googleマップの掲載情報（${cfg.city_ja}、口コミ${cfg.list.min_votes}件以上）。対象の店${A.shops}店。取得日${date}。`,
    th ? `<b>口コミ</b>：口コミ${cfg.reviews.min_votes}件以上の店${A.reviews?.shops ?? '—'}店から、${cfg.reviews.plans.map(p => (p.sort === 'lowest_rating' ? '最低評価順' : p.sort === 'highest_rating' ? '最高評価順' : '新しい順') + p.depth + '件').join('と')}を取得（計${fmt(A.reviews?.fetched)}件）。低評価は店ごとの上限があり、口コミが多い店ほど取れた割合は小さくなります。` : '',
    th ? `<b>不満の分類は言葉の数え上げ（粗い）</b>。どの分類にも当たらなかった低評価が約${th.unclassified_pct}%（分類不能）。数字は傾向の目安として読んでください。` : '',
    `<b>人口は記憶による概算</b>で、依頼時に最新値へ差し替えが必要です。${cfg.area_note || ''}`,
    `<b>対象の定義に境界</b>があります（${cfg.define.note}）。個人営業の小さな店は、Googleマップ未登録の場合があります。`,
    '口コミは個人の体験であり、店の品質を断定するものではありません。レポートには店名を載せず、状況の言い換えだけを載せています。'].filter(Boolean).map(s => `<li>${s}</li>`).join('');
  pack.theme_total = th?.total ?? 0; pack.unclass = th?.unclassified_pct ?? '—';
} else {
  const B = an, dem = B.demand || [], pick = ['ピックルボール'];
  const row = x => `<tr><td>${esc(x.kw)}</td><td class="n">${fmt(x.first)}</td><td class="n"><b>${fmt(x.last)}</b></td><td class="n">${x.ratio != null ? x.ratio + '倍' : '—'}</td></tr>`;
  const tk = cfg.demand.table_keywords || dem.map(x => x.kw);
  pack.kw_rows = tk.map(w => dem.find(x => x.kw === w)).filter(Boolean).map(row).join('');
  const dm = readJson(dataPath(cfg, 'demand.json'));
  if (dm?.trends?.length) { const T = dm.trends; const ser = (cfg.demand.chart || []).map(([name, i, color, bold]) => ({name, color, bold, values: T.map(p => p.values[i])}));
    pack.chart = lineSvg(ser, T.map((p, i) => ({i, text: p.date_from.slice(0, 4), jan: p.date_from.slice(5, 7) === '01'})).filter(t => t.jan), {aria: '検索の関心の推移'}); }
  pack.shop_rows = B.by_segment.map(s => `<tr><td>${esc(s.segment)}</td><td class="n">${s.n}</td><td class="n">${fmt(s.votes)}</td></tr>`).join('');
  const R = B.reviews;
  pack.rev_rows = R ? R.by_segment.map(b => `<tr><td>${esc(b.segment)}</td><td class="n">${fmt(b.reviews)}</td><td class="n">${b.mean}</td><td class="n">${b.low}（${r1(b.low / b.reviews * 100, 0)}%）</td><td class="n">${b.five}（${r1(b.five / b.reviews * 100, 0)}%）</td><td class="n">${b.with_text}</td></tr>`).join('') : '';
  pack.sub_rows = (B.substitutes || []).map(s => `<tr><td>${esc((cfg.substitutes.find(x => x.categories?.includes(s.cat)) || {}).label || s.cat)}</td><td class="n">${s.total}</td></tr>`).join('');
  const th = B.themes_low; pack.theme_total = th?.total ?? 0; pack.unclass = th?.unclassified_pct ?? '—';
  pack.theme_line = th ? th.rows.filter(r => r.n).map(r => `${r.k}${r.n}件`).join('／') : '—';
  const top = dem.slice().sort((a, b) => (b.vol || 0) - (a.vol || 0))[0];
  pack.kpis = [top ? k(`${top.ratio ?? '—'}倍`, `「${esc(top.kw)}」の検索回数（12か月前→直近）`) : '', k(`${B.shops}か所`, `対象施設（${B.by_segment.map(s => s.segment + s.n).join('・')}）`), R ? k(`${fmt(R.total)}件`, '読んだ口コミ（全件）') : '', k(`${(B.substitutes || []).filter(s => s.total).length}種`, '店数を数えた代わりの施設')].join('');
  pack.method = [`<b>データ</b>：検索回数（Google広告データ・12か月）、Googleトレンド（${cfg.demand.trend_from}〜、${cfg.demand.trend_keywords.length}語を同じ目盛りで）、Googleマップの店名検索（${cfg.maps.keywords.length}語）、口コミ全件（1店最大${cfg.reviews.max_depth}件）。取得日${date}。`,
    `<b>対象の定義</b>：${cfg.define.note}`, `<b>検索回数は「ブームの強さ」ではなく関心の目安</b>。流行の定着は未確認です。`,
    th ? `口コミの言葉による分類は粗い目安で、分類不能が約${th.unclassified_pct}%あります。` : '', '総合施設（フットサル・ジム併設など）の口コミが混ざる場合は、競技のものと切り分けて読む必要があります。口コミ内の料金は未検証です。',
    '口コミは個人の体験であり、施設の品質を断定するものではありません。レポートには店名を載せず、状況の言い換えだけを載せています。'].filter(Boolean).map(s => `<li>${s}</li>`).join('');
}
writeJson(dataPath(cfg, 'pack.json'), pack);
console.log(`pack.json を作りました（${cfg.type}型）。数字カード：`);
console.log(JSON.stringify(cfg.type === 'A' ? {店数: an.shops, 区割当: an.in_areas, 口コミ: an.votes, 加重星: an.wr, 低評価分類: an.themes && {total: an.themes.total, 分類不能: an.themes.unclassified_pct + '%', 上位: an.themes.rows.slice(0, 4).map(r => r.k + r.n)}, 空白区: an.area.rows.filter(r => r.n <= 1).map(r => r.label)} : {対象: an.by_segment, 口コミ: an.reviews?.total, 需要: (an.demand || []).slice(0, 8).map(x => `${x.kw}:${x.first}→${x.last}`)}, null, 1));
