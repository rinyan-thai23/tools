// SVG図表の部品（外部ライブラリなし）。使い方: import {bar,line,table,dots} from './svg.mjs'
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const C={fg:'currentColor',acc:'#2a9d6f',mute:'#889'};
// 横棒：items=[{label,value}]
export function bar(items,{w=640,unit='',color=C.acc}={}){
  const rowH=30,lw=170,max=Math.max(...items.map(i=>i.value))||1,h=items.length*rowH+10;
  const rows=items.map((it,i)=>{const bw=(w-lw-90)*it.value/max,y=i*rowH+5;
    return `<text x="${lw-8}" y="${y+19}" text-anchor="end" font-size="14" fill="${C.fg}">${esc(it.label)}</text><rect x="${lw}" y="${y+4}" width="${bw}" height="20" rx="3" fill="${color}"/><text x="${lw+bw+6}" y="${y+19}" font-size="13" fill="${C.fg}">${it.value.toLocaleString()}${esc(unit)}</text>`}).join('');
  return `<svg viewBox="0 0 ${w} ${h}" role="img">${rows}</svg>`;
}
// 折れ線：pts=[{x:'2025-01',y:123}]
export function line(pts,{w=640,h=260,color=C.acc,unit=''}={}){
  const p=40,max=Math.max(...pts.map(q=>q.y))||1,sx=i=>p+(w-p*2)*i/(pts.length-1||1),sy=v=>h-p-(h-p*2)*v/max;
  const d=pts.map((q,i)=>`${i?'L':'M'}${sx(i).toFixed(1)},${sy(q.y).toFixed(1)}`).join('');
  const step=Math.ceil(pts.length/6);
  const xl=pts.map((q,i)=>i%step?'':`<text x="${sx(i)}" y="${h-12}" font-size="12" text-anchor="middle" fill="${C.mute}">${esc(q.x)}</text>`).join('');
  return `<svg viewBox="0 0 ${w} ${h}" role="img"><path d="${d}" fill="none" stroke="${color}" stroke-width="3"/><text x="${p}" y="18" font-size="12" fill="${C.mute}">最大 ${max.toLocaleString()}${esc(unit)}</text>${xl}</svg>`;
}
// 表：HTMLのtable
export function table(head,rows){return `<table><tr>${head.map(h=>`<th>${esc(h)}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>`}
// 地図の点：pts=[{lat,lng,label?}]（緯度経度を枠に線形変換。粗い図。地図タイルなし）
export function dots(pts,{w=560,h=420,color=C.acc}={}){
  const la=pts.map(p=>p.lat),lo=pts.map(p=>p.lng),a=Math.min(...la),b=Math.max(...la),c=Math.min(...lo),d=Math.max(...lo),m=24;
  const x=v=>m+(w-m*2)*(v-c)/((d-c)||1),y=v=>h-m-(h-m*2)*(v-a)/((b-a)||1);
  return `<svg viewBox="0 0 ${w} ${h}" role="img"><rect width="${w}" height="${h}" fill="none" stroke="${C.mute}" stroke-opacity=".3"/>${pts.map(p=>`<circle cx="${x(p.lng).toFixed(1)}" cy="${y(p.lat).toFixed(1)}" r="5" fill="${color}" fill-opacity=".75"/>`).join('')}<text x="${m}" y="${h-6}" font-size="11" fill="${C.mute}">※位置関係の目安（縮尺は均等でない）</text></svg>`;
}
