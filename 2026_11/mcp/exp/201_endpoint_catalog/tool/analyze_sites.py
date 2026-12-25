import json,re,sys
d=json.load(open('data/raw3/site_probe.json')); sites=json.load(open('data/raw3/sites.json'))
def ascii_ratio(t):
    L=re.findall(r'[A-Za-z]|[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]',t or '')
    return (sum(1 for c in L if re.match(r'[A-Za-z]',c))/len(L)) if L else 0
out={}
for seg,doms in d.items():
    alive=0;en=0;top_en=0;n=0;tried=0;pats={'en/':0,'english/':0,'eng/':0}
    for dom,r in doms.items():
        if set(r)<set(['top','en/','english/','eng/']) and len(r)<4: continue   # 未完了
        n+=1; t=r.get('top',{})
        if str(t.get('status'))=='200': alive+=1
        else: continue
        top_url=(t.get('url') or '').rstrip('/')
        found=False
        for p in ['en/','english/','eng/']:
            x=r.get(p,{})
            if str(x.get('status'))=='200' and (x.get('url') or '').rstrip('/')!=top_url and re.search(r'/(en|english|eng)(/|$)',x.get('url') or '') and ascii_ratio((x.get('title') or '')+' '+(x.get('desc') or ''))>=0.6:
                found=True; pats[p]+=1
        en+=found
        if ascii_ratio((t.get('title') or '')+' '+(t.get('desc') or ''))>=0.6: top_en+=1
    out[seg]={'店リスト取得':sites[seg]['n'],'サイトあり店':None,'調べたサイト(重複除く)':n,'つながったサイト':alive,'英語ページあり(/en/等・下限)':en,'率':round(en/alive,3) if alive else None,'トップページが英語':top_en,'パターン内訳':pats}
print(json.dumps(out,ensure_ascii=False,indent=1))
json.dump(out,open('data/site_english_rate.json','w'),ensure_ascii=False,indent=1)
