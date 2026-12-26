// 記事(tool/articles.mjs) → report/<slug>/index.html と、トップの一覧。cd 2026_11/mcp/exp/201_endpoint_catalog && node tool/build_articles.mjs
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {A} from './articles.mjs';
const R=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../report');const I=path.join(R,'index.html');let h=fs.readFileSync(I,'utf8');
const css=h.match(/<style>([\s\S]*?)<\/style>/)[1]+`\nh3{font-size:19px;margin:1.6em 0 .5em}article pre{background:var(--soft);border-radius:8px;padding:18px}.ck{list-style:none;padding:0}.ck label{display:flex;gap:12px;align-items:flex-start;padding:10px 0;cursor:pointer;border-bottom:1px solid var(--line)}.ck li{margin:0}.ck input{flex:none;width:22px;height:22px;margin:5px 0 0;accent-color:var(--bar)}.ck label:has(:checked){color:var(--sub)}\n`;
fs.writeFileSync(path.join(R,'style.css'),css);
A.forEach((a,i)=>{const n=A[i+1],nx=n?`<a class="next" href="../${n.s}/"><small>次に読む</small>${n.t}</a>`:`<a class="next" href="../#check"><small>次にやってみる</small>6つの質問で、自分の店をしらべる</a>`;
 fs.mkdirSync(path.join(R,a.s),{recursive:true});
 fs.writeFileSync(path.join(R,a.s,'index.html'),`<!DOCTYPE html>
<html lang="ja"><head><meta charset="utf-8"><title>${a.t}</title><meta name="description" content="${a.d}"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Dela+Gothic+One&family=Zen+Kaku+Gothic+New:wght@400;700&display=swap"><link rel="stylesheet" href="../style.css"></head><body>
<header><div class="w"><a class="logo" href="../">地図の入口しらべ</a><nav aria-label="メニュー"><a href="../#articles">記事</a><a href="../#check">自己診断</a><a href="../#english">英語の案内文</a></nav></div></header>
<main><article><h1>${a.t}</h1>${a.body}${nx}<p class="note">しらべ方：${a.n}</p></article></main>
<footer><div class="w">地図の入口しらべ　2026年12月の調査。数字は見本の集計で、全国の正確な割合ではありません。</div></footer>${a.s=='checklist'?`<script>document.getElementById('cp').onclick=async e=>{const t='【地図の点検表】\\n'+[...document.querySelectorAll('.ck label')].map(l=>(l.querySelector('input').checked?'☑ ':'□ ')+l.textContent.trim()).join('\\n');try{await navigator.clipboard.writeText(t);e.target.textContent='コピーしました'}catch{e.target.textContent='コピーできませんでした'}setTimeout(()=>e.target.textContent='点検表をコピー',2500)}</script>`:''}
</body></html>`)});
const gs=[...new Set(A.map(a=>a.g))],m='<!--more-->',more=m+gs.map(g=>`<h2 class="g">${g}</h2>`+A.filter(a=>a.g==g).map(a=>`<a class="p" href="${a.s}/"><div><h3>${a.t}</h3><span>${a.d}</span></div></a>`).join('')).join('')+'<!--/more-->';
h=/<!--more-->[\s\S]*<!--\/more-->/.test(h)?h.replace(/<!--more-->[\s\S]*<!--\/more-->/,()=>more):h.replace('差は約5倍</span></div></a></section>',()=>'差は約5倍</span></div></a>'+more+'</section>');
if(!h.includes('.list a.p'))h=h.replace('.soft{background','.list a.p{grid-template-columns:minmax(0,1fr);padding:18px 0}.list a.p h3{font-size:clamp(17px,2.2vw,20px)}.list h2.g{margin:2em 0 .6em}.soft{background');
fs.writeFileSync(I,h);console.log(A.length,'本');
