import json,sys,re,collections
sys.path.insert(0,'tool'); from survey_detect import load,detect,D
rows=json.load(open(D+'stores.json')); top=json.load(open(D+'urls_top.json'))
def isen(d):
    if not d or d['status']!=200 or not d['html']: return None
    r=detect(d); return r['en']>=300 and r['en']>r['ja']*3
V={}
for u in top:
    d=load(u)
    if not d or d['status']!=200 or not d['html']: V[u]=dict(open=False,status=d and d['status']); continue
    r=detect(d); hit=None; miss=[]
    if isen(d): hit=('top',d.get('final'),d.get('title'))
    for _,v,t in r['cand'][:2]:
        v=v.split('#')[0]; e=load(v) if v.startswith('http') else None
        if e and isen(e) and not hit: hit=('link',e.get('final'),e.get('title'))
        elif not hit: miss.append((v[-50:],t,e and e['status'],e and e['html'] and (lambda q:(q['en'],q['ja']))(detect(e))))
    g=[a for a in r['auto'] if a in('google_translate','translate.google.','goog-te','gtranslate','gt_options','wovn','weglot','shutto','j-server','translate.goog','autotranslate')]
    V[u]=dict(open=True,hit=hit,miss=miss,auto=g,thin=r['ja']+r['en']<200)
json.dump(V,open(D+'verify.json','w'),ensure_ascii=False)
if __name__=='__main__':
    print('英語確認',sum(bool(v.get('hit')) for v in V.values()),'候補あるが未確認',sum(bool(v.get('miss')) and not v.get('hit') for v in V.values()),'開けず',collections.Counter(str(v.get('status')) for v in V.values() if not v['open']),'本文ほぼ空',sum(bool(v.get('thin')) for v in V.values()))
    print('--- 未確認'); 
    for u,v in V.items():
        if v.get('miss') and not v.get('hit'): print(u[:45],'|',v['miss'][0],v['auto'])
