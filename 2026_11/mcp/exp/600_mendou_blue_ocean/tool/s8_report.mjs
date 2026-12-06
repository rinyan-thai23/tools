// 工程8：キーワード調査レポート（HTML）。検索回数は幅で表示（生データは出さない）
import fs from 'node:fs';
const d = new URL('../data/', import.meta.url);
const R = JSON.parse(fs.readFileSync(new URL('rows.json', d), 'utf8'));
const bucket = v => v === '' || v == null ? 'データなし' : v >= 200 ? '200以上' : v >= 50 ? '50〜199' : v >= 20 ? '20〜49' : '10〜19';
const pct = x => Math.round(x * 100) + '%';
const hit = R.filter(r => r.verdict === '狙い目'), mid = R.filter(r => r.verdict === '中'), hard = R.filter(r => r.verdict === '厳しい');
const hasHit = hit.filter(r => r.has === 'あり').sort((a, b) => (b.vol_kw || 0) - (a.vol_kw || 0) || b.easy - a.easy);
const noHit = hit.filter(r => r.has === 'なし').sort((a, b) => b.easy - a.easy);
const tr = r => `<tr><td><b>${r.kw}</b></td><td>${r.cat}</td><td class="n">${bucket(r.vol_kw)}</td><td class="n"><b>${pct(r.easy)}</b></td><td class="n">${r.ugc}/${r.weak}/${r.strong}</td></tr>`;
const g = {}; R.forEach(r => { (g[r.cat] ||= {n: 0, hit: 0, easy: 0, ex: []}); const o = g[r.cat]; o.n++; o.easy += r.easy; if (r.verdict === '狙い目') { o.hit++; if (o.ex.length < 4) o.ex.push(r.x); } });
const catRows = Object.entries(g).filter(([k]) => k !== 'その他').sort((a, b) => b[1].hit / b[1].n - a[1].hit / a[1].n).map(([k, v]) => `<tr><td><b>${k}</b></td><td class="n">${v.n}</td><td class="n">${v.hit}</td><td class="n">${pct(v.hit / v.n)}</td><td class="n">${pct(v.easy / v.n)}</td><td>${v.ex.join('、')}</td></tr>`).join('');
const ai = R.filter(r => r.ai === 'あり').length;
const soujiki = R.find(r => r.x === '掃除機');
const html = `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>「面倒」キーワード調査：ガラ空きの「Xが面倒」を探す</title>
<style>:root{--bg:#fbfaf8;--fg:#23201c;--ac:#c4541c;--mu:#6f665d;--ln:#e5ddd3;--card:#fff;--sf:rgba(196,84,28,.08)}@media(prefers-color-scheme:dark){:root{--bg:#1b1815;--fg:#f0e9e0;--ac:#f0905b;--mu:#b0a699;--ln:#38302a;--card:#25201b;--sf:rgba(240,144,91,.1)}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font-family:system-ui,-apple-system,"Hiragino Sans","Noto Sans JP",sans-serif;line-height:1.75;font-size:16px}main{max-width:820px;margin:0 auto;padding:20px 16px 80px}
h1{font-size:1.55rem;line-height:1.35;margin:.3em 0}h2{font-size:1.2rem;margin:2.2em 0 .6em;padding:.3em 0 .3em 12px;border-left:6px solid var(--ac)}.note{color:var(--mu);font-size:.85rem}.hl{background:var(--sf);border-radius:12px;padding:14px 16px;margin:14px 0}
table{border-collapse:collapse;width:100%;font-size:.86rem;background:var(--card)}th,td{border:1px solid var(--ln);padding:5px 8px;text-align:left;vertical-align:top}th{background:var(--sf);white-space:nowrap}.sc{overflow-x:auto;margin:10px 0}.n{text-align:right;white-space:nowrap}
.k{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:12px 0}.k div{background:var(--card);border:1px solid var(--ln);border-radius:10px;padding:10px 12px;font-size:.85rem;color:var(--mu)}.k b{display:block;font-size:1.5rem;color:var(--ac);line-height:1.3}li{margin:.3em 0}a{color:var(--ac)}</style></head><body><main>
<p class="note">キーワード調査レポート ・ 調べた日：2026-12-06 ・ データ：Googleの検索回数（広告データ）と検索結果の1ページ目（日本）</p>
<h1>「Xが面倒」の、ガラ空きを探す<br>「掃除機 面倒」の“X”を、${R.length}語ためした</h1>
<p><b>誰のための調査か：</b>SEOで記事を書く人（ブログ・アフィリエイト・メディア）。「掃除機 面倒」で検索すると、上位が知恵袋・note・個人ブログばかりでガラ空きでした。同じ形で、他に空いている「Xが面倒」はないか──その探し物リストです。</p>
<div class="k"><div><b>${R.length}語</b>調べた「X ＋ 面倒／めんどくさい」</div><div><b>${hit.length}語</b>狙い目（入りやすさ70%以上）</div><div><b>${hasHit.length}語</b>うち検索回数が取れた語</div><div><b>${noHit.length}語</b>うち回数が出ない語（ひっそり系）</div></div>
<h2>先にまとめ</h2>
<div class="hl"><ol>
<li><b>「Xが面倒」は、${pct(hit.length / R.length)}が狙い目でした。</b>${R.length}語のうち${hit.length}語は、1ページ目の7割以上が「個人やみんなが書くサイト」か「弱いサイト」です。</li>
<li><b>出発点の「掃除機 めんどくさい」は、実は中くらい（入りやすさ${pct(soujiki.easy)}）。</b>${hit.length}語は、これより空いています。</li>
<li><b>空きやすい分野は「料理・食」と「美容・身だしなみ」。</b>どちらも狙い目が約5割。逆に「家事・掃除」（21%）「育児」（17%）「人付き合い・仕事」（9%）は、狙い目の割合が低めでした。</li>
<li><b>「面倒」より「めんどくさい」のほうが、探されます。</b>回数が取れた115語のうち、「めんどくさい」のほうが大きいのが93語、同じが17語、「面倒」のほうが大きいのは5語だけ。記事タイトルにも話し言葉を。</li>
<li><b>注意：AI概要が、${R.length}語中${ai}語に出ています。</b>上位を取っても、AIの回答枠に押される可能性があります。</li></ol></div>
<h2>1. どうやって調べたか（6工程・費用は約$1.3）</h2>
<ol><li><b>物差し合わせ：</b>「掃除機 面倒」の1ページ目で、基準を決めた。</li><li><b>Xの候補：</b>暮らしの物・日常のこと 約250語を、DataForSEOの無料カテゴリ一覧と私の選別で作った。「面倒」を含む検索語を集める方法は、世話・意味・人間関係ばかりで使えなかった。</li><li><b>掛け算：</b>X × 「面倒」「めんどくさい」 で、検索回数（Google広告データ）を一括取得。</li><li><b>1ページ目の取得：</b>回数がある115語と、回数が出ない131語のうち取れた分を検索。</li><li><b>ドメインの強さ：</b>出てきた約1,100サイトの強さ（被リンク由来）を取得。</li><li><b>判定：</b>入りやすさ ＝ （UGC ＋ 弱いサイト）÷ 取得できた件数。</li></ol>
<p class="note">UGC＝知恵袋・note・YouTube・発言小町・アメブロ・Instagram・cosme・Reddit・X・掲示板など、みんなが書くサイト（私の分類）。弱いサイト＝被リンク由来の強さが250以下。強いサイト＝UGC以外で強さが500以上。<b>狙い目＝入りやすさ70%以上で、強いサイトが2つ以下。</b>表の数字「UGC/弱/強」はその内訳です。</p>
<h2>2. 分野別：どこが空いているか</h2>
<div class="sc"><table><tr><th>分野</th><th class="n">調べた語</th><th class="n">狙い目</th><th class="n">割合</th><th class="n">平均の入りやすさ</th><th>狙い目の例</th></tr>${catRows}</table></div>
<p class="note">分野は、対象の言葉から私が機械的に振り分けたものです。「その他」4語は省略。</p>
<h2>3. 狙い目（検索回数が取れた${hasHit.length}語）</h2>
<p>月間の検索回数は小さいですが、「回数がある＝探されている」ことが確認できた語です。</p>
<div class="sc"><table><tr><th>キーワード</th><th>分野</th><th class="n">月間回数の幅</th><th class="n">入りやすさ</th><th class="n">UGC/弱/強</th></tr>${hasHit.map(tr).join('')}</table></div>
<h2>4. 回数が出ないが空いている語（${noHit.length}語・上位${Math.min(20, noHit.length)}）</h2>
<p>Google広告のデータでは「回数なし」でした（とても小さい語）。探している人が少ない代わりに、<b>競争もほぼありません。</b>数を稼ぐ記事や、他の記事の見出し（ロングテール）に向きます。</p>
<div class="sc"><table><tr><th>キーワード</th><th>分野</th><th class="n">月間回数の幅</th><th class="n">入りやすさ</th><th class="n">UGC/弱/強</th></tr>${noHit.slice(0, 20).map(tr).join('')}</table></div>
<h2>5. 逆に、混んでいる語（避けるか、覚悟して書く）</h2>
<div class="sc"><table><tr><th>キーワード</th><th>分野</th><th class="n">月間回数の幅</th><th class="n">入りやすさ</th><th class="n">UGC/弱/強</th></tr>${hard.filter(r => r.has === 'あり').sort((a, b) => a.easy - b.easy).slice(0, 10).map(tr).join('')}</table></div>
<p class="note">引っ越し・脱毛・ダイエットなどは、入りやすさが4割前後で、狙い目ではありませんでした。</p>
<h2>6. 使い方（書く人へ）</h2>
<ul><li><b>まず「狙い目」×「回数がある」から。</b>歯磨き・ドライヤー・買い物・メイク・白髪染めは、回数が大きめで空いています。</li><li><b>書き方のヒント：</b>上位が知恵袋やnoteなら、「みんなの本音を整理した記事」が勝ちやすい形です（体験談の言い換え・比較表・チェックリスト）。</li><li><b>1語だけでなく、同じXの「めんどくさい」「面倒」「だるい」などをまとめて1記事に。</b></li><li>公開前に、その語の1ページ目を自分の目でも見てください。</li></ul>
<h2>7. 限界</h2>
<ul><li>検索回数は<b>Google広告の概算</b>で、10回未満は出ません。「回数なし」は需要ゼロの意味ではありません。</li><li>1ページ目は<b>取る時点の1回分</b>です。検索結果は変わります。</li><li>UGC・弱い・強いの分類は、ドメイン名と被リンクの強さによる機械的な判定で、サイトの中身は読んでいません。</li><li>AI概要が出る語では、順位が取れても流入が減る可能性があります。</li><li>Xの候補は私が選んだ約250語で、網羅ではありません。仕事・お金・手続き系は少なめです。</li><li>取得に失敗した10語（照明、消臭、洗面所など）は含まれていません。</li></ul>
<p class="note">ダウンロード：<a href="mendou_keywords.tsv">mendou_keywords.tsv</a>（全${R.length}語・検索回数は幅で表示）。この調査はAIの支援で作成しています。</p>
</main></body></html>`;
fs.writeFileSync(new URL('../report/index.html', import.meta.url), html); console.log('ok', html.length, hasHit.length, noHit.length);
