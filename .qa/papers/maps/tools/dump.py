import sys,re,pdfplumber
sys.path.insert(0,'/tmp/claude-0/s/934884919360/scratchpad/papers-maps')
F='/home/user/raylinea/.qa/papers/files/'
def blanks(p):
    H=p.height; out=[]
    ch=sorted(p.chars,key=lambda c:(round(c['bottom'],0),c['x0']))
    lines={}
    for c in p.chars: lines.setdefault(round(c['bottom']),[]).append(c)
    for b,cs in lines.items():
        cs.sort(key=lambda c:c['x0']); run=[]
        def flush():
            if len(run)>=3:
                out.append((run[0]['x0'],run[-1]['x1'],H-run[0]['bottom'],run[0]['size'],'c'))
            run.clear()
        for c in cs:
            if c['text'] in '_.…-–' and (not run or c['x0']-run[-1]['x1']<4): run.append(c)
            else:
                if c['text']==' ' : continue
                flush()
                if c['text'] in '_.…-–': run.append(c)
        flush()
    for r in list(p.rects)+list(p.lines):
        if abs(r['bottom']-r['top'])<2 and r['x1']-r['x0']>12: out.append((r['x0'],r['x1'],H-r['bottom'],0,'l'))
    return sorted(out,key=lambda t:(-round(t[2]),t[0]))
if __name__=='__main__':
    pdf=pdfplumber.open(F+sys.argv[1]); pgs=[int(x) for x in sys.argv[2].split(',')]
    mode=sys.argv[3] if len(sys.argv)>3 else 'tb'
    for n in pgs:
        p=pdf.pages[n-1]; print(f'=== p{n} {p.width}x{p.height} bbox{p.bbox} rot{p.rotation}')
        if 't' in mode:
            L={}
            for w in p.extract_words(keep_blank_chars=False,x_tolerance=2): L.setdefault(round(w['bottom']),[]).append(w)
            for b in sorted(L):
                ws=sorted(L[b],key=lambda w:w['x0']); s='';last=None
                for w in ws:
                    if last is None or w['x0']-last>14: s+=f" |{w['x0']:.0f}| "
                    else: s+=' '
                    s+=w['text']; last=w['x1']
                print(f"y{p.height-b:.0f}{s}"[:230])
        if 'b' in mode:
            for i,b in enumerate(blanks(p)): print(f"  B{i} x{b[0]:.0f}-{b[1]:.0f} y{b[2]:.1f} s{b[3]:.0f}{b[4]}")
        if 'c' in mode:
            for ti,t in enumerate(p.find_tables()):
                for ri,r in enumerate(t.rows):
                    print(f"  T{ti}R{ri}",' '.join(f"[{c[0]:.0f},{p.height-c[3]:.0f},{c[2]-c[0]:.0f}x{c[3]-c[1]:.0f}]" if c else '-' for c in r.cells))
