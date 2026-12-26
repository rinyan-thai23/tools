// 第7弾①：4業種×(50店×4か所)の店リスト。--go で実行。保存済みは再取得しない。
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),out=path.join(root,'data/_local_raw/s7');fs.mkdirSync(out,{recursive:true});
const LOG=path.resolve(root,'../../business_research/cost_log.tsv');
if(!process.argv.includes('--go')){console.log('見積り 16回×$0.03=$0.48');process.exit(0)}
const JP=['address_info.country_code','=','JP'];
const S={stay:['japanese_inns',JP],eat:['ramen_restaurant',JP],exp:['costume_rental_service',[JP,'and',['title','regex','着物|和服|きもの|[Kk]imono|KIMONO']]],buy:['souvenir_store',JP]};
async function get(s,k,offset){
  const f=path.join(out,`list_${s}_${k}.json`);if(fs.existsSync(f))return JSON.parse(fs.readFileSync(f,'utf8'));
  const r=await fetch('https://api.dataforseo.com/v3/business_data/business_listings/search/live',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify([{categories:[S[s][0]],filters:S[s][1],limit:50,offset}])});
  const d=await r.json(),t=d.tasks?.[0];const ok=t?.status_code===20000;
  fs.appendFileSync(LOG,[new Date().toISOString().slice(0,16),'endpoint_catalog',`t_list_${s}_${k}`,'business_listings/search',0.03,(d.cost||0).toFixed(5),((d.cost||0)-0.03).toFixed(5),(ok?'ok ':'失敗 '+t?.status_message+' ')+'offset '+offset].join('\t')+'\n');
  if(!ok)throw new Error(s+k+' '+(t?.status_message||d.status_message));
  fs.writeFileSync(f,JSON.stringify(d));return d;
}
await Promise.all(Object.keys(S).map(async s=>{try{
  const a=await get(s,0,0),tot=a.tasks[0].result[0].total_count,step=Math.floor(Math.min(tot,10000)/4);
  const more=tot>200?await Promise.all([1,2,3].map(k=>get(s,k,step*k))):[];
  console.log(s,'全国',tot,'取得',[a,...more].map(d=>d.tasks[0].result[0].items.length),'cost',[a,...more].reduce((x,d)=>x+d.cost,0).toFixed(4));
}catch(e){console.log('NG',e.message)}}));
