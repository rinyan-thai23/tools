// 工程2b：Labs keyword_ideas（$0.012＋1語$0.00012）。「面倒」「めんどくさい」を含む検索語を取る
import fs from 'node:fs'; import {connect} from '../../../lib/mcp.mjs';
const m = await connect();
const f = [['keyword', 'like', '%面倒%'], 'or', ['keyword', 'like', '%めんどくさい%'], 'or', ['keyword', 'like', '%めんどう%']];
const r = await m.api('/v3/dataforseo_labs/google/keyword_ideas/live', [{keywords: ['面倒', 'めんどくさい', '面倒くさい', 'めんどう'], location_code: 2392, language_code: 'ja', limit: 700, include_serp_info: false, filters: f, order_by: ['keyword_info.search_volume,desc']}]);
fs.writeFileSync(new URL('../data/s2b_ideas.json', import.meta.url), JSON.stringify(r));
const t = r.tasks?.[0]; console.log('費用', m.cost, t?.status_message, '総数', t?.result?.[0]?.total_count, '取得', t?.result?.[0]?.items?.length);
await m.close();
