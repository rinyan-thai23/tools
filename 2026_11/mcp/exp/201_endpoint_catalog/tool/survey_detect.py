# トップページのHTMLから「英語への入口」を探す
import json,re,hashlib,collections
from html.parser import HTMLParser
from urllib.parse import urljoin
D='data/_local_raw/s7/'; key=lambda u:hashlib.md5(u.encode()).hexdigest()
def load(u):
    try: return json.load(open(D+'html/'+key(u)+'.json'))
    except FileNotFoundError: return None
TXT=re.compile(r'^\W*(english|eng|en|英語|英文)\W*$|english\s*(page|site|version|here|website|menu)|for (foreign|overseas|international)|英語(ページ|サイト|版)|foreign language|language',re.I)
HREF=re.compile(r'(^|[/._?=&-])(en|eng|english|en[-_]us|en[-_]gb|e)([/._?&#-]|$)|english|lang=en|foreign|inbound',re.I)
AUTO=re.compile(r'translate\.google\.|google_translate|goog-te|gtranslate|gt_options|wovn|weglot|j-server|cloud-translation|honyaku|conyac|shutto|translate\.goog|autotranslate|bogo|polylang|wpml',re.I)
class P(HTMLParser):
    def __init__(s): super().__init__(convert_charrefs=True); s.a=None; s.L=[]; s.h=[]; s.lang=None; s.opt=[]
    def handle_starttag(s,t,a):
        a={k:v or '' for k,v in a}
        if t=='html': s.lang=a.get('lang')
        if t=='link' and a.get('hreflang'): s.h.append((a['hreflang'],a.get('href','')))
        if t=='a': s.a=[a.get('href',''),a.get('title','')+' '+a.get('aria-label','')]; s.L.append(s.a)
        if t=='img' and s.a: s.a[1]+=' '+a.get('alt','')
        if t=='img' and s.a and re.search(r'english|[/_-](en|eng)[._-]',a.get('src',''),re.I): s.a[1]+=' English'
    def handle_endtag(s,t):
        if t=='a': s.a=None
    def handle_data(s,d):
        if s.a: s.a[1]+=' '+d.strip()
def detect(d):
    h=d.get('html') or ''; p=P()
    try: p.feed(h)
    except Exception: pass
    base=d.get('final') or d['u']; c=[]
    for l,u in p.h:
        if l.lower().startswith('en'): c.append((0,urljoin(base,u),'hreflang'))
    for u,t in p.L:
        t=re.sub(r'\s+',' ',t).strip()
        if u.lower().startswith(('javascript','mailto','tel')): u='#'
        a=bool(re.match(r'^(\W*(english|eng|en|英語|英文)\W*)+$',t,re.I)); b=bool(TXT.search(t)) and len(t)<60; g=bool(HREF.search(u))
        if a or (b and g) or re.search(r'english|英語(ページ|サイト|版)',t,re.I) and len(t)<60: c.append((1 if a else 2,urljoin(base,u),t[:40]))
        elif re.search(r'(^|/)(en|eng|english)(/|$|\.html?|/index)|[?&]lang=en',u,re.I): c.append((3,urljoin(base,u),t[:40]))
    body=re.sub(r'<(script|style)[\s\S]*?</\1>','',h,flags=re.I); body=re.sub('<[^>]+>',' ',body)
    ja=len(re.findall(r'[\u3040-\u30ff\u3400-\u9fff]',body)); en=len(re.findall(r'[A-Za-z]',body))
    seen=set();cc=[x for x in sorted(c) if not(x[1] in seen or seen.add(x[1]))]
    return dict(cand=cc[:5],auto=sorted({m.lower() for m in AUTO.findall(h)}),lang=p.lang,ja=ja,en=en)
if __name__=='__main__':
    top=json.load(open(D+'urls_top.json')); st=collections.Counter(); nxt=[]; bad=[]; R={}
    for u in top:
        d=load(u)
        if not d: st['取得不可']+=1; bad.append(u); continue
        st[(d['status'],bool(d['html']))]+=1
        if d['status']!=200 or not d['html']: bad.append(u); continue
        r=R[u]=detect(d); 
        for _,v,_t in r['cand'][:2]:
            v=v.split('#')[0]
            if v.startswith('http') and v.rstrip('/')!=(d['final'] or u).rstrip('/').split('#')[0]: nxt.append(v)
    json.dump(R,open(D+'detect.json','w'),ensure_ascii=False); json.dump(list(dict.fromkeys(nxt)),open(D+'urls_en.json','w')); json.dump(bad,open(D+'urls_bad.json','w'))
    print(dict(st),'英語の入口候補あり',sum(bool(r['cand']) for r in R.values()),'自動翻訳の印',sum(bool(r['auto']) for r in R.values()),'次に読む',len(set(nxt)),'開けず',len(bad),'本文ほぼ空',sum(r['ja']+r['en']<200 for r in R.values()))
    print(collections.Counter(a for r in R.values() for a in r['auto']))
    for u,r in list(R.items()):
        if r['cand']: print(u[:38],'|',[(c[0],c[1][-34:],c[2][:22]) for c in r['cand'][:2]])
