import json,re,sys,statistics as st
D=sys.argv[1] if len(sys.argv)>1 else 'data/_local_raw'
C=['sapporo','asakusa','kanazawa','kyoto','fukuoka'];K=['stay','eat','exp']
def g(i):
    r=json.load(open(f'{D}/{i}.json'))['response']['tasks'][0]['result'][0]['items']
    seen=set();o=[];ads=0
    for x in r:
        if x['type']!='maps_search': ads+=1; continue
        if x['cid'] in seen: continue
        seen.add(x['cid']);o.append(x)
    return o,ads
pool={k:{'keep':[],'drop':[],'up':[]} for k in K}
print('都市 業種 件数ja/en 広告 top3共通 top10共通 top20共通 ja上位10→enの順位(-=圏外)')
S={k:[] for k in K}
for c in C:
    for k in K:
        (a,aa),(b,ba)=g(f'w_{c}_{k}_ja'),g(f'w_{c}_{k}_en')
        ra=[x['cid'] for x in a];rb=[x['cid'] for x in b]
        o=[len(set(ra[:n])&set(rb[:n])) for n in(3,10,20)]
        pos=[rb.index(i)+1 if i in rb else None for i in ra[:10]]
        S[k].append(o)
        print(c,k,len(a),len(b),(aa,ba),*o,['-' if p is None else p for p in pos])
        for i,x in enumerate(a[:20]):
            pool[k]['keep' if x['cid'] in rb[:20] else 'drop'].append(x)
        pool[k]['up']+=[x for x in b[:20] if x['cid'] not in ra[:20]]
for k in K:
    print(k,'平均 top3',st.mean(x[0] for x in S[k]),'top10',st.mean(x[1] for x in S[k]),'top20',st.mean(x[2] for x in S[k]))
    for n,L in pool[k].items():
        if not L: continue
        f=lambda fn:f'{sum(map(fn,L))/len(L):.0%}'
        v=lambda x:(x.get('rating') or {}).get('votes_count') or 0
        print('  ',n,len(L),'リンクあり',f(lambda x:bool(x.get('url'))),'確認済',f(lambda x:x.get('is_claimed')),'元の店名に英字',f(lambda x:bool(re.search('[A-Za-z]{3}',x.get('original_title') or x.get('title') or ''))),'口コミ中央',st.median(map(v,L)),'★中央',st.median([(x.get('rating') or {}).get('value') or 0 for x in L]),'業種',__import__('collections').Counter(x['category'] for x in L).most_common(3))
