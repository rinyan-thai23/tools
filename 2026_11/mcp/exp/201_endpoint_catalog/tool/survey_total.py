# 目視の判断を反映して集計（店名・URLは出さない）
import json,math,collections,re,hashlib,os
D='data/_local_raw/s7/'; V=json.load(open(D+'verify.json')); S=[r for r in json.load(open(D+'stores.json')) if r['cat'] not in('Temp agency',)]
man=json.load(open(D+'manual.json'))  # third: 店以外(観光協会・道路会社等)の英語 / partial: 約款・PDFだけ / yes: 機械は×だが目視で英語あり / noauto: 自動翻訳の誤検出
has=lambda u,k:any(u.startswith(p) for p in man[k])
def ci(k,n):
    if not n: return ''
    p=k/n;z=1.96;c=(p+z*z/2/n)/(1+z*z/n);h=z*math.sqrt(p*(1-p)/n+z*z/4/n/n)/(1+z*z/n);return f'{100*(c-h):.0f}〜{100*(c+h):.0f}%'
out={};N={'stay':'旅館','eat':'ラーメン店','exp':'着物レンタル','buy':'土産店'}
for s in ['stay','eat','exp','buy','all']:
    R=[r for r in S if s in(r['seg'],'all')];n=len(R);c=collections.Counter()
    for r in R:
        c[r['kind']]+=1; c['unclaimed']+=r['claimed'] is False
        if r['kind']!='own': continue
        v=V[r['url']]
        if not v['open']: c['notopen']+=1; c['dead' if str(v['status']) in('404','None') else 'blocked']+=1; continue
        c['opened']+=1; u=r['url']
        if has(u,'yes') or (v.get('hit') and not has(u,'third') and not has(u,'partial')): c['en']+=1
        elif has(u,'third') or has(u,'partial'): c['en_other']+=1
        elif v.get('auto') and not has(u,'noauto'): c['auto']+=1
        elif v.get('thin'): c['thin']+=1
        else: c['none_found']+=1
    o=c['opened']; out[s]=dict(c,n=n)
    print(f"{N.get(s,'合計')} 営業中{n}｜リンクなし{c['none']}={c['none']/n:.0%}({ci(c['none'],n)})｜SNS等だけ{c['ext']}={c['ext']/n:.0%}｜サイト{c['own']}｜読めた{o}｜英語あり{c['en']}={c['en']/o:.0%}({ci(c['en'],o)})｜自動翻訳だけ{c['auto']}={c['auto']/o:.0%}｜店以外・一部の英語{c['en_other']}｜中身読めず{c['thin']}｜404等{c['dead']}｜開けず他{c['blocked']}｜全店のうち英語あり{c['en']/n:.0%}｜未確認{c['unclaimed']/n:.0%}")
json.dump(out,open('data/survey_english_800.json','w'),ensure_ascii=False,indent=1)
