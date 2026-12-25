import json,re
s=json.load(open('data/summary.json'))
# (ids, 領域, endpoint, ①中身, ③鮮度, ④キー, ⑤欠け・注意, ⑥他で簡単か, 使える度)
R=[
(['s01a','s01b','s01c','s01d'],'SERP','google/organic/live/advanced','海外（米国・英語）から見た検索結果。順位・URL・タイトル・スニペット・関連質問など。4棚で1回ずつ','取得した瞬間。ただし載っている記事の日付は2018〜2026が混在（古い記事が上位に居座る）','keyword／domain／url','organicのurl／domainが google.com/goto…（中継URL）に隠れる（40件中40件）。本当のサイト名は breadcrumb と website_name に入っている。件数は13〜17（広告・関連枠込み）。2回目で上位10のうち8が共通・位置ぴったり6（第2弾）','手作業なら簡単。毎回回すなら有料が必要','◎ 「大手に誰が勝っているか」が見える'),
(['s02a','s02b'],'SERP','google/maps/live/advanced','地図検索の上位20店（日本全体・英語）。店名・住所・評価・口コミ数・電話・サイト・cid','取得した瞬間','cid／place_id／domain','2回目で20店とも同じ順（第2弾）。40店中：サイトなし9／電話なし5／営業時間なし21。価格帯は全件なし','手作業なら簡単','◎ 店リストの入口。cidで他とつながる'),
(['s03'],'SERP','google/local_finder/live/advanced','ローカルファインダーの上位20店（東京駅周辺・ramen）','取得した瞬間','cid','項目は地図より少ない（19欄）','手作業なら簡単','○ 地図とほぼ同じ。単独の出番は小さい'),
(['s04'],'SERP','google/news/live/advanced','ニュース10件（「インバウンド 地方」日本語）。見出し・媒体・日付','2026-06〜2026-12。直近まで入る','url／domain','10件。日付あり','無料のニュース検索で足りる','○ 記事の「今週の話題」欄に使える'),
(['s05'],'SERP','google/images/live/advanced','画像検索（dagashi）。画像URL・出典サイト','取得した瞬間','domain','105件。画像は権利があるので転載できない','手作業なら簡単','△ 出典ドメインの分布くらい'),
(['s06'],'SERP','google/autocomplete/live/advanced','入力途中の候補15個（japan trip …）','取得した瞬間','keyword','候補のみ。回数は付かない','無料のツールで足りる','○ 記事のネタ出し用。安い'),
(['s07'],'SERP','google/ai_mode/live/advanced','GoogleのAIモードの回答文＋出典。「混雑を避ける初訪日」への答え','取得した瞬間。2回目は文が約半分の長さで、挙がる町も一部入れ替わった（第2弾）','keyword／出典url','1件。回答は長文','AIモードは手作業で見られるが記録は面倒','◎ 「AIにどう答えられるか」の証拠になる'),
(['k01'],'Keywords Data','google_ads/search_volume/live','12語の月間検索回数（米国）・12か月推移・広告単価(cpc)・競合度','直近月（2026-11）まで','keyword／location','12語中、検索回数なし：2（minshuku guesthouse japan／dagashi japanese snacks＝小さすぎて出ない）。1回$0.09で最大1000語','Google広告の画面で見られるが無料は大まかな幅のみ','◎ 棚の大きさ比べの主役。ryokan 60,500／ramen 22,200／kimono rental 390'),
(['k02'],'Keywords Data','dataforseo_trends/explore/live','最大5語の週ごとの関心の推移（相対値0〜100）','直近まで（2026-12末まで）','keyword','相対値で件数ではない','Googleトレンドで手作業可','◎ 季節の山を見る。1回$0.0012と激安'),
(['k03'],'Keywords Data','dataforseo_trends/demography/live','語ごとの年齢層・性別の分布','直近12か月','keyword','相対値。ryokanは18〜24が最大、ramenは55歳以上がほぼゼロ。母集団は不明','ほぼ他にない','◎ 「誰が探すか」が見える珍しい項目'),
(['k04'],'Keywords Data','dataforseo_trends/subregion_interests/live','語ごとの州別（米国）の関心の強さ','直近12か月','keyword／州名','相対値。州名は文字列（IDなし）','Googleトレンドで手作業可','◎ 「どの州の人が来るか」。例：ryokanはCalifornia 37など'),
(['k05'],'Keywords Data','google_trends/explore/live','Googleトレンドそのもの（時系列・関連語）','直近12か月','keyword','k02とほぼ同じ内容。件数は1','Googleトレンドで無料','△ k02で足りる'),
(['k06'],'Keywords Data','clickstream_data/bulk_search_volume/live','別の推計方式（クリック行動）の検索回数','直近月（2026-11）まで','keyword','12語中、値なし4。値の規模はk01と違う（ryokan 23,307対60,500）','ほぼ他にない','○ 別の目盛りでの裏取り'),
(['l01'],'Labs','google/keyword_overview/live','語ごとの検索回数・競合度・検索意図・被リンク数・難易度など39欄','keyword_info：2026-12-10〜16。検索意図：2026-04（古め）','keyword','検索回数が出ない語あり','有料ツール（Ahrefs等）で見られる','◎ 1回$0.013で12語。棚の「全体像」の定番'),
(['l02'],'Labs','google/keyword_suggestions/live','1語から派生する語（部分一致）。回数付き','2026-12中旬','keyword','10件まで取得（上限指定）','有料ツールで見られる','○ 記事ネタ'),
(['l03'],'Labs','google/keyword_ideas/live','複数語から広げた案。総数1,739,444件ぶんから上位20件','2026-12中旬','keyword','総数が大きい（取りすぎ注意）','有料ツールで見られる','○ 棚の周辺語の広がりが分かる'),
(['l04'],'Labs','google/related_keywords/live','「検索した人が次に探す語」','2026-12中旬','keyword','6件（depth 1）','有料ツールで見られる','○'),
(['l05'],'Labs','google/ranked_keywords/live','あるサイトが検索上位にいる語の一覧。japan-guide.comは91,595語','2026-09〜2026-12','domain／keyword','前回順位も入る','有料ツールで見られる','◎ 大手の「勝ち語」を見るのに使える'),
(['l06'],'Labs','google/competitors_domain/live','同じ語で競っているサイト（全193,626）','取得時点の集計','domain','','有料ツールで見られる','○'),
(['l07'],'Labs','google/domain_rank_overview/live','サイトの推定アクセス・語数の概要','取得時点','domain','','有料ツールで見られる','○ 1回$0.012の名刺代わり'),
(['l08'],'Labs','google/serp_competitors/live','12語の検索結果に出てくるサイトの上位（全475サイト）','取得時点','domain','','有料ツールで見られる','◎ 「この棚で勝っているのは誰か」が1回で出る'),
(['l09'],'Labs','google/search_intent/live','語ごとの「調べる／買う／場所を探す」の分類と確率','2026-04〜（古め）','keyword','確率が低いものあり（0.44など）','有料ツールで見られる','○'),
(['l10'],'Labs','google/historical_keyword_data/live','語ごとの月次の検索回数・単価の履歴（1語ごと数年分）','直近月まで','keyword','サイズが大きい（4語で229KB）','有料ツールで見られる','◎ 季節・伸び方を数字で出せる'),
(['l11'],'Labs','google/domain_intersection/live','2サイトが両方上位にいる語（77欄）','取得時点','domain／keyword','欄が多い','有料ツールで見られる','○'),
(['l12'],'Labs','google/bulk_traffic_estimation/live','複数サイトの推定アクセス','取得時点','domain','','有料ツールで見られる','○ 競合比較の1枚に'),
(['b01'],'Backlinks','backlinks/summary/live','サイトの被リンク数（japan-guide.com：510,537本）・順位・CMS・スパム点','現在値（初検出2019-01）','domain','購読の壁なし（そのまま通った）','有料ツールで見られる','○'),
(['b02'],'Backlinks','backlinks/referring_domains/live','リンクをくれているサイト一覧（26,968）','first_seen 2019〜2024','domain','','有料ツールで見られる','○ 「どこに載れば効くか」'),
(['o01'],'On-Page','on_page/instant_pages','1ページの診断（122欄：タイトル・速度・リンクなど）','取得した瞬間（2026-12-25）','url','','無料ツールで見られる','○ 店のサイト診断の入口。1ページ$0.00015'),
(['o02'],'On-Page','on_page/content_parsing/live','ページ本文を構造化して取得','取得した瞬間','url','本文のコピーは保存しない扱い','簡単','△'),
(['o03'],'On-Page','on_page/lighthouse/live/json','Lighthouse（速度・アクセシビリティ等）。1ファイル1MB','取得した瞬間','url','/en/ を指定しても /de/de/ に飛ばされた＝言語ごとの見え方に注意','無料ツールで見られる','○ 店サイトの「重い・読みにくい」を数値に'),
(['d01'],'Domain Analytics','technologies/domain_technologies/live','サイトで使われている技術（CMS・予約・解析など）','取得時点','domain','','有料ツールで見られる','◎ 店のサイトが「何で作られているか」'),
(['d02'],'Domain Analytics','technologies/domains_by_technology/live','語（ryokan）をタイトルに含むサイト一覧（総数216）','取得時点（last_visited入り）','domain','キーワード指定で宿サイトのリストが取れる。技術名の指定は綴りに厳しい','ほぼ他にない','○ 宿サイトの営業リスト用'),
(['c01'],'Content Analysis','search/live','語（ryokan）を含むWebページ（総数318,652）。サイト順位・言語・国','fetch_time 2026-03〜2026-12','url／domain','','ほぼ他にない','○ 言及の広がり'),
(['c02'],'Content Analysis','sentiment_analysis/live','語の評判の感情分布（嬉しい／怒りなど）とサイト別件数','集計時点','keyword','出力が入れ子で読みにくい','ほぼ他にない','△ 数値の根拠はまだ弱い'),
(['c03'],'Content Analysis','phrase_trends/live','語の言及数の月次推移','2025-12〜（直近まで）','keyword／date','','ほぼ他にない','○'),
(['e01a','e01b','e01c','e01d'],'Business Data','business_listings/search/live','全国（国コードJP）の店リスト。旅館9,740／ラーメン41,395／着物店5,526／お菓子屋383。店名・住所・座標・電話・サイト・評価・営業時間・属性','last_updated 2025-11〜2026-12（多くは2026-07〜）。first_seenは2024年以降のみ＝開業日には使えない','cid／place_id／domain／座標','20店中：サイトなし5・電話なし3・説明なし8・営業時間なし7・価格帯なし17','Googleマップを集めれば取れるが手間大','◎ 全国の店数・サイト有無・評価の出発点。1店$0.00036'),
(['e02a','e02b'],'Business Data','business_listings/categories_aggregation/live','カテゴリの集計。旅館：9,740件・サイトあり5,839（約6割）・近い業種・属性（サウナ付き221など）','last_updated 同上','category','費用は店数に比例（全国9,740店$0.048／群馬331店$0.028／群馬のお菓子屋2店$0.012）。県で絞れる（第2弾）','ほぼ他にない（自前で数える必要）','◎ 「全国で何店・サイトがない店はどれくらい」が1回で出る'),
(['e03'],'Business Data','google/my_business_info/live','1店の詳細（cid指定）。説明・カテゴリ・営業時間・属性・評価の内訳','取得した瞬間','cid／place_id','cidで引ける。キーワード指定は「結果なし」になりやすい（旅館名だけでは出ず）','Googleマップで見られる','○ 個別相談の1店診断に'),
(['e04'],'Business Data','google/questions_and_answers/live','店への質問と回答','—','cid','1店試して「結果なし」。$0.0054はかかる','Googleマップで見られる','△ 質問が付く店は少ないかも（1店だけの結果）'),
(['e05'],'Business Data','trustpilot/search/task_post→task_get','Trustpilot上の会社検索（JAPANiCAN：口コミ12件・★2.5）','取得時点','domain','日本の小さな店は載っていない可能性が高い','手作業で簡単','△ 日本の事業者向きではない'),
(['e06'],'Business Data','tripadvisor/search/task_post→task_get','Tripadvisor上の施設検索（ryokan）。件数30・口コミ数・種別','取得時点','url_path','','手作業で簡単','◎ 海外客が見る場所での順位・口コミ数'),
(['e07'],'Business Data','tripadvisor/reviews/task_post→task_get','Tripadvisorの口コミ（10件取得。★・訪問日・投稿日・言語・本文）','訪問日2026-10〜2026-12','url_path','本文は保存せず（ルール）。投稿者の国の欄はない（言語の欄のみ）','手作業で簡単','○ 口コミの言語から客層を推し量れる程度（国は出ない）'),
(['e08'],'Business Data','google/hotel_searches/live','Googleホテル検索の一覧（ryokan kyoto）18件。★・評価・価格帯','取得した瞬間','hotel_identifier','料金は日付指定で変わる','Googleトラベルで見られる','○'),
(['e09'],'Business Data','google/hotel_info/live/advanced','1ホテルの詳細（住所・電話・説明・日付指定のOTA別料金。例：Booking.com $145/2名1泊）','取得した瞬間','hotel_identifier','','Googleトラベルで見られる','○'),
(['m01'],'Merchant','amazon/products/live/advanced','Amazon.comの検索結果（dagashi japanese candy）62件。価格・評価・先月の購入数','取得した瞬間','data_asin','価格なし12／評価なし11／購入数なし36（62件中）','手作業で簡単','○ 海外で駄菓子が売られているかの証拠'),
(['m02'],'Merchant','amazon/asin/live/advanced','1商品の詳細（説明・画像・評価・売り手）','取得した瞬間','data_asin','','手作業で簡単','○'),
(['m03'],'Merchant','google/products/task_post→task_get','Googleショッピングの結果（japanese candy gift）44件','取得した瞬間','url／seller','','手作業で簡単','○'),
(['a01'],'App Data','google/app_searches/task_post→task_get','Google Playのアプリ検索（japan travel）13件。評価・口コミ数','取得した瞬間','app_id','','手作業で簡単','○ 訪日客が使うアプリの把握'),
(['a02'],'App Data','apple/app_searches/task_post→task_get','App Storeのアプリ検索100件','取得した瞬間','app_id','','手作業で簡単','○'),
(['a03'],'App Data','google/app_reviews/task_post→task_get','アプリの口コミ（150件）。日付・★','2018〜2026-12','app_id','本文は保存せず（ルール）。新しい順ではない可能性','手作業で簡単','△ 事業者向けの材料にしにくい'),
(['i01'],'AI Optimization','ai_keyword_data/keywords_search_volume/live','「AIへの質問」としての語の月間回数（ryokan：5,355）と12か月推移','直近月（2026-11）まで','keyword','値の欄名は ai_search_volume（検索回数とは別名）。小さい語は欠ける','ほぼ他にない','◎ 「AIで探される量」。検索回数との並びが面白い'),
(['i02'],'AI Optimization','chat_gpt/llm_responses/live','ChatGPT（gpt-5.5）に質問した回答文＋使用トークン','取得した瞬間','prompt','2回目で町の名前が半分ほど入れ替わった（第2弾）。実費は見積りの1.7倍','手作業で見られるが、記録・比較が面倒','◎ 事業者名・地名が出るかをチェックできる'),
(['i03'],'AI Optimization','perplexity/llm_responses/live','Perplexity（sonar）の回答＋参照サイト一覧（検索つき）','取得した瞬間','prompt／出典url','','手作業で見られる','◎ 出典＝AIが引くサイトが分かる'),
(['i04'],'AI Optimization','chat_gpt/llm_scraper/live/advanced','ChatGPT画面の回答（markdown）＋出典＋関連検索。259KB','取得した瞬間','prompt','サイズが大きい','手作業で見られる','◎ 実際の画面の再現。出典の分布が取れる'),
]
import csv
head=['id','領域','エンドポイント','①何が入っているか','②実費USD','見積りUSD','③鮮度（更新日・データの時点）','④つなぐ項目','⑤欠け・注意','⑥他で簡単に手に入るか','使える度']
rows=[]
for ids,area,ep,what,fresh,key,gaps,easy,use in R:
    act=sum(s[i]['cost'] for i in ids); est=sum(s[i]['est'] for i in ids)
    rows.append(['/'.join(ids),area,ep,what,f'{act:.4f}',f'{est:.4f}',fresh,key,gaps,easy,use])
with open('CATALOG.tsv','w',newline='') as f:
    w=csv.writer(f,delimiter='\t'); w.writerow(head); w.writerows(rows)
print(len(rows),'rows',sum(float(r[4]) for r in rows))
