// キーワード候補：Labs keyword_ideas（$0.012＋1語$0.00012）。メンズ脱毛の種から、検索回数・広告単価・難易度・検索意図を取る
import fs from 'node:fs'; import path from 'node:path';
import {connect} from '../../../lib/mcp.mjs';
const out = path.resolve(path.dirname(process.argv[1]), '../data'); const m = await connect();
const seeds = ['メンズ脱毛', 'ヒゲ脱毛', 'メンズ脱毛 おすすめ', 'メンズ脱毛 料金', 'メンズ脱毛 クリニック', 'メンズ脱毛 サロン', 'vio脱毛 メンズ', '全身脱毛 メンズ'];
const r = await m.api('/v3/dataforseo_labs/google/keyword_ideas/live', [{keywords: seeds, location_code: 2392, language_code: 'ja', limit: 700, include_serp_info: false, filters: [['keyword', 'like', '%脱毛%']], order_by: ['keyword_info.search_volume,desc']}]);
const t = r.tasks?.[0]; const res = t?.result?.[0]; const items = res?.items || [];
fs.writeFileSync(path.join(out, 'kw_ideas_raw.json'), JSON.stringify({status: t?.status_code, total: res?.total_count, items}));
console.log(t?.status_code, t?.status_message, 'total', res?.total_count, '取得', items.length, '費用', m.cost.toFixed(4));
const k = items[0]; console.log(JSON.stringify({kw: k?.keyword, info: k?.keyword_info && {v: k.keyword_info.search_volume, cpc: k.keyword_info.cpc, comp: k.keyword_info.competition}, prop: k?.keyword_properties, intent: k?.search_intent_info?.main_intent}).slice(0, 400));
await m.close();
