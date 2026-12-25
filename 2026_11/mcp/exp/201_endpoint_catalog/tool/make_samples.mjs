// 生データから「短い実例（先頭数件）」を data/samples/ に作る。口コミ本文・画像URLなどの長い文字は切る。
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const rawDir=path.join(root,'data/raw'), out=path.join(root,'data/samples'); fs.mkdirSync(out,{recursive:true});
const REVIEW_TEXT=new Set(['e07','a03']);           // 他サイトの口コミ：本文系の項目は落とす
const DROP=/^(review_text|original_review_text|review_highlights|user_profile|helpful_votes|responses|text|title_en|original_title_en|rating_distribution|images|images_url|xpath|icon|image_url|logo|main_image|overview_images|photo)$/;
function clean(o,id,d=0){
  if(Array.isArray(o)) return o.slice(0,3).map(x=>clean(x,id,d+1));
  if(o&&typeof o==='object'){const r={};for(const [k,v] of Object.entries(o)){ if(REVIEW_TEXT.has(id)&&/text|review|title|description|snippet|user|author|content/i.test(k)&&typeof v!=='number'&&!/^(review_id|reviews_count|rating)$/.test(k)) continue; if(DROP.test(k)) continue; r[k]=clean(v,id,d+1);} return r;}
  if(typeof o==='string'&&o.length>240) return o.slice(0,240)+'…';
  return o;
}
for(const f of fs.readdirSync(rawDir).filter(x=>x.endsWith('.json'))){
  const id=f.replace('.json',''); const j=JSON.parse(fs.readFileSync(path.join(rawDir,f),'utf8'));
  const resp=j.response.get||j.response; const t=resp.tasks&&resp.tasks[0];
  const res=t&&t.result&&t.result[0];
  const s={id,path:j.path,request:j.request,status:j.status_message,cost:j.cost,note:'先頭数件だけの短い実例。生データはtar.gz（口コミ系を除く）',result:clean(res&&id==='o03'?{lighthouseVersion:res.lighthouseVersion,finalUrl:res.finalUrl,fetchTime:res.fetchTime,categories:'(略)'}:res,id)};
  fs.writeFileSync(path.join(out,id+'.json'),JSON.stringify(s,null,1));
}
console.log('samples done');
