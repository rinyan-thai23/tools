// 工程7：TSV と レポート用データを作る
import fs from 'node:fs';
const d = new URL('../data/', import.meta.url);
const rd = f => JSON.parse(fs.readFileSync(new URL(f, d), 'utf8'));
const J = rd('s6_judged.json'), V = rd('s3_volumes.json').rows, TB = Object.fromEntries(rd('s3_x_table.json').map(o => [o.x, o]));
const vol = Object.fromEntries(V.map(r => [r.k, r]));
const CAT = [
  ['家事・掃除', /掃除|洗濯|アイロン|ゴミ|排水|換気|カビ|結露|窓|網戸|布団|シーツ|枕|毛布|カーペット|ラグ|絨毯|ソファ|カーテン|ブラインド|スポンジ|押し入れ|衣替え|風呂|トイレ|洗面|食洗|食器|洗剤|柔軟|シミ|毛玉|干し|乾燥|除湿|消臭|除菌|芳香|フロア|冷蔵庫|コンロ|レンジフード|エアコン|フィルター|電球|照明|ライト|時計|マットレス|掃除機|ドラム式/],
  ['料理・食', /料理|献立|作り置き|弁当|包丁|まな板|鍋|フライパン|炊飯|圧力|ミキサー|ホームベーカリー|コーヒー|レンジ|オーブン|トースター|ホットプレート|ケトル|せいろ|ぼんじり|食品|タッパー|カトラリー|水筒|ペットボトル|買い物|スーパー|ネットスーパー|水$|ウォーター|浄水|冷蔵庫整理/],
  ['美容・身だしなみ', /脱毛|ムダ毛|髭|シェービング|ヘア|ドライヤー|髪|白髪|スキンケア|化粧|メイク|ネイル|マニキュア|爪|耳掃除|日焼け|エクステ|身支度|身だしなみ|コンタクト|メガネ|目薬|老眼|マスク|手荒れ|手洗い|歯|フロス|マウス/],
  ['健康・運動', /ダイエット|体重|血圧|薬|サプリ|プロテイン|ジム|ヨガ|ストレッチ|筋トレ|ランニング|腰痛|肩こり|マッサージ|睡眠|二度寝|朝起き|花粉|冬の乾燥|寝具|夜泣き/],
  ['ペット・庭・虫', /犬|猫|ペット|抜け毛|トリミング|庭|草むしり|芝|落ち葉|水やり|植木|プランター|ガーデ|害虫|ゴキブリ|蚊|虫よけ/],
  ['育児・子ども', /赤ちゃん|オムツ|ミルク|哺乳|離乳|抱っこ|ベビー|チャイルド|子ども|体操着|上履き|水着|スイミング|習い事|宿題/],
  ['お出かけ・移動・手続き', /自転車|駐輪|通勤|電車|雨|傘|レインコート|梅雨|靴|鍵|スマートキー|玄関|郵便|宅配|ポスト|引っ越し|荷造り|荷解き|手続き|住所変更|帰省|電気代|節電|ガス|水道|料金|暖房|こたつ|扇風機|サーキュレーター|加湿|空気清浄|裾上げ/],
  ['人付き合い・仕事', /飲み会|雑談|労災|報連相|課題|研修|説明|客注|合理的配慮|咀嚼|ahamo|重い買い物/],
];
const cat = x => (CAT.find(([, re]) => re.test(x)) || ['その他'])[0];
const rows = J.map(r => { const t = TB[r.x] || {}; const kw = vol[r.kw]; const axis = r.kw.endsWith('めんどくさい') ? 'めんどくさい' : '面倒';
  const verdict = r.easy >= 0.7 && r.strong <= 2 ? '狙い目' : r.easy >= 0.5 ? '中' : '厳しい';
  return {kw: r.kw, x: r.x, cat: cat(r.x), axis, vol_kw: kw?.v ?? '', vol_a: t.a ?? '', vol_b: t.b ?? '', has: (t.a || t.b) ? 'あり' : 'なし', cpc: kw?.cpc ?? '', easy: r.easy, ugc: r.ugc, weak: r.weak, strong: r.strong, n: r.n, ai: r.ai ? 'あり' : 'なし', verdict, top: r.top.join(' / ')}; })
  .sort((a, b) => (b.verdict === '狙い目') - (a.verdict === '狙い目') || b.easy - a.easy || (Number(b.vol_kw) || 0) - (Number(a.vol_kw) || 0));
const H = ['キーワード', 'X(対象)', '分野', '軸', '検索回数(このキーワード)', '面倒の回数', 'めんどくさいの回数', '回数データ', 'クリック単価USD', '入りやすさ', 'UGC数', '弱いサイト数', '強いサイト数', '取得件数', 'AI概要', '判定', '上位3ドメイン'];
const bucket = v => v === '' || v == null ? 'データなし' : v >= 200 ? '200以上' : v >= 50 ? '50〜199' : v >= 20 ? '20〜49' : '10〜19';
const full = [H.join('\t'), ...rows.map(r => [r.kw, r.x, r.cat, r.axis, r.vol_kw, r.vol_a, r.vol_b, r.has, r.cpc, r.easy, r.ugc, r.weak, r.strong, r.n, r.ai, r.verdict, r.top].join('\t'))].join('\n');
fs.writeFileSync(new URL('mendou_keywords_full.tsv', d), full);
// 公開用：検索回数は幅で表示（DataForSEOの生データを出さない）、クリック単価は出さない
const HP = ['キーワード', 'X(対象)', '分野', '軸', '検索回数の幅', '入りやすさ', 'UGC数', '弱いサイト数', '強いサイト数', '取得件数', 'AI概要', '判定', '上位3ドメイン'];
fs.mkdirSync(new URL('../report/', import.meta.url), {recursive: true});
fs.writeFileSync(new URL('../report/mendou_keywords.tsv', import.meta.url), [HP.join('\t'), ...rows.map(r => [r.kw, r.x, r.cat, r.axis, bucket(r.vol_kw), r.easy, r.ugc, r.weak, r.strong, r.n, r.ai, r.verdict, r.top].join('\t'))].join('\n'));
fs.writeFileSync(new URL('rows.json', d), JSON.stringify(rows));
const g = {}; rows.forEach(r => { (g[r.cat] ||= {n: 0, hit: 0, easy: 0}); g[r.cat].n++; g[r.cat].easy += r.easy; if (r.verdict === '狙い目') g[r.cat].hit++; });
console.log(rows.length, '狙い目', rows.filter(r => r.verdict === '狙い目').length, '中', rows.filter(r => r.verdict === '中').length, '厳しい', rows.filter(r => r.verdict === '厳しい').length);
console.log('回数あり', rows.filter(r => r.has === 'あり').length, 'うち狙い目', rows.filter(r => r.has === 'あり' && r.verdict === '狙い目').length, '／なし', rows.filter(r => r.has === 'なし').length, 'うち狙い目', rows.filter(r => r.has === 'なし' && r.verdict === '狙い目').length);
console.log(Object.entries(g).map(([k, v]) => `${k} ${v.n}語 狙い目${v.hit} 平均${(v.easy / v.n).toFixed(2)}`).join('\n'));
const ax = {}; rows.forEach(r => { (ax[r.axis] ||= []).push(r.easy) }); console.log(Object.entries(ax).map(([k, a]) => k + ' ' + a.length + '語 平均' + (a.reduce((s, x) => s + x, 0) / a.length).toFixed(2)).join(' / '));
console.log('その他:', rows.filter(r => r.cat === 'その他').map(r => r.x).join(','));
console.log('AIなし', rows.filter(r => r.ai === 'なし').map(r => r.kw).join(','));
