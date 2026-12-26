// 第7弾②：営業中の店のリンク先を読み、HTMLを保存。--go [--limit N]。保存済みは再取得しない。
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),D=path.join(root,'data/_local_raw/s7'),H=path.join(D,'html');fs.mkdirSync(H,{recursive:true});
const LOG=path.resolve(root,'../../business_research/cost_log.tsv');
const a=process.argv,lim=a.includes('--limit')?+a[a.indexOf('--limit')+1]:1e9,src=a.includes('--urls')?a[a.indexOf('--urls')+1]:'urls_top.json';
const urls=JSON.parse(fs.readFileSync(path.join(D,src),'utf8')).slice(0,lim);
const key=u=>crypto.createHash('md5').update(u).digest('hex');
const todo=urls.filter(u=>!fs.existsSync(path.join(H,key(u)+'.json')));
console.log('対象',urls.length,'未取得',todo.length,'見積り $',(todo.length*0.00015).toFixed(4));if(!a.includes('--go'))process.exit(0);
const B='https://api.dataforseo.com/v3/on_page/';let cost=0,n=0,q=[...todo];const end=Date.now()+100e3;
const post=async(p,b)=>{const r=await fetch(B+p,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify([b]),signal:AbortSignal.timeout(60e3)});return r.json()};
async function work(){while(q.length&&Date.now()<end){const u=q.shift();try{
  const d=await post('instant_pages',{url:u,store_raw_html:true,accept_language:'ja-JP'});cost+=d.cost||0;const t=d.tasks?.[0],it=t?.result?.[0]?.items?.[0];
  if(t?.status_code!==20000){console.log('NG',t?.status_code,t?.status_message);continue}
  let html=null;if(it?.status_code===200){const h=await post('raw_html',{id:t.id,url:it.url||u});cost+=h.cost||0;html=h.tasks?.[0]?.result?.[0]?.items?.html??null}
  fs.writeFileSync(path.join(H,key(u)+'.json'),JSON.stringify({u,status:it?.status_code,final:it?.url,location:it?.location,type:it?.resource_type,title:it?.meta?.title,desc:it?.meta?.description,html}));n++;
}catch(e){console.log('ERR',e.message)}}}
await Promise.all(Array.from({length:20},work));
if(cost||n)fs.appendFileSync(LOG,[new Date().toISOString().slice(0,16),'endpoint_catalog','t_sites','on_page/instant_pages+raw_html',(todo.length*0.00015).toFixed(5),cost.toFixed(5),(cost-todo.length*0.00015).toFixed(5),n+'ページ '+src].join('\t')+'\n');
console.log('取得',n,'残り',q.length,'cost',cost.toFixed(5));
