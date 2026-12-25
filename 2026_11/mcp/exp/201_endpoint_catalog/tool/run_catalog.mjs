// 図鑑の実行。使い方: NODE_USE_ENV_PROXY=1 node tool/run_catalog.mjs [--go] [--only id,id] [--optional]
// --go なしは見積りだけ。1本1回。生データは data/raw/<id>.json。費用は cost_log.tsv に追記。
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const _pf=process.argv.includes('--plan')?process.argv[process.argv.indexOf('--plan')+1]:'./plan.mjs';
const _m=await import(_pf); const PLAN=_m.PLAN||_m.PLAN2, OPTIONAL=_m.OPTIONAL||[];
const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(here,'..');
const LOG=path.resolve(root,'../../business_research/cost_log.tsv');
const args=process.argv.slice(2);
const GO=args.includes('--go');
const only=args.includes('--only')?args[args.indexOf('--only')+1].split(','):null;
const list=(args.includes('--optional')?OPTIONAL:PLAN).filter(p=>!only||only.includes(p.id));
const CAP=3.0, SINGLE_MAX=0.10;
const CAT={ryokan:'japanese_inns',ramen:'ramen_restaurant',kimono_rental:'kimono_store',candy_store:'candy_store'};
const MODEL={chat_gpt:'gpt-5.5',perplexity:'sonar'};
const BASE='https://api.dataforseo.com/v3/';
const RAWNAME=process.argv.includes('--raw')?process.argv[process.argv.indexOf('--raw')+1]:'raw';
const rawDir=path.join(root,'data',RAWNAME); fs.mkdirSync(rawDir,{recursive:true});
const stateFile=path.join(root,'data/run_state'+(RAWNAME==='raw'?'':'_'+RAWNAME)+'.json');
const state=fs.existsSync(stateFile)?JSON.parse(fs.readFileSync(stateFile,'utf8')):{};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function deepFind(o,key){ if(o==null||typeof o!=='object')return undefined; if(key in o&&o[key]!=null&&typeof o[key]!=='object')return o[key];
  for(const v of Array.isArray(o)?o:Object.values(o)){const r=deepFind(v,key); if(r!==undefined)return r;} }
function resolve(body,p){
  const s=JSON.stringify(body)
    .replace(/@cat:([a-z_]+)/g,(_,k)=>CAT[k]||k)
    .replace(/"@model"/g,()=>JSON.stringify(MODEL[p.path.includes('perplexity')?'perplexity':'chat_gpt']))
    .replace(/"(cid:)?@(\w+)\.(\w+)"/g,(_,pre,id,f)=>{const st=state[id]; const v=st&&st.result&&deepFind(st.result,f); if(v===undefined)throw new Error('依存値なし '+id+'.'+f); return JSON.stringify((pre||'')+v);});
  return JSON.parse(s);
}
async function call(method,p,body){
  const r=await fetch(BASE+p,{method,headers:{'content-type':'application/json'},body:body?JSON.stringify([body]):undefined});
  const t=await r.text(); let d; try{d=JSON.parse(t)}catch{d={http:r.status,text:t.slice(0,300)}}
  return {http:r.status,d};
}
function logCost(p,actual,note){
  const est=p.est, diff=(actual-est);
  const row=[new Date().toISOString().slice(0,16),'endpoint_catalog',p.id,p.path.replace(/\/(live|task_post).*$/,''),est,actual.toFixed(5),diff.toFixed(5),note].join('\t')+'\n';
  fs.appendFileSync(LOG,row);
}
let total=0;
for(const p of list){
  if(p.after && !(state[p.after]&&state[p.after].ok)){ console.log(p.id,'SKIP（前提',p.after,'が失敗）'); state[p.id]={ok:false,skipped:true}; continue; }
  let body; try{body=resolve(p.body,p)}catch(e){console.log(p.id,'SKIP',e.message); state[p.id]={ok:false,skipped:true};continue;}
  if(p.est>SINGLE_MAX){console.log(p.id,'見積り>0.10 なので止める');continue;}
  if(!GO){console.log(p.id,p.path,p.est);continue;}
  if(total>CAP-0.2){console.log('上限に近いので停止');break;}
  let res;
  try{
    const {http,d}=await call('POST',p.path,body);
    let cost=d.cost||0, task=d.tasks&&d.tasks[0], code=task&&task.status_code, msg=task&&task.status_message;
    let result=task&&task.result, final=d;
    if(p.mode==='task'&&code===20100){
      const id=task.id, g=p.path.replace('/task_post','/task_get')+(p.path.startsWith('business_data')?'':'/advanced')+'/'+id;
      for(let i=0;i<14;i++){await sleep(10000); const r=await call('GET',g); const t2=r.d.tasks&&r.d.tasks[0];
        if(t2&&t2.status_code===20000){final={post:d,get:r.d};result=t2.result;code=20000;msg='Ok.';cost+=r.d.cost||0;break;}
        if(t2&&t2.status_code!==40601&&t2.status_code!==40602&&t2.status_code!==20100){final={post:d,get:r.d};code=t2.status_code;msg=t2.status_message;break;}}
    }
    const ok=code===20000;
    fs.writeFileSync(path.join(rawDir,p.id+'.json'),JSON.stringify({id:p.id,path:p.path,request:body,http,status_code:code,status_message:msg,cost,response:final}));
    state[p.id]={ok,code,msg,cost,result:ok?result:undefined};
    total+=cost; logCost(p,cost,(ok?'ok ':'失敗 '+code+' '+String(msg).slice(0,60)+' ')+(p.seg||''));
    console.log(p.id,ok?'OK':'NG',code,String(msg).slice(0,70),'cost',cost,'est',p.est);
  }catch(e){ console.log(p.id,'ERR',e.message); state[p.id]={ok:false,err:e.message}; }
  fs.writeFileSync(stateFile,JSON.stringify(state));
}
console.log('今回の合計',total.toFixed(4));
