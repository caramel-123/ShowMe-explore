# reads the guides out of the Android app's code and writes them down for the website
import re,json,os
D=os.path.expanduser('~/Desktop/ShowMe-explore/android/app/src/main/java/com/showme/phone/'); STR=r'"((?:[^"\\]|\\.)*)"'
def parts(s):                                                   # splits "a, b(c, d), "e, f"" at the commas on the outside
    out=[];d=0;q=False;cur='';i=0
    while i<len(s):
        c=s[i]
        if q: cur+=c; i+=1; 
        if q:
            if c=='\\': cur+=s[i]; i+=1
            elif c=='"': q=False
            continue
        if c=='"': q=True
        if c in '([{': d+=1
        if c in ')]}': d-=1
        if c==',' and d==0: out.append(cur.strip()); cur=''
        else: cur+=c
        i+=1
    if cur.strip(): out.append(cur.strip())
    return out
def body(s,i):                                                  # the text between the bracket at i and its partner
    d=0;q=False;j=i
    while j<len(s):
        c=s[j]
        if q:
            if c=='\\': j+=1
            elif c=='"': q=False
        elif c=='"': q=True
        elif c=='(': d+=1
        elif c==')':
            d-=1
            if d==0: return s[i+1:j]
        j+=1
def clean(s): return re.sub(r'\s*//[^\n"]*\n','\n',s)
out=[]
for f in ('PhoneGuides.kt','AppGuides.kt','Guides.kt'):
    src=clean(open(D+f).read()); V={}
    def say(x):
        x=x.strip()
        if x in V: return V[x]
        m=re.match(r'(\w+)\(',x)
        if not m: return None
        a=[p for p in parts(body(x,x.index('('))) if not re.match(r'\w+\s*=',p)]; n=m[1]
        if n=='Step': return re.match(STR,a[1])[1]
        if a and re.match(STR,a[0]): return re.match(STR,a[0])[1]
        return FD.get(n)
    FD={m[1]:m[2] for m in re.finditer(r'private fun (\w+)\(say: String = '+STR,src)}
    for m in re.finditer(r'private val (\w+) = (?=\w+\()',src): V[m[1]]=None; V[m[1]]=say(src[m.end():m.end()+900].split('\nprivate')[0]) if m[1] not in ('YOUTUBE','FACEBOOK','GMAIL') else None
    for m in re.finditer(r'(?<![\w.])(Guide|yt|fb|gm)\((?=")',src):
        a=parts(body(src,m.end()-1)); k=m[1]; g=[re.match(STR,x)[1] for x in a[:3]]; w=re.match(STR,a[4])[1]
        steps=a[5:] if k!='Guide' else parts(body(a[5],a[5].index('(')))
        steps=[say(x) for x in steps]; assert all(steps),(g,steps)
        app={'yt':'YouTube','fb':'Facebook','gm':'Gmail','Guide':'Settings' if f=='PhoneGuides.kt' else 'Messenger'}[k]
        extra={'yt':'youtube video ','fb':'facebook fb ','gm':'gmail email e-mail mail ','Guide':'messenger ' if app=='Messenger' else ''}[k]
        out.append(dict(id=g[0],name=g[1],about=g[2],app=app,words=extra+w,steps=[s.replace('\\"','"').replace("'",'’') for s in steps]))
for g in out: g['name']=g['name'].replace("'",'’'); g['about']=g['about'].replace("'",'’')
js='// The guides of the Showme app for Android, word for word. Made from the app by a script; change the app, then make this again.\nwindow.GUIDES = [\n'+',\n'.join('  '+json.dumps(g,ensure_ascii=False) for g in out)+'\n];\n'
open(os.path.expanduser('~/Desktop/ShowMe-explore/website/guides.js'),'w').write(js)
from collections import Counter; print(len(out),Counter(g['app'] for g in out)); [print(g['id'],'|',g['name'],'|',len(g['steps'])) for g in out]
