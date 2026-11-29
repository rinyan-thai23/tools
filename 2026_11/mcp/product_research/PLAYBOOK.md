# 商品調査の型（Amazon口コミ起点の開発前調査レポート）

最初に決める。**誰を喜ばせるのか。** 道具（API・AI）は、そのあとの枝葉。
実証：猫の自動トイレ（`exp/023_cat_litter_genre_test/`）。

## 0. 誰のため（ここから始める）
- **依頼主**：これからこの商品を作る（作り直す）会社。
- **決めたいこと**：参入するか／何を作るか／何を外してはいけないか。
- **最終的に喜ぶ人**：その商品を使う人（猫トイレなら、お世話を減らしたい飼い主）。レポートはこの人の困りごとから逆算する。
- 毎回自分に聞く：「この結論で、依頼主は明日何を決められる？」「使う人は、なぜ喜ぶ？」
- **強引チェック**：データの形に合わせて需要を作っていないか。売り先（依頼主）が本当にいるか。低ければ作らず、オーナーに聞く。

## 道具の置き場
```
product_research/
  PLAYBOOK.md  CHECKLIST.md  cost_log.tsv（実費の記録）
  config/<ジャンル>.json     ← ジャンル1つ＝設定1枚。ここだけ書き換える
  tool/                      ← 動かすのは設定名だけ
  template/report.html       ← 依頼主向けレポートの雛形
  data/<ジャンル>/           ← 取った数字・集計・材料パック
  data/<ジャンル>/_local_raw/ ← 口コミ本文などの生データ（gitignore。リポジトリに入れない）
```
実行は `cd 2026_11/mcp && npm i`、`NODE_USE_ENV_PROXY=1`。

## ルール（お金）
- **API前に、種類・件数・およその金額を見せて止まる。オーナーの「やって」を待つ。** 全ツールは `--go` を付けない限り見積りだけ（`--dry-run` も同じ）。
- 実費は自動で `cost_log.tsv` へ（見積り・実費・差）。ズレが大きいと警告が出る → 正直に報告する。
- Apify：今月の使用が **$4** に近づくと自動で止まる（無料枠は$5）。確認：`GET https://api.apify.com/v2/users/me/limits` の `current.monthlyUsageUsd`。
- Amazonのログイン済みcookieを使う方法は採用しない。

## 手順
| # | やること | 道具 | 費用の目安 |
|---|---|---|---|
| 1 | 設定を書く：検索語、本体の必須語・除外語、価格の下限、検索語リスト | `config/<名前>.json`（`_template.json`を写す） | 0 |
| 2 | **小テスト**：材料が足りるか（本体の数・販売数の目安・Googleの口コミ） | `probe.mjs` | 約$0.015（約2円） |
| 3 | 材料集め（市場地図・検索回数）→ 絞る・数える | `collect.mjs --steps market,volume` → `analyze.mjs` | 約$0.09 |
| 4 | 良し悪しの全体像（Amazon要約）、低評価の生の声 | `collect.mjs --steps summary,critical` | 約$0.2〜0.6（下記） |
| 5 | **読む**（AIがこのセッション内で）：`_local_raw/` の低評価を全文読み、項目別に分類して数える → `reading.json` | 人／AI | 0 |
| 6 | **言い換える**：場面が浮かぶ長さに。コピペ禁止 | 人／AI | 0 |
| 7 | 材料パック→下書き→文章を書く（`narrative.json`） | `pack.mjs` → `render.mjs` | 0 |
| 8 | 品質チェック（`lint.mjs`＋`CHECKLIST.md`）→ 公開 → 記録 | `lint.mjs` | 0 |

順番は守る。**小テストで足りなければ、そこで止めてオーナーに相談**（無理に作らない）。

### 材料の中身
- **市場地図**（DataForSEO `merchant/amazon/products/live/advanced`、日本=2392・ja_JP・depth100、$0.0033）：価格・星・評価件数・bought_past_month・ベストセラー印。
- **需要**（`keywords_data/google_ads/search_volume/live`、$0.09、最大1000語）：12か月の推移とCPC。
- **全体像**（Apify `memo23/amazon-reviews-scraper`、`marketplaces:["co.jp"]`、`maxReviewsPerProduct:1`、`includeProductSummary:true`）：「お客様の声」要約・項目別の言及数・星の分布。10商品で約$0.25。**要約が出ない商品もある**（猫トイレは6/10）。
- **生の声**（Apify `junglee/amazon-reviews-scraper`、`filterByRatings:["critical"]`、`maxReviews:10`、`sort:"recent"`）：**必ず1商品ずつ別々に**。ログインなしでは1条件10件まで。1件$0.006（猫トイレ実績：5商品で約$0.18）。
- Googleショッピング口コミ（`merchant/google/products`→`reviews`）：猫トイレの本体では薄く（5〜6件）使えなかった。ジャンルで違うので、小テストで確かめる。

### 絞り込み（ここを間違えると全部の数字が狂う）
- 必須語（タイトル）、価格の下限、除外語（袋・砂・消臭剤・シート・マット・ステップ…）、ASIN重複除外。`analyze.mjs` が落とした内訳（重複／価格下限／必須語／除外）を出す。**除外の数が妙に多い・少ない時は、タイトルを目で見る。**
- 例：猫トイレの023の61商品には、半自動トイレと砂セットが2つ混ざっていた（`reproduce.mjs` で再現・発見）。今の設定では59。

### 数える
価格帯ごとの商品数・評価件数・加重平均星、ブランド別の評価件数、検索の伸び、消耗品の売れ方。
- **月間検索の配列は新しい月から並ぶ。** 時系列に直すのは `analyze.mjs` がやる（手で見る時は逆順にする）。
- 集計の「約」と「重複あり」は限界欄に書く。

## 7. レポートの組み立て（依頼主目線）
結論 → 市場 → 競合カルテ → 不満の優先順位 → 要求仕様のたたき台（**必須／強く推奨／あると差がつく**、それぞれ根拠つき）→ 勝ち筋3案と「やらないこと」→ リスク → 追加で確認すべき10項目 → 方法と限界。
- 雛形：`template/report.html`。数字の表は `render.mjs` が `material_pack.json` から作る。文章は `data/<ジャンル>/narrative.json` に書く（スロット名は `render.mjs` の冒頭に書いてある）。
- 実名の商品は「口コミでこう言われている」と**出典を明記**し、品質を断定しない。口コミ本文は保存せず、場面の言い換えだけ載せる。

## 8. 公開と記録
1. `exp/NNN_<ジャンル>/` に README・data（数字のみ）・report を置く（番号は100番台。作る前に `ls exp` で重複確認。共有ファイルは小さく編集し、push前に `git pull --rebase origin main`）。
2. `deploy/build-lab.mjs` の NAMES に追加 → `node build-lab.mjs` → `CLOUDFLARE_ACCOUNT_ID=04b402248ae5c56d6d24177a0f812040 CLOUDFLARE_API_TOKEN=proxy-injected npx --yes wrangler@4 deploy -c wrangler.lab.jsonc`。公開後は約25秒古い。確認は `?t=$RANDOM`。
3. `INDEX.tsv`・`URLS.md`・`README.md` を更新。さらに `mcp/HOME.tsv`（date, group, title, for_who, url。タブ区切り）に1行足す（groupは「依頼主向けレポート」）。mainに直接commit/push（PRなし）。

## つまずきの記録（同じ失敗を避ける）
- 「自動トイレ」検索には消耗品が混ざる。本体の絞り込みが必須。
- 月間検索は新しい月から並ぶ。
- 星の絞り込みを複数指定すると片方しか効かないことがある（`"critical"`が安全）。
- 複数URLをまとめると、レビューが最初の1商品分しか返らない → 1商品ずつ。
- 文章中の数字は、必ず元データと照合する（「夏に下がる」が実は2〜4月、「過半」が実は約7割、と直した）。
- 要約を詰めすぎると「抽象的すぎる」と言われた。場面が見える長さにする。
- 要約の「箱の種類」が違う商品が混ざる（猫トイレでは要約が「ゴミ箱」と書かれた商品があった）。要約の主語を確認する。

## 未実走の所（正直に）
`collect.mjs` の Apify 部分（summary・critical）は、**配線だけで未実走**。Apifyの出力の形が想定と違えば `extractSummaries` や入力名（junglee の `productUrls`）を直す。初回は `--only <ASIN>` で1商品だけ試運転する。
