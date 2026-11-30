// 季節を除いた伸び：Googleトレンド系データ（2021年〜）で、直近12か月と、その前の12か月を比べる。4語＋基準語1つを1回で（$0.0012×7）
import fs from 'node:fs'; import path from 'node:path';
import {connect} from '../../../lib/mcp.mjs';
const out = path.resolve(path.dirname(process.argv[1]), '../data');
const kws = ['ピックルボール','パデル','墓じまい','害虫駆除','家庭用蓄電池','雨漏り','登山 初心者','犬 ホテル','エアコン クリーニング','キャンプ 初心者','V2H','防災グッズ','ポータブル電源','旅行保険','睡眠 サプリ','屋根 修理','楽天モバイル 乗り換え','グランピング','キャンピングカー レンタル','EV 充電','サウナ ハット','民泊','空き家 売却','リフォーム 見積もり','遺品整理','AI 資格','永代供養','自動車保険 乗り換え'];
const m = await connect(); const res = {};
for (let i = 0; i < kws.length; i += 4) { const batch = kws.slice(i, i + 4); const r = await m.api('/v3/keywords_data/dataforseo_trends/explore/live', [{keywords: [...batch, 'ボルダリング'], location_code: 2392, type: 'web', date_from: '2021-01-01'}]);
  const g = (r.tasks?.[0]?.result?.[0]?.items || []).find(x => x.type === 'dataforseo_trends_graph'); const data = g?.data || []; const all = [...batch, 'ボルダリング'];
  all.forEach((k, j) => { const v = data.map(p => p.values[j]); if (k === 'ボルダリング' && res[k]) return; res[k] = {dates: data.map(p => p.date_from.slice(0, 7)), v, anchor: data.map(p => p.values[4])}; }); }
fs.writeFileSync(path.join(out, 'trends_yoy.json'), JSON.stringify(res)); console.log('取得', Object.keys(res).length, '費用', m.cost.toFixed(4)); await m.close();
