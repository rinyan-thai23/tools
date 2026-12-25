// 第3弾③：全国の店（旅館・ラーメン・着物店）各100件を取り、サイトに「英語ページ(/en/ 等)」があるか調べる。
// 使い方: NODE_USE_ENV_PROXY=1 node tool/extra_sites.mjs [--go]。--go なしは見積りだけ。
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'); const here=root;
const LOG=path.resolve(root,'../../business_research/cost_log.tsv');
const GO=process.argv.includes('--go'); const BASE='https://api.dataforseo.com/v3/';
const SEG=[['stay','japanese_inns'],['eat','ramen_restaurant'],['exp','kimono_store']];
const out=path.join(root,'data/raw3'); fs.mkdirSync(out,{recursive:true});
async function post(p,body){const r=await fetch(BASE+p,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});return r.json();}
const log=(id,svc,est,act,note)=>fs.appendFileSync(LOG,[new Date().toISOString().slice(0,16),'endpoint_catalog',id,svc,est,act.toFixed(5),(act-est).toFixed(5),note].join('\t')+'\n');
if(!GO){console.log('見積り：店リスト100件×3＝$0.144／サイト診断 約180サイト×4URL×$0.00015＝約$0.11');process.exit(0);}
const sites={};
for(const [seg,cat] of SEG){
  const f=path.join(out,'list_'+seg+'.json'); let d;
  if(fs.existsSync(f)) d=JSON.parse(fs.readFileSync(f,'utf8')); else {
    d=await post('business_data/business_listings/search/live',[{categories:[cat],filters:['address_info.country_code','=','JP'],limit:100}]);
    fs.writeFileSync(f,JSON.stringify(d)); log('y_list_'+seg,'business_listings/search',0.048,d.cost||0,'店リスト100件 '+seg);
  }
  const items=d.tasks[0].result[0].items; const dom=items.map(i=>i.domain).filter(Boolean);
  sites[seg]={n:items.length,domains:[...new Set(dom)]};
  console.log(seg,'店',items.length,'サイトあり',dom.length,'cost',d.cost);
}
fs.writeFileSync(path.join(out,'sites.json'),JSON.stringify(sites));
const pf=path.join(out,'site_probe.json'); const res=fs.existsSync(pf)?JSON.parse(fs.readFileSync(pf,'utf8')):{};
for(const [seg] of SEG){
  res[seg]??={};
  const urls=[]; for(const d of sites[seg].domains) for(const p of ['','en/','english/','eng/']) urls.push({d,p,u:'https://'+d+'/'+p});
  for(let i=0;i<urls.length;i+=20){
    const b=urls.slice(i,i+20);
    if(b.every(x=>res[seg][x.d]&&res[seg][x.d][x.p||'top']))continue;
    const r=await post('on_page/instant_pages',b.map(x=>({url:x.u})));
    log('y_probe_'+seg,'on_page/instant_pages',b.length*0.00015,r.cost||0,'サイト診断 '+b.length+'URL');
    b.forEach((x,k)=>{const t=r.tasks&&r.tasks[k]; const it=t&&t.result&&t.result[0]&&t.result[0].items&&t.result[0].items[0];
      (res[seg][x.d]??={})[x.p||'top']=it?{status:it.status_code,url:it.url,title:(it.meta&&it.meta.title)||'',desc:(it.meta&&it.meta.description)||'',canonical:it.meta&&it.meta.canonical}:{err:t&&t.status_code};});
    fs.writeFileSync(pf,JSON.stringify(res));
    console.log(seg,Math.min(i+20,urls.length),'/',urls.length,'cost',r.cost);
  }
}
fs.writeFileSync(path.join(out,'site_probe.json'),JSON.stringify(res));
