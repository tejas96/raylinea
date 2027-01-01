import json,os
OUT='/home/user/raylinea/.qa/papers/maps/'
IDX={}
for l in open('/home/user/raylinea/.qa/papers/index.jsonl'):
    d=json.loads(l); IDX[d['id']]=d
def r1(v): return round(v,1)
def ln(label,fact,page,x0,x1,y,dy=2,size=9,h=None,kind='text',**k):
    """a value on a line whose baseline or rule stands at y"""
    d=dict(label=label,fact=fact,page=page,x=r1(x0),y=r1(y+dy),w=r1(x1-x0),h=r1(h or size*1.2),size=size,align=k.pop('align','start'),kind=kind); d.update(k); return d
def cell(label,fact,page,x,y,w,h,size=9,kind='text',**k):
    d=dict(label=label,fact=fact,page=page,x=r1(x),y=r1(y),w=r1(w),h=r1(h),size=size,align=k.pop('align','start'),kind=kind); d.update(k); return d
def tick(label,fact,page,x,y,rule,size=10,w=12,h=12,**k):
    d=dict(label=label,fact=fact,page=page,x=r1(x),y=r1(y),w=w,h=h,size=size,align='center',kind='tick',rule='show only if '+rule); d.update(k); return d
def sg(who,page,x,y,w,h): return dict(who=who,page=page,x=r1(x),y=r1(y),w=r1(w),h=r1(h))
def sl(page,x,y,w,h,who='company'): return dict(who=who,page=page,x=r1(x),y=r1(y),w=r1(w),h=r1(h))
def save(pid,pages,kind,fields,signers,seal=(),stamp=None,copies=None,enclosures=None,language='en',market=None,state=None,notes='',stage=None,**k):
    i=IDX[pid]
    d=dict(paper=pid,file=i['file'],pages=pages,kind=kind,stage=stage or i['stage'],gridCompany=i['gridCompany'],market=market or i['country'],state=state,projectTypes=i['projectTypes'],signers=list(signers),seal=list(seal),stampPaper=stamp,copies=copies,enclosures=enclosures if enclosures is not None else i['enclosures'],lastDay=i['deadline'],fields=fields,language=language,source=i['source'],edition=i['edition'],read='2027-01-01',notes=notes)
    d.update(k)
    json.dump(d,open(OUT+pid+'.json','w'),ensure_ascii=False,indent=1); print('saved',pid,len(fields))
from pypdf import PdfReader
def widgets(file):
    r=PdfReader('/home/user/raylinea/.qa/papers/'+file); D={}
    for n,p in enumerate(r.pages,1):
        for a in p.get('/Annots',[]) or []:
            a=a.get_object()
            if a.get('/Subtype')!='/Widget': continue
            o=a; nm=[]
            while o is not None:
                if '/T' in o: nm.insert(0,str(o['/T']))
                o=o.get('/Parent'); o=o.get_object() if o is not None else None
            x=[float(v) for v in a['/Rect']]
            st=[k[1:] for k in a['/AP']['/N'].get_object().keys() if k!='/Off'] if '/AP' in a and '/N' in a['/AP'] and not hasattr(a['/AP']['/N'].get_object(),'get_data') else []
            D.setdefault('.'.join(nm),[]).append((n,min(x[0],x[2]),min(x[1],x[3]),abs(x[2]-x[0]),abs(x[3]-x[1]),st))
    return D
class Form:
    def __init__(s,file): s.w=widgets(file); s.used=set()
    def t(s,label,fact,field,page=None,size=9,kind='text',**k):
        ws=[w for w in s.w[field] if page is None or w[0]==page]; w=ws[0]; s.used.add(field)
        d=dict(label=label,fact=fact,page=w[0],x=r1(w[1]),y=r1(w[2]),w=r1(w[3]),h=r1(w[4]),size=size,align='start',kind=kind,field=field); d.update(k); return d
    def c(s,label,fact,field,rule,option=None,nth=0,st=None,**k):
        w=s.w[field][nth]
        if st is not None: w=[x for x in s.w[field] if st in x[5]][0]; s.used.add(field)
        d=dict(label=label,fact=fact,page=w[0],x=r1(w[1]),y=r1(w[2]),w=r1(w[3]),h=r1(w[4]),size=9,align='center',kind='tick',field=field,rule='show only if '+rule)
        if st is not None: d['option']=st
        d.update(k); return d
    def box(s,field,who):
        w=s.w[field][0]; s.used.add(field); return sg(who,w[0],w[1],w[2],w[3],w[4])
    def rest(s,pages): return [f for f,ws in s.w.items() if f not in s.used and any(w[0] in pages for w in ws)]
import pdfplumber,logging,shutil,subprocess; logging.disable(50)
ROOT='/home/user/raylinea/.qa/papers/'
_pdf={}
def pg(file,p):
    f=file if file.startswith('/') else ROOT+file
    if f not in _pdf: _pdf[f]=pdfplumber.open(f)
    return _pdf[f].pages[p-1]
def T(file,p,ti=0):
    "last cell of every row of a table: (x,y,w,h), plus the row's words"
    g=pg(file,p); H=g.height; out=[]
    for r in g.find_tables()[ti].rows:
        c=[c for c in r.cells if c][-1]; out.append((c[0],H-c[3],c[2]-c[0],c[3]-c[1]))
    return out
def fill(file,p,ti,items,size=9,start=0,pad=4):
    "items: one per table row: None or (label,fact[,opts])"
    out=[]
    for (x,y,w,h),it in zip(T(file,p,ti)[start:],items):
        if it is None: continue
        k=dict(it[2]) if len(it)>2 else {}; s=k.pop('size',size); dx=k.pop('dx',0)
        out.append(cell(it[0],it[1],p,x+dx,y,w-dx,h,size=s,pad=k.pop('pad',pad),**k))
    return out
def W(file,p,y,tol=1.5):
    g=pg(file,p); return [(t['text'],round(t['x0']),round(t['x1'])) for t in g.extract_words() if abs(g.height-t['bottom']-y)<tol]
KEYS={'customer.name':'consumer_name','site.address':'premises_address','customer.phone':'mobile','customer.email':'email','connection.consumerNumber':'consumer_no','paper.date':'date','paper.place':'place','connection.category':'category','connection.sanctionedLoadKw':'sanctioned_load','system.dcKwp':'proposed_capacity','system.acKw':'inverter_ac_total','connection.gridOffice':'discom_office','connection.metering':'arrangement','company.name':'installer_name','connection.applicationNumber':'application_no','connection.gridCompany':'licensee_name','connection.gridOfficerName':'licensee_signatory'}
def index(pid,name,stage,kind,file,source,company,state,edition,stamp='not stated on the form',country='IN',also=(),types=('home','society','business'),copies=None,enclosures=(),deadline=None,notes='',signers=(),seal=None,fmt='pdf',ffc=None):
    "adds the paper to index.jsonl, or puts the real paper in place of an unproven line with the same id"
    IDX[pid]=dict(id=pid,country=country,gridCompany=company,state=state,alsoUsedBy=list(also),projectTypes=list(types),stage=stage,name=name,kind=kind,format=fmt,formFieldCount=ffc,file=file,source=source,read='2027-01-01',edition=edition,stampPaper=stamp,signers=list(signers),seal=seal,copies=copies,enclosures=list(enclosures),deadline=deadline,fields=[],fieldKeys=None,fieldsReadFromForm=True,notes=notes,proven=True)
def flush(pids):
    "writes the lines; fields come from the map"
    for pid in pids:
        m=json.load(open(OUT+pid+'.json')); d=IDX[pid]
        fl=m.get('fields') or []; d['fields']=list(dict.fromkeys(f['label'].split(': strike')[0] for f in fl)) if fl else sorted({x.split('|')[0] for b in m['blocks'] for t in [b.get('text','')]+[l for c in b.get('columns',[]) for l in [c['text'],*c.get('lines',[])]] for x in __import__('re').findall(r'\{\{([^}]+)\}\}',t)})
        if d['country']=='IN': d['fieldKeys']=list(dict.fromkeys(KEYS[f['fact']] for f in fl if f['fact'] in KEYS)) if fl else None
    P=ROOT+'index.jsonl'; L=[json.loads(l) for l in open(P)]; have={d['id']:i for i,d in enumerate(L)}
    for pid in pids:
        if pid in have: L[have[pid]]=IDX[pid]
        else: L.append(IDX[pid])
    open(P,'w').write(''.join(json.dumps(d,ensure_ascii=False)+'\n' for d in L)); print('index',len(L),'lines')
def bring(src,dst,url):
    "puts a downloaded file into the library and notes its link"
    d=ROOT+dst; os.makedirs(os.path.dirname(d),exist_ok=True); shutil.copy(src,d)
    s=ROOT+'files/.sources.tsv'; t=open(s).read()
    if dst+'\t' not in t: open(s,'a').write(('' if t.endswith('\n') else '\n')+f'{dst}\t{url}\t2027-01-01\n')
def sample(market='IN',**k):
    p=f'facts-{market}.json'; d=json.load(open(p)); d.update({a.replace('__','.'):b for a,b in k.items()}); json.dump(d,open(p,'w'),indent=1,ensure_ascii=False)

def find(file,p,phrase,y=None,nth=0,tol=3):
    "box of printed words: (x0,y0,x1,y1), blanks ignored; y = bottom of the line if the words stand more than once"
    g=pg(file,p); H=g.height; cs=[c for c in g.chars if c['text'].strip()]; rows={}
    for c in cs: rows.setdefault(round(H-c['bottom']),[]).append(c)
    want=phrase.replace(' ',''); hits=[]
    ys=sorted(rows,reverse=True); merged=[]
    for v in ys:
        if merged and abs(merged[-1][0]-v)<=1: merged[-1][1].extend(rows[v])
        else: merged.append([v,list(rows[v])])
    for v,r in merged:
        if y is not None and abs(v-y)>tol: continue
        r.sort(key=lambda c:c['x0']); s=''.join(c['text'] for c in r); i=-1; 
        if len(s)!=len(r): r=[c for c in r for _ in c['text']]
        while (i:=s.find(want,i+1))>=0: q=r[i:i+len(want)]; hits.append((q[0]['x0'],H-max(c['bottom'] for c in q),q[-1]['x1'],H-min(c['top'] for c in q)))
    assert len(hits)>nth,(p,phrase,y,len(hits)); return hits[nth]
def strike(label,fact,file,page,phrase,rule,y=None,nth=0):
    x0,y0,x1,y1=find(file,page,phrase,y,nth); return dict(label=label,fact=fact,page=page,x=r1(x0),y=r1(y0),w=r1(x1-x0),h=r1(y1-y0),kind='strike',rule='show only if '+rule)
def blank(file,p,y,nth=0,tol=2.5):
    "n-th run of underscores on a line: (x0,x1,y)"
    g=pg(file,p); H=g.height; run=[]
    for c in sorted([c for c in g.chars if abs(H-c['bottom']-y)<tol],key=lambda c:c['x0']):
        if c['text']=='_':
            if run and c['x0']-run[-1][1]<2: run[-1][1]=c['x1']
            else: run.append([c['x0'],c['x1'],H-c['bottom']])
    return run[nth]
