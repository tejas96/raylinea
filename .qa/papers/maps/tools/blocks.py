import sys,json,re,subprocess,zipfile,html; sys.path.insert(0,'/tmp/claude-0/s/934884919360/scratchpad/papers-maps')
from k import *
R='/home/user/raylinea/.qa/papers/'
SRC='files/IN/PM-Surya-Ghar/Operational-guidelines-residential-2024-06-07.pdf'
B=lambda type,text,page,**k: dict(type=type,text=text,page=page,**k)
H=lambda no,text,page: dict(type='heading',no=no,text=text,page=page)
C=lambda no,text,page: dict(type='clause',no=no,text=text,page=page)
I=lambda no,text,page: dict(type='item',no=no,text=text,page=page)
raw=subprocess.run(['pdftotext','-layout','-f','48','-l','53',R+SRC,'-'],capture_output=True,text=True).stdout
# clauses straight from the file, so that no word is typed by hand
pg=[p for p in raw.split('\f') if p.strip()]; cl=[]; cur=None
for n,p in enumerate(pg,48):
    for l in p.split('\n'):
        t=l.strip()
        if not t or re.fullmatch(r'\d\d',t): continue
        m=re.match(r'(\d{1,2})\.\s+(\S.*)$',t); m2=re.match(r'(\d{1,2}\.\d)\.\s+(.*)$',t); m3=re.match(r'\(([abc])\)\s+(.*)$',t)
        if m2: cur=C(m2[1],m2[2],n); cl.append(cur)
        elif m: cur=H(m[1],m[2].rstrip(':').strip(),n); cl.append(cur)
        elif m3: cur=I(m3[1],m3[2],n); cl.append(cur)
        elif cur is not None:
            if t.startswith('In the witness'): cur=None; break
            if cur['type']=='heading': cur=B('paragraph',t,n); cl.append(cur)
            else: cur['text']+=' '+t
    if n==53: break
for b in cl: b['text']=re.sub(r'\s+',' ',b['text']).replace('back- feeding','back-feeding')
head=[B('title','Model Net Metering Agreement',48),
B('paragraph','This Agreement is made and entered into at (location) {{agreement.place}} on this (date) {{agreement.signedOn|D}} day of (month) {{agreement.signedOn|MMMM}} (year) {{agreement.signedOn|YYYY}} between the Eligible Consumer (Name) {{customer.name}} having premises at (address) {{site.address}} and Consumer No. {{connection.consumerNumber}} as the first Party,',48),
B('center','AND',48),
B('paragraph',"The Distribution Licensee {{connection.gridCompany}} (hereinafter referred to as 'the Licensee') and having its Registered Office at (address) {{connection.gridCompanyAddress}} as second Party of this Agreement.",48),
B('paragraph',"Whereas, the Eligible Consumer has applied to the Licensee for approval of a Net Metering Arrangement under the provisions of the (State Guidelines reference name) {{connection.stateRules}} and subsequent amendments and sought its connectivity to the Licensee's Distribution Network.",48),
B('paragraph','And whereas, the Licensee has agreed to provide Network connectivity to the Eligible Consumer for injection of electricity generated from its Roof-top Renewable Energy Generating System of {{system.acKw}} kilowatt (kW)',48),
B('paragraph','Both Parties hereby agree as follows:-',48)]
tail=[B('paragraph','In the witness where of {{customer.name}} (name) for and on behalf of Eligible Consumer and Shri. {{connection.gridOfficerName}} (name) for and on behalf of Licensee agree to this agreement.',53),
B('paragraph','Signed by',53),
dict(type='signatures',page=53,columns=[dict(who='customer',text='(First Party)'),dict(who='gridCompany',text='(Second Party)')]),
B('paragraph','Witnesses:',53),
dict(type='signatures',page=53,columns=[dict(who='witness',text='1) Signature with Name and Address:',lines=['{{agreement.witness1Name}}','{{agreement.witness1Address}}']),dict(who='witness',text='2) Signature with Name and Address',lines=['{{agreement.witness2Name}}','{{agreement.witness2Address}}'])])]
def flat(s): return re.sub(r'[\W_]+','',s).lower()
def verify(blocks,src,name):
    s=flat(src); bad=0; n=0
    for b in blocks:
        ts=[b['text']] if 'text' in b else [c['text'] for c in b['columns']]
        for t in ts:
            for part in re.split(r'\{\{[^}]+\}\}',t):
                f=flat(part)
                if f:
                    n+=1
                    if f not in s: bad+=1; print('NOT IN SOURCE',name,b.get('no',''),part[:90])
    print(name,'parts',n,'not found',bad)
def strip_pn(r): return re.sub(r'\n\s*\d\d\s*(?=\f|$)','\n',r)
def put(pid,blocks,pages,verifysrc,**k):
    verify(blocks,verifysrc,pid)
    save(pid,pages,'blocks',[],[],**k)
    p=OUT+pid+'.json'; d=json.load(open(p)); d.pop('fields'); d['signers']=[dict(who=c['who'],block=i) for i,b in enumerate(blocks) if b['type']=='signatures' for c in b['columns'] if c['who']!='none']
    d['blocks']=blocks; json.dump(d,open(p,'w'),ensure_ascii=False,indent=1)
V={"MNRE model":dict(years=25,customerNoticeDays=30,gridCompanyNoticeDays=30,witnesses=2,stampPaper=None)}
put('IN-PMSG-MODEL-NMA',head+cl+tail,[48,49,50,51,52,53],strip_pn(raw),state=None,terms=dict(years=25,customerNoticeDays=30,gridCompanyNoticeDays=30,witnesses=2),
 notes='The model of the ministry (Annexure 4). Most grid companies change a few terms: use the company’s own paper where there is one (Maharashtra: IN-MSEDCL-NMA; Jharkhand: IN-JBVNL-NMA). The words stand as printed, also "In the witness where of". The form names no stamp paper: several states ask for one, so ask the grid company. Officer’s name and witnesses are empty until they are known. {{fact|D}} is the day without a zero, {{fact|MMMM}} the month in words.')
# Jharkhand, from the docx
JF='files/IN/JBVNL/Net-metering-solar-PV-rooftop.docx'
x=zipfile.ZipFile(R+JF).read('word/document.xml').decode(); paras=[]
for p in re.findall(r'<w:p[ >].*?</w:p>',x,flags=re.S): paras.append(html.unescape(''.join(a or ' ' for a,b in re.findall(r'<w:t(?: [^>]*)?>([^<]*)</w:t>|(<w:tab/>)',p))))
txt=open(R+'README.md').read(); t=txt[txt.index('Annexure-VI\nInter connection'):]; t=t[:t.index('\n```')].split('\n')
facts=iter(['agreement.place','agreement.signedOn|D','agreement.signedOn|MMMM','agreement.signedOn|YYYY','customer.name','site.address','connection.gridOfficerRole','system.acKw','customer.name','connection.gridOfficerName'])
bl=[]
for l in t:
    l=re.sub('____',lambda m:'{{'+next(facts)+'}}',l.strip())
    if l.startswith('Eligible Consumer JBVNL'): break
    m=re.match(r'(\d\.\d)\.\s+(.*)$',l); m1=re.match(r'(\d)\.\s+(.*)$',l); m2=re.match(r'(i|ii|iii|iv|v|vi)\.\s+(.*)$',l)
    if m: bl.append(C(m[1],m[2],None))
    elif m1: bl.append(H(m1[1],m1[2],None))
    elif m2: bl.append(I(m2[1],m2[2],None))
    elif l in('Annexure-VI','AND'): bl.append(B('center',l,None))
    elif l.startswith('Inter connection'): bl.append(B('title',l,None))
    else: bl.append(B('paragraph',l,None))
bl.append(dict(type='signatures',page=None,columns=[dict(who='customer',text='Eligible Consumer',lines=['Name {{customer.name}}','Address {{customer.address}}','Service connection No. {{connection.consumerNumber}}']),dict(who='gridCompany',text='JBVNL',lines=['Name {{connection.gridOfficerName}}','Designation {{connection.gridOfficerRole}}','Office Address {{connection.gridOffice}}'])]))
for b in bl: b.pop('page'); b['part']='Annexure VI'
i=max(k for k,p in enumerate(paras) if p.strip().startswith('Annexure-VI') and 'VII' not in p)
put('IN-JBVNL-NMA',bl,[], '\n'.join(paras[i:]),state='JH',copies=2,terms=dict(years=None,customerNoticeDays=90,gridCompanyNoticeDays=30,witnesses=0),notes='Annexure VI of the JBVNL circular, a Word file without page numbers: "part" stands in place of the page. Signed in two originals. No years in the text. Names the 2015 rules of the state: ask JBVNL if a newer text is out.')
