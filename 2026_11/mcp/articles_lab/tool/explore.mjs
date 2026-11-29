// ネタ探し：無料の辞書→安く数える。まず --dry-run で見積りを出して止まる。
// 使い方（見積り）: node tool/explore.mjs count --keyword サウナ --lat 35.68 --lng 139.76 --radius 25000 --dry-run
// 実行は、オーナーの「やって」の後だけ。NODE_USE_ENV_PROXY=1 を付ける。
import {appendFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
const a=process.argv.slice(2),mode=a[0],o={};
for(let i=1;i<a.length;i++)if(a[i].startsWith('--')){const k=a[i].slice(2);o[k]=(a[i+1]&&!a[i+1].startsWith('--'))?a[++i]:true}
const PRICE={count:{ep:'business_data/business_listings/search',base:0.012,per:0.00036},volume:{ep:'keywords_data/google_ads/search_volume',base:0.09,per:0},trend:{ep:'keywords_data/dataforseo_trends/explore',base:0.0012,per:0},maps:{ep:'serp/google/maps/live/advanced',base:0.002,per:0}};
const p=PRICE[mode];
if(!p){console.log('mode: count | volume | trend | maps  （--dry-run で見積り、--out data/x.json、--slug 記事名、--limit 件数）');process.exit(1)}
const limit=+(o.limit||1);
const est=p.base+p.per*limit;
console.log(`[見積り] ${p.ep}  件数=${limit}  約$${est.toFixed(4)}（約${Math.round(est*155)}円）`);
if(o['dry-run']||!o.go){console.log(o['dry-run']?'--dry-run: ここで止まります。':'--go が無いので実行しません。承認後に --go を付けてください。');process.exit(0)}
const log=(act)=>appendFileSync(new URL('../cost_log.tsv',import.meta.url),[new Date().toISOString().slice(0,10),o.slug||'',p.ep,est.toFixed(4),act.toFixed(4),o.note||''].join('\t')+'\n');
const {connect}=await import('../../lib/mcp.mjs');const c=await connect();
let body;
if(mode==='count')body=[{categories:o.categories?o.categories.split(','):undefined,location_coordinate:`${o.lat},${o.lng},${o.radius||25000}`,filters:o.filters?JSON.parse(o.filters):undefined,limit}];
if(mode==='volume')body=[{keywords:o.keywords.split(','),location_code:2392,language_code:'ja'}];
if(mode==='trend')body=[{keywords:o.keywords.split(','),location_code:2392,type:'web',time_range:'past_5_years'}];
if(mode==='maps')body=[{keyword:o.keyword,location_coordinate:`${o.lat},${o.lng},14z`,language_code:'ja'}];
const r=await c.api('/v3/'+p.ep,body);
if(o.out){mkdirSync(dirname(o.out),{recursive:true});writeFileSync(o.out,JSON.stringify(r,null,1))}
console.log('実費 $'+(c.cost||0));log(c.cost||0);await c.close();
