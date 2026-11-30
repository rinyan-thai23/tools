import fs from 'node:fs'; import path from 'node:path';
import {connect} from '../../../lib/mcp.mjs';
const D = path.resolve(path.dirname(process.argv[1]), '../data/en_issue');
const kws = ['レインコート','扇風機','制汗剤','除湿機','登山','テント','キャンプ','日焼け止め','トレッキングシューズ','サーキュレーター','ソロキャンプ','ポータブル電源','釣り','睡眠 サプリ','プロテイン','炭酸水','ロードバイク','キャットフード','ダンベル','スノーピーク','ヨガマット','頭皮ケア','リュック','ノンアルコール ビール','焚き火台','ピックルボール','パデル','サウナ'];
const m = await connect(); const res = {};
for (let i = 0; i < kws.length; i += 4) { const batch = kws.slice(i, i + 4); const r = await m.api('/v3/keywords_data/dataforseo_trends/explore/live', [{keywords: [...batch, 'ボルダリング'], location_code: 2392, type: 'web', date_from: '2021-01-01'}]);
  const g = (r.tasks?.[0]?.result?.[0]?.items || []).find(x => x.type === 'dataforseo_trends_graph'); const data = g?.data || [];
  [...batch].forEach((k, j) => { res[k] = {v: data.map(p => p.values[j]), dates: data.map(p => p.date_from.slice(0, 7))}; }); }
fs.writeFileSync(path.join(D, 'yoy.json'), JSON.stringify(res)); const avg = a => a.reduce((x, y) => x + y, 0) / a.length; const out = {};
for (const [k, o] of Object.entries(res)) { const n = o.v.length; const a = avg(o.v.slice(n - 12)), b = avg(o.v.slice(n - 24, n - 12)), c = avg(o.v.slice(n - 36, n - 24)); out[k] = {yoy: b > 0 ? a / b : null, yoy2: c > 0 ? b / c : null}; }
fs.writeFileSync(path.join(D, 'yoy_rows.json'), JSON.stringify(out)); console.log('費用', m.cost.toFixed(4)); Object.entries(out).sort((a, b) => (b[1].yoy || 0) - (a[1].yoy || 0)).forEach(([k, o]) => console.log(k, '|', o.yoy?.toFixed(2), '|', o.yoy2?.toFixed(2))); await m.close();
