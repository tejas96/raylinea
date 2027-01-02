# second fill: every rule off, unknown facts get a made-up value
import json,sys,os,subprocess,re
M='/home/user/raylinea/.qa/papers/maps/'; W=os.environ.get('PAPERS_WORK','/tmp/papers')+'/'; os.chdir(W)
os.makedirs('off',exist_ok=True)
for p in sys.argv[1:]:
    m=json.load(open(M+p+'.json')); 
    if not m.get('fields'): continue
    F=json.load(open('facts-'+m['market']+'.json')); add={}
    for f in m['fields']:
        f.pop('rule',None); k=f.get('fact')
        if not k or f.get('kind') in('tick','strike','table'): continue
        v=F.get(k)
        if v in(None,'',[]): add[k]= 12.5 if f.get('kind')=='number' else '2027-03-04' if f.get('kind')=='date' else 'Sample 1234'
    m['paper']=p+'~off'; json.dump(m,open(f'off/{p}.json','w'))
    fp=f'facts-{m["market"]}.json'; keep=open(fp).read()
    try:
        F.update(add); json.dump(F,open(fp,'w'))
        r=subprocess.run(['python3','check.py',f'off/{p}.json','70'],capture_output=True,text=True); print(r.stdout.strip()[:1800], r.stderr[-300:] if r.returncode else '', '| dummies',len(add))
    finally: open(fp,'w').write(keep)
