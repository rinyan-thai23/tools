// 第6弾：ラーメンの日英差は、ゆれか・言葉か・画面の言語か（plan5と同じ地点）
import {PLAN2 as P5} from './plan5.mjs';
const eat=P5.filter(p=>p.seg==='eat');
export const PLAN2=[
 ...eat.map(p=>({...p,id:p.id+'_2',note:'同じ条件でもう1回'})),
 ...eat.filter(p=>p.id.endsWith('_ja')).map(p=>({...p,id:p.id.replace('_ja','_mix'),body:{...p.body,keyword:'ramen'},note:'日本語画面で ramen'})),
];
