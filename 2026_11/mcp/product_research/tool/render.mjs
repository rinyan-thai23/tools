// レポートの下書きを作る（APIなし・無料）。 使い方：node tool/render.mjs <設定名> [--out <path>]
// template/report.html の {{スロット}} を埋める。
//   数字の表（検索・価格帯・ブランド・不満の順位・方法と限界）は material_pack.json から自動で作る。
//   文章（結論・読み取り・競合カルテ・要求仕様・勝ち筋・リスク・確認10項目）は data/<slug>/narrative.json に、AIが書いたHTMLを入れる。
//   narrative.json の例：{"TITLE":"…","TITLE_BR":"猫の自動トイレ<br>開発前調査レポート","TARGET":"…","INTRO":"…","CONCLUSIONS":"<ol>…</ol>","VOLUME_NOTES":"…", …}
//   埋まっていないスロットは「【未記入:NAME】」と出て、最後に一覧を警告する（公開前に0にする）。
import fs from 'node:fs';
import path from 'node:path';
import {parseArgs, loadConfig, dataPath, readJson, ROOT} from './lib.mjs';

const args = parseArgs(); const cfg = loadConfig(args._[0]);
const pack = readJson(dataPath(cfg, 'material_pack.json')); if (!pack) { console.log('material_pack.json が無い。先に pack.mjs'); process.exit(1); }
const nar = readJson(dataPath(cfg, 'narrative.json'), {});
const esc = s => String(s ?? '').replace(/[&<>]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;'}[c]));
const n = x => (x == null ? '—' : Number(x).toLocaleString('ja-JP'));
const ym = m => (m ? `${m[0]}/${String(m[1]).padStart(2, '0')}` : '—');
const table = (head, rows, cls = []) => `<div class="sc"><table><tr>${head.map((h, i) => `<th${cls[i] ? ` class="${cls[i]}"` : ''}>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map((c, i) => `<td${cls[i] ? ` class="${cls[i]}"` : ''}>${c}</td>`).join('')}</tr>`).join('')}</table></div>`;

const m = pack.market, gen = {};
const withVol = (pack.demand || []).filter(d => d.latest);
gen.VOLUME_TABLE = withVol.length ? table(['検索語', '直近(' + ym(withVol[0].latest) + ')', '12か月前', '12か月の最小〜最大', '広告単価(1クリック)'],
  withVol.map(d => [esc(d.kw), n(d.latest[2]), n(d.first[2]), `${n(d.min)}〜${n(d.max)}`, d.cpc != null ? `約$${d.cpc.toFixed(2)}` : '—']), ['', 'n', 'n', 'n', 'n']) : '<p class="note">検索回数データなし</p>';
gen.BANDS_TABLE = table(['価格帯', '商品数', '評価件数合計', '加重平均★'], Object.entries(m.bands).map(([k, v]) => [k, n(v.n), n(v.votes), v.wavg ?? '—']), ['', 'n', 'n', 'n']);
gen.BODY_RULE = `本体の絞り込み：タイトルに「${cfg.body.must_all.join('」「')}」を含み、${n(cfg.body.min_price)}円以上、除外語（${(cfg.body.exclude || []).join('・') || 'なし'}）を除き、重複ASINを除外。検索${m.search_total}件→ユニーク${m.unique}→本体${m.body_count}商品。加重平均は評価件数で重みをつけた星の平均。`;
gen.BRANDS_TEXT = '<p>評価件数の多い順に、' + m.brands.slice(0, 6).map(b => `${esc(b.name)}（${b.n}商品、約${n(b.votes)}件、★${b.wavg ?? '—'}）`).join('、') + '。' + (m.top_share_of_votes?.length ? `上位2ブランドで評価件数の約${Math.round(m.top_share_of_votes.reduce((s, x) => s + (x.share || 0), 0) * 100)}%。` : '') + '</p>';
gen.KPIS = `<div class="k"><div><b>${m.body_count}商品</b>分析した本体</div><div><b>約${n(m.top.reduce((s, t) => s + t.votes, 0))}件</b>上位${m.top.length}商品の評価件数</div>${pack.reading?.read ? `<div><b>${pack.reading.read.reviews}件</b>全文を読んだ低評価（${pack.reading.read.products}商品）</div>` : ''}</div>`;
gen.PRIORITY_TABLE = pack.reading?.categories?.length ? table(['順', '不満の種類', '件数', '内容'], [...pack.reading.categories].sort((a, b) => b.count - a.count).map((c, i) => [i + 1, `<b>${esc(c.name)}</b>`, '約' + c.count, esc(c.what || '')]), ['', '', 'n', '']) : '';
gen.READ_NOTE = pack.reading?.read ? `${pack.reading.read.products}商品の低評価（★1〜3）を全文読み、1件に複数の内容があれば重複して数えました。手作業の集計のため「約」付き。件数が少ないので傾向として読んでください。` : '';
gen.METHOD = '<ul>' + [
  `データ：Amazon.co.jp「${esc(cfg.search.keyword)}」検索（${m.search_total}件、うち本体${m.body_count}）、Amazon要約と評価分布（${pack.summaries.length}商品中${pack.summaries.filter(s => s.aspects?.length).length}商品で要約あり）、検索回数（Google広告データ）。取得日${pack.built_at}。`,
  ...pack.limits.map(esc), `実費：DataForSEO 約$${(pack.cost_usd.dataforseo || 0).toFixed(3)}、Apify 約$${(pack.cost_usd.apify || 0).toFixed(3)}（cost_log.tsv）。為替は1ドル＝150円で概算。`,
  ...(nar.METHOD_EXTRA ? [nar.METHOD_EXTRA] : [])].map(x => `<li>${x}</li>`).join('') + '</ul>';

const vals = {...gen, ...nar, TITLE: nar.TITLE || `${cfg.label_ja} 開発前調査レポート（見本）`, TITLE_BR: nar.TITLE_BR || `${cfg.label_ja}<br>開発前調査レポート`, DATE: pack.built_at, TARGET: nar.TARGET || `Amazon.co.jp「${cfg.search.keyword}」本体、日本市場`};
const missing = [];
let html = fs.readFileSync(path.join(ROOT, 'template/report.html'), 'utf8').replace(/\{\{([A-Z_]+)\}\}/g, (_, k) => { if (vals[k] != null && vals[k] !== '') return vals[k]; missing.push(k); return `<span class="must">【未記入:${k}】</span>`; });
const out = args.out ? path.resolve(args.out) : dataPath(cfg, 'report_draft.html');
fs.writeFileSync(out, html);
console.log(`下書き → ${out}`);
console.log(missing.length ? `未記入スロット ${missing.length}：${[...new Set(missing)].join(', ')}\n（narrative.json に書く。公開前に0にする）` : '未記入なし');
