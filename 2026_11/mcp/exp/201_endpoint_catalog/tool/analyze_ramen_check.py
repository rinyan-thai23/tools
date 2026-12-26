import json,os,statistics as st
def g(i):
    r=json.load(open(f'data/_local_raw/{i}.json'))['response']['tasks'][0]['result'][0]['items']
    return list(dict.fromkeys(x['cid'] for x in r if x['type']=='maps_search'))
C=['sapporo','asakusa','kanazawa','kyoto','fukuoka']
R={c:{v:g(f'w_{c}_eat_{v}') for v in['ja','ja_2','en','en_2','mix']} for c in C}
for n,a,b in[('日本語1回目 vs 2回目','ja','ja_2'),('英語1回目 vs 2回目','en','en_2'),('日本語 vs 英語(1)','ja','en'),('日本語 vs 英語(2)','ja_2','en_2'),('言葉だけ変更(ラーメン→ramen,日本語画面)','ja','mix'),('画面だけ変更(ramen,日本語→英語画面)','mix','en')]:
    o=[[len(set(R[c][a][:k])&set(R[c][b][:k])) for k in(10,20)] for c in C]
    out=[sum(i not in R[c][b] for i in R[c][a][:10]) for c in C]
    print(n,'top10',[x[0] for x in o],st.mean(x[0] for x in o),'top20',st.mean(x[1] for x in o),'圏外',out,sum(out))
rob=[(c,i) for c in C for i in R[c]['ja'][:10] if i in R[c]['ja_2'][:10] and i not in R[c]['en'] and i not in R[c]['en_2']]
print('2回とも日本語top10かつ2回とも英語圏外',len(rob),{c:sum(x==c for x,_ in rob) for c in C},'そのうち日本語画面ramenでも圏外',sum(i not in R[c]['mix'] for c,i in rob))
print('件数',{c:{v:len(R[c][v]) for v in R[c]} for c in C})
