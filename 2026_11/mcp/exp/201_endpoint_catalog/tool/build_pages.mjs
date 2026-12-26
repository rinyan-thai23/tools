// 動画台本とテーマ一覧(.md)を、スマホで読めるHTMLにする。cd 2026_11/mcp && node exp/201_endpoint_catalog/tool/build_pages.mjs
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {marked} from 'marked';
const r=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
for(const [src,out,t] of [['VIDEO_SCRIPTS.md','video','動画台本3本'],['ARTICLE_AND_THEMES.md','themes','テーマ一覧']]){
 let m=fs.readFileSync(path.join(r,src),'utf8'); if(out=='themes')m='# テーマ一覧\n\n'+m.slice(m.indexOf('**印の意味**'));
 const h=marked.parse(m,{gfm:true}).replace(/<table>/g,'<div class="t"><table>').replace(/<\/table>/g,'</table></div>');
 fs.mkdirSync(path.join(r,'report',out),{recursive:true});
 fs.writeFileSync(path.join(r,'report',out,'index.html'),`<!DOCTYPE html>
<html lang="ja"><head><meta charset="utf-8"><title>${t}</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>:root{color-scheme:light dark;--b:light-dark(#fff,#1c1513);--i:light-dark(#241a17,#f6ebe6);--l:light-dark(#dfcec7,#4a3a34);--s:light-dark(#f8e9e3,#2d211d)}*{box-sizing:border-box}body{margin:0 auto;max-width:900px;padding:16px;background:var(--b);color:var(--i);font:16px/1.75 "Hiragino Sans","Noto Sans JP",sans-serif}a{color:light-dark(#a82c17,#ff9a83)}h1{font-size:26px;line-height:1.4}h2{font-size:21px;line-height:1.45;margin-top:2em;border-bottom:3px solid #c93a22;padding-bottom:6px}.t{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:15px;line-height:1.6}th,td{border-bottom:1px solid var(--l);padding:8px;text-align:left;vertical-align:top}th{background:var(--s);white-space:nowrap}code{overflow-wrap:anywhere}@media(max-width:600px){.t:has(td:nth-child(5)) table{min-width:620px}.t:has(td:nth-child(6)) table{min-width:560px}}</style></head><body><p><a href="/c/201/report/">← 地図の入口しらべ</a></p>${h}</body></html>`);
}
