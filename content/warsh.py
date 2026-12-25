#!/usr/bin/env python3
"""Builds the Warsh mushaf from the King Fahd Complex release and proves where it came from.
Usage: content/fetch.sh <dir> && pip install lxml cryptography && python3 content/warsh.py <dir>

The text is never derived from Hafs. The build stops unless:
 1. the package has the recorded fingerprint;
 2. its Word mushaf carries a valid signature made with the Complex's own certificate (issued by DigiCert);
 3. every verse of the data file equals the same verse of that signed document;
 4. counts, pages, juz and quarters agree with an independent index;
 5. the Hafs-Warsh verse table agrees with a letter-by-letter alignment of both texts.
"""
import sys,os,re,json,zipfile,io,base64,hashlib,difflib,unicodedata,subprocess,tempfile,datetime,shutil
from collections import defaultdict
from lxml import etree
from cryptography import x509
from cryptography.hazmat.primitives import hashes,serialization
from cryptography.hazmat.primitives.asymmetric import padding
B=os.path.abspath(sys.argv[1])+'/'; HERE=os.path.dirname(os.path.abspath(__file__)); APP=os.path.join(HERE,'..','apps','mobile'); OUT=os.path.join(APP,'src','data')
PACKAGE='d847a7e7002dfbed5d28db6684fd1d9c3d50b8bb63ad64cb38a46b9dad788b47'
SIGNER='7e23e295f8e8270c3736fa58debf583b26a7138060442eb3109dfe366f3a43b7'  # sha256 of the Complex's certificate
ROOT='3e9099b5015e8f486c00bcea9d111ee721faba355a89bcf1df69561e3dc6325c'    # DigiCert Assured ID Root CA
def die(m): print('ERROR',m); sys.exit(1)
sha=lambda b:hashlib.sha256(b).hexdigest()
raw=open(B+'UthmanicWarsh_v2-1.zip','rb').read()
if sha(raw)!=PACKAGE: die('package fingerprint')
Z=zipfile.ZipFile(io.BytesIO(raw)); part=lambda end:Z.read(next(n for n in Z.namelist() if n.endswith(end)))
data=json.loads(part('Data_v2-1.json').decode('utf-8-sig')); doc=zipfile.ZipFile(io.BytesIO(part('_v21.docx'))); font=part('_v21.ttf')

# ---------- 2. signature ----------
D='{http://www.w3.org/2000/09/xmldsig#}'; HASH={'sha1':hashlib.sha1,'sha256':hashlib.sha256}
sig=etree.fromstring(doc.read('_xmlsignatures/sig1.xml'),etree.XMLParser(resolve_entities=False,no_network=True))
canon=lambda e:etree.tostring(etree.fromstring(etree.tostring(e,with_tail=False)),method='c14n')
def matches(r,b): return base64.b64encode(HASH[r.find(D+'DigestMethod').get('Algorithm').split('#')[-1]](b).digest()).decode()==''.join(r.find(D+'DigestValue').text.split())
cert=x509.load_der_x509_certificate(base64.b64decode(next(sig.iter(D+'X509Certificate')).text)); info=sig.find(D+'SignedInfo')
if cert.fingerprint(hashes.SHA256()).hex()!=SIGNER: die('signed by someone else')
cert.public_key().verify(base64.b64decode(sig.find(D+'SignatureValue').text),canon(info),padding.PKCS1v15(),hashes.SHA256())
ids={e.get('Id'):e for e in sig.iter() if e.get('Id')}
if not all(matches(r,canon(ids[r.get('URI')[1:]])) for r in info.iter(D+'Reference')): die('signed objects')
signed=[]
for r in ids['idPackageObject'].find(D+'Manifest').iter(D+'Reference'):
    n=r.get('URI').split('?')[0].lstrip('/')
    if r.find(D+'Transforms') is None:
        if not matches(r,doc.read(n)): die('altered after signing: '+n)
        signed.append(n)
if 'word/document.xml' not in signed: die('the text is not covered by the signature')
when=next(e.text for e in sig.iter() if e.tag.endswith('}SigningTime') or (e.tag.endswith('}Value') and 'digital-signature' in e.tag))
chain=open(os.path.join(HERE,'keys','digicert-chain.pem')).read(); pems=re.findall(r'-----BEGIN.*?-----END CERTIFICATE-----\n',chain,re.S)
root=next(p for p in pems if x509.load_pem_x509_certificate(p.encode()).fingerprint(hashes.SHA256()).hex()==ROOT)
with tempfile.TemporaryDirectory() as t:
    for n,c in (('leaf',cert.public_bytes(serialization.Encoding.PEM).decode()),('root',root),('mid',''.join(pems))): open(f'{t}/{n}.pem','w').write(c)
    at=int(datetime.datetime.fromisoformat(when.replace('Z','+00:00')).timestamp())
    if subprocess.run(['openssl','verify','-attime',str(at),'-purpose','any','-CAfile',f'{t}/root.pem','-untrusted',f'{t}/mid.pem',f'{t}/leaf.pem'],capture_output=True).returncode: die('certificate chain')
print('signature: valid,',cert.subject.rfc4514_string().split(',')[0],when)

# ---------- 3. text ----------
clean=lambda t:re.sub(r'[ \u00a0\u200f\n\ufc00-\ufdff]+',' ',t).strip()  # the last glyph of a verse is only its number
W='{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
def para(p): return ''.join((e.text or '') if e.tag==W+'t' else '\n' for e in p.iter() if e.tag in (W+'t',W+'br',W+'cr'))
full='\n'.join(para(p) for p in etree.fromstring(doc.read('word/document.xml')).iter(W+'p')); bits=re.split(r'\s*([٠-٩]+)',full); BAS=clean(full.split('\n')[1])
seg=[(clean(bits[i]),int(bits[i+1])) for i in range(0,len(bits)-1,2)]
if len(data)!=6214 or len(seg)!=6214: die('verse count')
if not BAS.startswith('بِسْمِ'): die('basmala')
text=[]; count=defaultdict(int)
for x,(s,n) in zip(data,seg):
    count[x['sura_no']]+=1; t=clean(x['aya_text'])
    if x['aya_no']!=count[x['sura_no']] or n!=x['aya_no']: die('numbering')
    if not (s.endswith(t) and 'سُورَةُ' in s and (x['sura_no']==9 or BAS in s) if x['aya_no']==1 else s==t): die(f"{x['sura_no']}:{x['aya_no']} differs from the signed document")
    text.append(t)
print('text: 6214 verses identical to the signed document')

# ---------- 4. divisions ----------
def lst(name):
    f=next(p for p in os.listdir(B+'quran-meta/package/dist') if p.startswith('WarshLists')); m=re.search(name+r'\s*[:=]\s*\[([\de,\s]*)\]',open(B+'quran-meta/package/dist/'+f).read()); return [int(float(x)) for x in m.group(1).split(',') if x.strip()]
page0=[int(re.split('[-–]',str(x['page']))[0]) for x in data]; pages=[next((k for k,v in enumerate(page0) if v==p),None) for p in range(1,605)]  # the first verse that begins on each page
juz=[next(k for k,x in enumerate(data) if x['jozz']==j) for j in range(1,31)]
if None in pages or pages!=[i-1 for i in lst('PageList')[1:605]] or juz!=[i-1 for i in lst('JuzList')[1:31]]: die('pages or juz')
quarters=[i-1 for i in lst('HizbQuarterList')[1:241]]
if [quarters[i] for i in range(0,240,8)]!=juz: die('quarters')
sajda=[i for i,t in enumerate(text) if '۩' in t]
print('divisions: 604 pages and 30 juz equal in both sources; signs for',sum('۞' in text[q] for q in quarters),'of 240 quarters;',len(sajda),'sajdas')

# ---------- 5. verse table ----------
H=json.load(open(os.path.join(OUT,'quran.json'))); HM=json.load(open(os.path.join(OUT,'quran-meta.json'))); T=json.load(open(B+'qiraat-ayah-map/package/dist/mappings/by-rawi/hafs-to-warsh.json'))['surahs']
def bare(t):
    t=''.join(c for c in unicodedata.normalize('NFD',t) if '\u0621'<=c<='\u064a' or c in '\u06d2 ').replace('ـ','').replace('ے','ي').replace('ى','ي')
    return ''.join(re.sub('[اء]','',w) or 'ا' for w in t.split())
S=[];o=0;table=[];off=0
for s in HM['surahs']:
    n=s['n']; h=H[s['start']:s['start']+s['count']]; w=text[o:o+count[n]]; a='';ae=[0];b='';be=[0]
    for t in h: a+=bare(t); ae.append(len(a))
    for t in w: b+=bare(t); be.append(len(b))
    m=difflib.SequenceMatcher(None,a,b,autojunk=False).get_matching_blocks()
    def to(p):
        for i,j,k in m:
            if i<=p<=i+k and k: return j+p-i
            if i>p: return j
        return len(b)
    hb=[to(p) for p in ae]
    for i in range(len(h)):
        lo,hi=hb[i],hb[i+1]; got=[j+1 for j in range(len(w)) if min(hi,be[j+1])-max(lo,be[j])>=(2 if hi-lo>3 else 1)]; e=T[str(n)]['ayahs'][str(i+1)]; want=e.get('splits_into') or [e['target_ayah']]
        if (n,i)==(1,0): got=[1]  # the basmala is not a numbered verse here
        if got!=want: die(f'verse table {n}:{i+1} {got} {want}')
        table.append([o+want[0]-1,len(want)])
    S.append([count[n],o,next(p for p in range(604,0,-1) if pages[p-1]<=o)]); o+=count[n]
if {w for a,k in table for w in range(a,a+k)}!=set(range(6214)): die('verse table does not cover the text')
print('verse table: 6236 Hafs verses mapped,',sum(k>1 for _,k in table),'split,',6236-len({a for a,_ in table}),'merged; agrees with the alignment')
def nz(t):
    t=''.join(c for c in unicodedata.normalize('NFC',t) if unicodedata.category(c) not in ('Mn','Cf','So','Lm') and c!='ـ')
    t=re.sub('[أإآٱ]','ا',t).replace('ى','ي').replace('ے','ي').replace('ة','ه').replace('ؤ','و').replace('ئ','ي')
    return re.sub(r'\s+',' ',re.sub(r'[^\w ]',' ',t)).strip()
def out(n,x):
    with open(os.path.join(OUT,n),'w',encoding='utf-8') as f: json.dump(x,f,ensure_ascii=False,separators=(',',':'))
out('warsh.json',text); out('warsh-search.json',[nz(t) for t in text])
out('warsh-meta.json',{'surahs':S,'pages':pages,'juz':juz,'quarters':quarters,'sajda':sajda,'basmala':BAS,'fromHafs':table})
os.makedirs(os.path.join(APP,'assets','fonts'),exist_ok=True); open(os.path.join(APP,'assets','fonts','uthmanic_warsh_v21.ttf'),'wb').write(font)
c=os.path.join(OUT,'checksums.json'); k=json.load(open(c))
for n in ('warsh.json','warsh-search.json','warsh-meta.json'): k[n]=sha(open(os.path.join(OUT,n),'rb').read())
json.dump(dict(sorted(k.items())),open(c,'w'),indent=1); print('warsh.json',k['warsh.json'])
