# python3 -I proof.py : joins out/<paper>-N.png of check.py to maps/proof/<paper>.png
import sys,glob,re,os
from PIL import Image
M='/home/user/raylinea/.qa/papers/maps/'; W=os.environ.get('PAPERS_WORK','/tmp/papers')+'/out/'
for j in sorted(glob.glob(M+'*.json')):
    p=os.path.basename(j)[:-5]; fs=sorted([f for f in glob.glob(W+p+'-*.png') if re.fullmatch(re.escape(p)+r'-\d+\.png',os.path.basename(f))],key=lambda f:int(re.search(r'-(\d+)\.png',f)[1]))
    if not fs: continue  # only papers whose pictures lie in out/
    im=[Image.open(f).convert('RGB') for f in fs]; c=min(3,len(im)); 
    w=max(i.width for i in im); rows=[im[k:k+c] for k in range(0,len(im),c)]; hs=[max(i.height for i in r) for r in rows]
    s=Image.new('RGB',(w*c+8*(c-1),sum(hs)+8*(len(rows)-1)),(150,150,150)); y=0
    for r,h in zip(rows,hs):
        for k,i in enumerate(r): s.paste(i,(k*(w+8),y))
        y+=h+8
    o=M+'proof/'+p+'.png'; sc=1.0; col=32
    while True:
        t=s if sc==1 else s.resize((int(s.width*sc),int(s.height*sc)),Image.LANCZOS)
        t.quantize(col,dither=Image.Dither.NONE).save(o,optimize=True)
        if os.path.getsize(o)<295000: break
        if col>12: col-=10
        else: sc*=.9
    print(p,len(im),'pages',os.path.getsize(o)//1000,'KB',t.size,round(sc,2))
