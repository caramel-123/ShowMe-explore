# Lays the pieces out on one sheet per kind, every piece as a named group, ready to import into Figma.
import re,sys,os,glob
sys.dont_write_bytecode=True
from pieces import P,WHO,I
LOGO=os.path.dirname(os.path.abspath(__file__))+'/../logo/'
def inner(s): return re.sub(r'<title>.*?</title>','',re.search(r'<svg[^>]*>(.*)</svg>',s,re.S)[1])
def box(s): return [float(v) for v in re.search(r'viewBox="([^"]+)"',s)[1].split()]
L={}
for n in ('showme-logo-for-light-backgrounds','showme-logo-for-dark-backgrounds','showme-logo-all-white','showme-symbol','showme-symbol-white','showme-symbol-black','showme-app-icon','showme-profile-square'):
    s=open(LOGO+n+'.svg').read(); L[n.replace('showme-','logo-').replace('logo-logo','logo')]=(s,*box(s)[2:])
A={**P,**L}
def uniq(n,b):
    for i in set(re.findall(r'id="([^"]+)"',b)): b=b.replace(f'id="{i}"',f'id="{n}__{i}"').replace(f'url(#{i})',f'url(#{n}__{i})')
    return b
def sheet(names,cols,cw,ch,scale=1,foot=False):
    defs='';body=''
    for i,n in enumerate(names):
        s,w,h=A[n]; x0,y0=box(s)[:2]; b=uniq(n,inner(s)); k=scale(n) if callable(scale) else scale
        for d in re.findall(r'<defs>.*?</defs>|(?<!>)<linearGradient.*?</linearGradient>',b,re.S): defs+=re.sub('</?defs>','',d); b=b.replace(d,'')
        X=(i%cols)*cw+(cw-w*k)/2; Y=(i//cols)*ch+((ch-h*k) if foot else (ch-h*k)/2)
        body+=f'<g id="{n}" transform="translate({X:.2f} {Y:.2f}) scale({k:.4f}) translate({-x0} {-y0})">{b}</g>'
    W,H=cols*cw,-(-len(names)//cols)*ch
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}"><defs>{defs}</defs>{body}</svg>'
g=lambda q:[n for n in P if n.startswith(q)]
S={
'logo':sheet(list(L),4,900,340,lambda n:(280/A[n][2] if A[n][1]/A[n][2]<2 else 780/A[n][1])),
'dots':sheet(['dot-plain','dot-tap','eye-logo','eye-up','eye-right','eye-down','eye-left','eye-happy','dots-heart','dots-smile','dots-question','dots-check','dots-arrow','dots-plus','dots-hi','step-1','step-2','step-3','step-4','step-5','dots-trail'],7,514,320,lambda n:min(1,440/A[n][1])),
'people':sheet([f'person-{w}-{q}' for q in ('plain','phone','wave','yay','point') for w in WHO],6,600,620,foot=True),
'scenes':sheet(g('scene-'),4,900,760,lambda n:min(1,800/A[n][1]),True),
'hands':sheet(g('hand-'),4,900,640,foot=True),
'phones':sheet(g('phone-')+g('laptop'),9,400,780,lambda n:.52 if n=='laptop' else 1,True),
'icons':sheet(g('icon-'),8,450,270),
'things':sheet(g('thing-'),5,720,420,foot=True),
'backgrounds':sheet(g('bg-'),8,450,570,.38),
}
if __name__=='__main__':
    for n,s in S.items(): open(sys.argv[1]+f'/{n}.svg','w').write(s); print(n,len(s),re.search(r'width="(\d+)" height="(\d+)"',s).groups(),s.count('<g id='))
