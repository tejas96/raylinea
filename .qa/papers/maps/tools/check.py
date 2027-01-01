# python3 -I check.py <map.json> [dpi]: fills, looks for values on printed text, makes pictures
import sys,json,subprocess,os,re,logging; logging.disable(50)
W=os.environ.get('PAPERS_WORK','/tmp/papers')+'/'
import pdfplumber
mp=sys.argv[1]; dpi=sys.argv[2] if len(sys.argv)>2 else '90'
m=json.load(open(mp)); facts=W+'facts-'+m['market']+'.json'
out=W+'out/'+m['paper']+'.pdf'; os.makedirs(W+'out',exist_ok=True)
r=subprocess.run(['node',W+'fill.mjs',mp,facts,out],capture_output=True,text=True,env={**os.environ,'BOXES':'1'})
if r.returncode: print(r.stderr[-1500:]); sys.exit(1)
d=json.loads(r.stdout.strip().splitlines()[-1])
print(m['paper'],'written',d['n'],'of',len(m['fields']))
for p in d['problems']: print('  !',p)
pdf=pdfplumber.open('/home/user/raylinea/.qa/papers/'+m['file'])
for pg in sorted({x['page'] for x in d['drawn']}):
    p=pdf.pages[pg-1]; H=p.height; ox,oy=p.bbox[0],0
    cs=[c for c in p.chars if c['text'] not in '_.…-– ·' and c['text'].strip()]
    vl=[(l['x0'],H-l['bottom'],H-l['top']) for l in list(p.lines)+list(p.rects) if abs(l['x1']-l['x0'])<2 and l['bottom']-l['top']>5]
    for x in d['drawn']:
        if x['page']!=pg: continue
        hit=''.join(c['text'] for c in cs if c['x0']<x['x1']-.3 and c['x1']>x['x0']+.3 and H-c['bottom']+c['size']*.22<x['y1'] and H-c['top']-c['size']*.2>x['y0']+.3)
        if hit: print(f"  HIT p{pg} {x['label']!r} {x['text']!r} on {hit[:40]!r}")
        if not x.get('box'):
            for v in vl:
                if x['x0']<v[0]<x['x1'] and v[1]<x['y1'] and v[2]>x['y0']: print(f"  VLINE p{pg} {x['label']!r}"); break
    for a in range(len(d['drawn'])):
        for b in range(a+1,len(d['drawn'])):
            A,B=d['drawn'][a],d['drawn'][b]
            if A['page']==B['page']==pg and not(A.get('box') and B.get('box')) and A['x0']<B['x1'] and B['x0']<A['x1'] and A['y0']<B['y1'] and B['y0']<A['y1']: print(f"  CROSS p{pg} {A['label']!r} {B['label']!r}")
for f in os.listdir(W+'out'):
    if re.fullmatch(re.escape(m['paper'])+r'-\d+\.png',f): os.remove(W+'out/'+f)
n=len(m['pages'])
subprocess.run(['pdftoppm','-r',dpi,'-png',out,W+'out/'+m['paper']])
