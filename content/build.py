#!/usr/bin/env python3
"""Builds the bundled religious content from npm source packages and verifies it.
Usage: content/fetch.sh <dir> && python3 content/build.py <dir>
"""
import sys,os,re,json,glob,sqlite3,unicodedata,hashlib
B=os.path.abspath(sys.argv[1])+'/'; HERE=os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0,HERE)
from adhkar_map import MAP,FIX,STRIP
OUT=os.path.join(HERE,'..','apps','mobile','src','data'); os.makedirs(OUT,exist_ok=True)
def rd(p): return json.load(open(B+p,encoding='utf-8'))
def die(m): print('ERROR',m); sys.exit(1)
def out(n,o):
    with open(os.path.join(OUT,n),'w',encoding='utf-8') as f: json.dump(o,f,ensure_ascii=False,separators=(',',':'))
# ---------- Quran ----------
W='\u06d6\u06d7\u06d8\u06d9\u06da\u06db\u06de\u06e9'
src=rd('quran-json/package/dist/quran.json'); en=rd('quran-json/package/dist/quran_en.json'); fr=rd('quran-json/package/dist/quran_fr.json')
muy=rd('ar.muyassar/package/Data/ar.muyassar.json')['surahs']
db=sqlite3.connect('file:'+B+'quran/package/data/qurandb?mode=ro',uri=True)
tz={(a,b):t for a,b,t in db.execute('select * from ar')}
raw=[(s['id'],v['id'],v['text']) for s in src for v in s['verses']]
if len(raw)!=6236 or len(src)!=114: die('ayah count')
def tanzil(t):  # map KFGQPC sukun/tanween code points to Tanzil's, for comparison only
    t=t.replace('\u0652','\u06df').replace('\u0657','\u064b').replace('\u065e','\u064c').replace('\u0656','\u064d').replace('\u06e1','\u0652').replace('أٓ','ءَا')
    return re.sub('ي(?=[\u064b-\u065f\u0670\u06d6-\u06ed]*(\\s|ء|$))','ى',t)
def letters(t):  # hamza seats are the only orthographic convention that differs between the two encodings
    return ''.join(c for c in t.replace('ؤ','و').replace('ئ','ى').replace('\u06e5','').replace('\u06e6','') if unicodedata.category(c)=='Lo')
EXTRA_YA={(12,39),(12,41)}  # Tanzil writes يَٰصَىٰحِبَىِ with a seat for the dagger alef
BIS=tz[(1,1)]; diffs=0
for s,a,t in raw:
    u=tz[(s,a)]
    if a==1 and s not in (1,9): u=re.sub('^ب\u0651?'+BIS[1:],'',u)
    if letters(tanzil(t))!=letters(u.replace('صَىٰحِ','صَٰحِ') if (s,a) in EXTRA_YA else u): die(f'consonantal text differs {s}:{a}\n{tanzil(t)}\n{u}')
print('quran: 6236 ayat, letters identical in both independent sources')
def disp(t):  # same text, standard Unicode (open tanween U+08F0-08F2) so that OFL fonts render it
    return t.replace('\u0657','\u08f0').replace('\u065e','\u08f1').replace('\u0656','\u08f2').replace('\u0652','\u06df').replace('أٓ','ءَا').replace('\u2009',' ')
ay=[disp(t) for *_,t in raw]
plain=[m for b in re.findall(r"verses: \[(.*?)\],?\n",open(B+'islam_assets/assets/HafsHolyQuran.js',encoding='utf-8').read().replace(",\n            '",",'").replace("\n            '","'").replace(',\n        ]',']')+'\n',re.S) for m in re.findall(r"(['\"])(.*?)\1(?=,|$)",b)]
def nz(t):
    t=''.join(c for c in t if unicodedata.category(c) not in('Mn','Cf') and c!='ـ')
    t=re.sub('[أإآٱ]','ا',t).replace('ى','ي').replace('ة','ه').replace('ؤ','و').replace('ئ','ي'); t=re.sub(r'[^\w ]',' ',t)
    return re.sub(r'\s+',' ',t).strip()
search=[nz(p[1]) for p in plain]
if len(search)!=6236: die(f'search text {len(search)}')
flat=[x for s in muy for x in s['ayahs']]
if len(flat)!=6236: die('tafsir')
def starts(k):
    r=[];p=None
    for i,x in enumerate(flat):
        if x[k]!=p: r.append(i); p=x[k]
    return r
pages,juz,hq=starts('page'),starts('juz'),starts('hizbQuarter')
if (len(pages),len(juz),len(hq))!=(604,30,240): die('page index')
meta=open(B+'kmaslesa/package/data.js',encoding='utf-8').read()
sp=[int(x) for x in re.findall(r'startPage: (\d+)',meta)][:114]
import bisect
offs=[];o=0;S=[]
for i,s in enumerate(src):
    pg=bisect.bisect_right(pages,o)
    if pg!=sp[i]: die(f'surah {i+1} page {pg} vs {sp[i]}')
    S.append({'n':i+1,'ar':s['name'],'tr':s['transliteration'],'en':en[i]['translation'],'fr':fr[i]['translation'],'type':s['type'],'count':s['total_verses'],'start':o,'page':pg}); o+=s['total_verses']
print('quran: 604 pages / 30 juz / 240 quarters, surah start pages agree in two sources')
sajda=[i for i,x in enumerate(flat) if x['sajda']]
out('quran.json',ay); out('quran-search.json',search)
out('quran-en.json',[v['translation'] for s in en for v in s['verses']]); out('quran-fr.json',[v['translation'] for s in fr for v in s['verses']])
out('tafsir.json',[x['text'] for x in flat]); out('quran-meta.json',{'surahs':S,'pages':pages,'juz':juz,'quarters':hq,'sajda':sajda})
off={s['n']:s['start'] for s in S}
# ---------- Hadith ----------
H=sqlite3.connect('file:'+B+'hadith/package/data/hadith.db?mode=ro',uri=True)
def rows(col,num):  # sub-numbers are stored both as '224a' and '224 a'
    n=str(num).replace(' ','')
    return H.execute("select c0,c6,c7,c12,c5,c8 from hadith_content where c1=? and replace(c4,' ','')=?",(col,n)).fetchall()
def cl(t): return re.sub(r'\s+',' ',''.join(c for c in t if unicodedata.category(c)!='Cf').replace('ـ','').replace('"',' ').replace('‏','')).strip(' .،')
def cut(t,a,b):
    pos=[];s=''
    for i,c in enumerate(t):
        if unicodedata.category(c)=='Mn': continue
        c={'أ':'ا','إ':'ا','آ':'ا','ٱ':'ا','ى':'ي','ة':'ه'}.get(c,c)
        if not re.match(r'\w',c): c=' '
        if c==' ' and s.endswith(' '): continue
        s+=c;pos.append(i)
    last=b.endswith('#last'); b=b.replace('#last','')
    i=s.find(a)
    j=(s.rfind(b) if last else s.find(b,i+len(a)-1))
    if i<0 or j<0: die(f'cut "{a}".."{b}" in {s}')
    k=j+len(b)-1; e=pos[k]+1
    while e<len(t) and unicodedata.category(t[e])=='Mn': e+=1
    return re.sub(r'\s+',' ',t[pos[i]:e]).strip()
hen={r[0]:r[1] for r in H.execute('select c0,c4 from hadith_en_content where c2=300')}
his={r[1]:(r[0],r[2]) for r in H.execute('select c0,c5,c7 from hadith_content where c1=300')}
def spl(e):
    p=[x.strip() for x in e.replace('&#146;',"'").split('\n\n') if x.strip()]
    if 'Reference:' in p: p=p[:p.index('Reference:')]
    p=[re.sub(r'(?<=[A-Za-z,.;])\d+(?=\s|$)','',re.sub(r'\s+',' ',x)).strip() for x in p]
    lat=lambda x:len(re.findall('[āīūḥṣḍṭẓĀĪŪ`]',x))>2
    return (' '.join(x for x in p if lat(x)),' '.join(x for x in p if not lat(x)))
ADH=[]
for cat,items in MAP.items():
    for n,it in enumerate(items):
        s,cnt,tk,gr=it[:4]; e=it[4] if len(it)>4 else None; note=it[5] if len(it)>5 else None
        d={'id':f'{cat}-{n+1}','cat':cat,'count':cnt,'grade':gr}
        if s[0]=='Q':
            d['q']=s[1]; sn=s[1][0]
            if tk is None:
                nm=S[sn[0]-1]['ar']; tk=f"سورة {nm}: {sn[1]}"+(f'-{sn[2]}' if sn[2]!=sn[1] else '')
        elif s[0]=='H':
            u,t=his[s[1]]; nf=lambda x:unicodedata.normalize('NFC',x); t=nf(t.replace('"',''))
            if s[1] in STRIP: t=re.sub(r'[\s.]*\([^)]*\)[\s.]*$','',t)
            for a,b in FIX.get(s[1],[]):
                a=nf(a)
                if a not in t.replace('ـ',''): die(f'fix {s[1]} {a}')
                t=t.replace('ـ','').replace(a,b)
            t=re.sub(r' +([،.])',r'\1',re.sub(r'[ \t]+',' ',t.replace('ـ',''))).strip(' .'); d['ar']=t
            tr,e0=spl(hen.get(u,'')); d['tr']=tr; e=e or e0
        else:
            r=rows(s[1],s[2]) 
            if not r: die(s)
            d['ar']=cl(cut(cl(r[0][2]+' '+(r[0][5] or '')),s[3],s[4]))
        d['src']=tk
        if e: d['en']=e
        if note: d['note']=note
        ADH.append(d)
me=json.load(open(B+'adhkar-db/ar.json')); mn=json.load(open(B+'adhkar-db/en.json'))
QM={2:[(2,255,255)],3:[(2,285,286)],4:[(112,1,4)],5:[(113,1,5)],6:[(114,1,6)]}
for a,e in zip(me,mn):
    if a['order']==1: continue  # introductory praise, not a counted dhikr
    for cat,ty in (('morning',1),('evening',2)):
        if a['type'] in (0,ty):
            g='hasan' if re.search('حسن|جيد',a['source']) and not re.search('صحح|وصححه|صحيح ال',a['source']) else 'sahih'
            d={'id':f"{cat}-{a['order']}",'cat':cat,'count':a['count'],'grade':g,'src':re.sub(r'\s+',' ',a['source']).strip(' ،'),'srcEn':e['source'],'en':e['translation'],'tr':e['transliteration']}
            if a['order'] in QM: d['q']=QM[a['order']]; d.pop('tr')
            else: d['ar']=re.sub(r'\s+',' ',a['content']).replace('للَّه','لله').strip()
            if a['fadl']: d['fadl']=[re.sub(r'\s+',' ',a['fadl']),e['fadl']]
            if a['audio']: d['audio']=a['audio']
            ADH.append(d)
out('adhkar.json',ADH); print('adhkar:',len(ADH))
# ---------- Daily hadith ----------
DAILY='1:13 1:10 1:6018 1:6114 1:5027 1:6464 1:6406 1:69 1:6412 1:1442 1:6011 1:481 1:2442 1:6094 1:1145 1:574 1:3461 1:6416 1:6005 1:6407 2:2588 2:2999 2:2564c 2:2626 2:2594a 2:2674 2:657a 2:1163a 2:2593 2:55a 2:798a 2:91a'.split()
hd=[]
for x in DAILY:
    c,n=x.split(':'); n=re.sub('([a-z])$',r' \1',n)
    r=rows(int(c),n) or rows(int(c),n+' a')
    if not r: die('hadith '+x)
    t=re.sub('[\u200e\u200f]','',r[0][2]); 
    if not r[0][1]:
        m=re.search(r'"(.*)"',t,re.S); t=m.group(1) if m else ''
    t=re.split(r'\s"\s|\s\.\s*(?:قَالَ|وَقَالَ) أَبُو',t)[0]
    t=cl(t); er=H.execute('select c4 from hadith_en_content where c0=?',(r[0][0],)).fetchone()
    e=re.sub(r'\s+',' ',er[0]).strip() if er else ''
    if not t or len(t)>330: print('  skip',x,len(t)); continue
    hd.append({'id':x,'book':'bukhari' if c=='1' else 'muslim','n':re.sub('[ a-z]','',n),'ar':t,'en':e})
out('hadith.json',hd); print('daily hadith:',len(hd))
# ---------- Ramadan hadith (text taken from the database, never typed) ----------
RAM=[('qadr',2017,'تحروا','رمضان'),('lastten',2024,'كان النبي','اهله'),('itikaf',2026,'كان يعتكف','توفاه الله'),('fitr',1503,'فرض رسول الله','الصلاه#last'),('qiyam',37,'من قام','ذنبه'),('qadrprayer',1901,'من قام ليله القدر','ذنبه'),('suhoor',1923,'تسحروا','بركه'),('iftar',1957,'لا يزال','الفطر')]
rm={}
for k,n,a,b in RAM:
    r=rows(1,n); e=H.execute('select c4 from hadith_en_content where c0=?',(r[0][0],)).fetchone()
    rm[k]={'n':str(n),'ar':cl(cut(cl(r[0][2]),a,b)),'en':re.sub(r'\s+',' ',e[0]).strip()}
out('ramadan.json',rm); print('ramadan hadith:',len(rm))
# ---------- Quiz ----------
qz=[];BOOK={'b':1,'m':2}
def en_ref(r):
    k=r[0];v=r[2:].split('~')[0]
    if k=='q': s,a=v.split(':'); return [f"القرآن: {S[int(s)-1]['ar']} {a}",f"Coran {s}:{a}",f"Quran {s}:{a}"]
    if k in 'bm': v=re.sub('[a-z]','',v); return [{'b':'صحيح البخاري','m':'صحيح مسلم'}[k]+f' ({v})']+[{'b':'Sahih al-Bukhari','m':'Sahih Muslim'}[k]+f' {v}']*2
    return {'mushaf':['المصحف الشريف','Le Mushaf','The Mushaf'],'seerah':['كتب السيرة: سيرة ابن هشام، والرحيق المختوم','Sira : Ibn Hicham ; Le Nectar cacheté','Seerah: Ibn Hisham; The Sealed Nectar'],'fiqh':['بداية المجتهد لابن رشد، والموسوعة الفقهية','Bidayat al-Mujtahid (Ibn Rushd)','Bidayat al-Mujtahid (Ibn Rushd)'],'history':['البداية والنهاية لابن كثير، وتاريخ الإسلام للذهبي، وكتب التاريخ العام','Al-Bidaya wa an-Nihaya (Ibn Kathir) et ouvrages d\'histoire','Al-Bidayah wa an-Nihayah (Ibn Kathir) and general histories'],'calendar':['التقويم الهجري','Calendrier hégirien','Hijri calendar']}[v]
for i,l in enumerate(x for x in open(os.path.join(HERE,'quiz.txt'),encoding='utf-8') if x[0]!='#' and x.strip()):
    f=l.rstrip('\n').split('|')
    if len(f)!=11: die(f'quiz fields {l}')
    for r in f[3].split(','):
        if r[0]=='q':
            _,s,a=r.split(':')
            if not 1<=int(a)<=S[int(s)-1]['count']: die(r)
        elif r[0] in 'bm':
            n,ph=r[2:].split('~'); n=re.sub('([a-z])$',r' \1',n)
            if not any(nz(ph) in nz((x[1] or '')+' '+x[2]) for x in rows(BOOK[r[0]],n)): die('citation '+r)
    if f[2]=='t':
        if f[7] not in ('T','F'): die(f'true-false answer {l}')
        o=None; ans=f[7]=='T'; ex=f[8:11]
    else:
        o=[p.split('/') for p in f[7].split(';')]; ans=0; ex=f[8:11]
        if [len(p) for p in o]!=[3]*4: die(f'options {l}')
    qz.append({'id':f'{f[0]}-{i+1}','cat':f[0],'level':int(f[1]),'type':'mc' if o else 'tf','q':f[4:7],**({'options':o} if o else {'answer':ans}),'exp':ex,'src':[ ' · '.join(z) for z in zip(*[en_ref(r) for r in f[3].split(',')])]})
out('quiz.json',qz); print('quiz:',len(qz),'all hadith citations matched against text')
json.dump({os.path.basename(p):hashlib.sha256(open(p,'rb').read()).hexdigest() for p in sorted(glob.glob(OUT+'/*.json')) if 'checksums' not in p},open(os.path.join(OUT,'checksums.json'),'w'),indent=1)
