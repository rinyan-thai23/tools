// 生データ(data/raw/*.json)を読み、図鑑の材料を data/summary.json に出す。
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
import {PLAN} from './plan.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const raw=path.join(root,'data/raw');
const dateRe=/(\d{4}-\d{2}-\d{2})/;
function flat(o,pre='',out={},depth=0){ if(o==null){out[pre]=null;return out;}
  if(Array.isArray(o)){ out[pre]=o.length?'[array]':null; return out;}
  if(typeof o==='object'){ if(depth>=2){out[pre]='{obj}';return out;} for(const [k,v] of Object.entries(o)) flat(v,pre?pre+'.'+k:k,out,depth+1); return out;}
  out[pre]=o; return out; }
const sum={};
for(const p of PLAN){
  const f=path.join(raw,p.id+'.json'); if(!fs.existsSync(f)){sum[p.id]={missing:true};continue;}
  const j=JSON.parse(fs.readFileSync(f,'utf8'));
  const resp=j.response.get||j.response; const t=resp.tasks&&resp.tasks[0]; const res=t&&t.result&&t.result[0];
  const s={id:p.id,path:p.path,seg:p.seg,ok:j.status_code===20000,status:j.status_message,cost:j.cost,est:p.est,bytes:fs.statSync(f).size};
  if(res){ s.top=Object.fromEntries(Object.entries(res).filter(([k,v])=>typeof v!=='object'||v===null).slice(0,14));
    let items=res.items; if(!Array.isArray(items)){ const arr=Object.entries(res).find(([k,v])=>Array.isArray(v)&&v.length&&typeof v[0]==='object'); items=arr?arr[1]:null; s.itemsKey=arr?arr[0]:null;}
    if(Array.isArray(items)&&items.length){ s.n=items.length; const cnt={},nul={}; const dates=[];
      for(const it of items){ const fl=flat(it); for(const [k,v] of Object.entries(fl)){cnt[k]=(cnt[k]||0)+1; if(v===null||v===''||v==='[array]'&&false)nul[k]=(nul[k]||0)+1; if(typeof v==='string'&&/date|time|updated|first_seen|timestamp/i.test(k)){const m=v.match(dateRe); if(m)dates.push([k,m[1]]);}}}
      s.fields=Object.keys(cnt).length; s.nullrate=Object.fromEntries(Object.entries(nul).map(([k,v])=>[k,+(v/items.length).toFixed(2)]).filter(([k,v])=>v>=0.3).slice(0,12));
      s.keys=Object.keys(cnt).slice(0,40);
      const byk={}; for(const [k,d] of dates){(byk[k]??=[]).push(d)}
      s.dates=Object.fromEntries(Object.entries(byk).map(([k,v])=>{v.sort();return [k,[v[0],v[v.length-1]]]}).slice(0,4));
      s.sample=JSON.stringify(items[0]).slice(0,700);
    } else s.sample=JSON.stringify(res).slice(0,700);
  } else s.err=JSON.stringify(t&&{c:t.status_code,m:t.status_message});
  sum[p.id]=s;
}
fs.writeFileSync(path.join(root,'data/summary.json'),JSON.stringify(sum,null,1));
console.log(Object.keys(sum).length,'done');
