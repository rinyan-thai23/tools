# product_research — 商品調査の仕組み（誰のため→材料→読む→依頼主向けレポート）

猫の自動トイレ（023）で実証した型を、設定ファイル1枚で何度でも回せる形にしたもの。
手順は **PLAYBOOK.md**、公開前の確認は **CHECKLIST.md**。

## 使い方（ジャンルを追加する時）
```
cd 2026_11/mcp && npm i && export NODE_USE_ENV_PROXY=1
cp product_research/config/_template.json product_research/config/<ジャンル>.json   # 書き換える
node product_research/tool/probe.mjs <ジャンル>                      # 見積りだけ表示して止まる
node product_research/tool/probe.mjs <ジャンル> --go                 # オーナーの「やって」のあと
node product_research/tool/collect.mjs <ジャンル> --steps market,volume [--go]
node product_research/tool/analyze.mjs <ジャンル>                    # 絞る・数える（無料）
node product_research/tool/collect.mjs <ジャンル> --steps summary,critical [--only ASIN] [--go]
# 低評価を読む（AI）→ data/<ジャンル>/reading.json、文章 → narrative.json
node product_research/tool/pack.mjs <ジャンル> && node product_research/tool/render.mjs <ジャンル>
node product_research/tool/lint.mjs data/<ジャンル>/report_draft.html <ジャンル>
```

| ツール | やること | 費用 |
|---|---|---|
| `probe.mjs` | 小テスト（材料が足りるか） | 約$0.015 |
| `collect.mjs` | 市場地図・検索回数・Apify要約・低評価の全文 | 各ステップの見積りを表示 |
| `analyze.mjs` | 本体に絞る／価格帯・ブランド・検索・消耗品を数える | 0 |
| `pack.mjs` | 材料パックJSON（`data/<ジャンル>/material_pack.json`） | 0 |
| `render.mjs` | 雛形に数字の表を差し込んだ下書き | 0 |
| `lint.mjs` | 機械チェック | 0 |
| `reproduce.mjs` | 保存済みの生データで前回レポートの数字が出るか確認 | 0 |

- **`--go` なしは見積りだけ**（API未実行）。実費は `cost_log.tsv` に自動記録。Apifyは月$4で自動停止。
- 口コミ本文は `data/<ジャンル>/_local_raw/`（gitignore）にだけ置く。リポジトリに入れない。
- 再現確認：`node tool/reproduce.mjs cat_litter`（023のAmazon生データから、本体61・価格帯・加重平均★が一致）。
