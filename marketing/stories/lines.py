# Turns the recordings and their word times into lines.json: what is said, from which file, and when each word starts.
import wave,numpy as np,json,re,os
H=os.path.dirname(os.path.abspath(__file__))+'/voice/'; W=json.load(open(H+'words.json')); out={}
def quiet(f):
    z=wave.open(H+f);x=np.frombuffer(z.readframes(z.getnframes()),'<i2')/32768;r=z.getframerate();n=int(r*.01);e=np.array([np.sqrt((x[i:i+n*2]**2).mean()) for i in range(0,len(x)-n*2,n)]);q=e<.012;o=[];i=0
    while i<len(q):
        if q[i]:
            j=i
            while j<len(q) and q[j]: j+=1
            if (j-i)*.01>.12: o.append((i*.01,j*.01))
            i=j
        else: i+=1
    return len(x)/r,o
def words(text,times,q,d):
    tk=text.split(); assert len(tk)==len(times),(text,len(tk),len(times)); r=[]
    for w,t in zip(tk,times):
        t=max(0,t-.2)
        for a,b in q:
            if a-.02<=t<b: t=b
        if r and t<=r[-1][1]: t=r[-1][1]+.09
        r.append([w,round(t,3)])
    k=0;o=[]
    while k<len(r):
        w,t=r[k]
        if w=='Show' and k+1<len(r) and re.sub(r'\W','',r[k+1][0])=='me': o.append(['Showme'+re.sub(r'\w','',r[k+1][0]),t]); k+=2
        else: o.append([w,t]); k+=1
    return o
END=dict(clips=[['end1.wav',0,9,0],['end2.wav',0,9,.78],['end3.wav',0,9,1.72]],words=[['Showme!',0],['Show',.78],['the',1.02],['step,',1.12],['learn',1.72],['by',2.02],['doing',2.14]],dur=2.7)
for s in W:
    out[s]={}
    for k,v in W[s].items():
        f=f'{s}/{k}.wav'; d,q=quiet(f); t=[w[1] for w in v['w']]; tx=v['text']
        if k==('h1' if s=='cart' else 'i1'): out[s][k]=END; continue
        if (s,k)==('cart','c3'): out[s][k]=dict(clips=[['boom.wav',0,9,0],[f,.70,9,.86]],words=[['And',0],['boom!',.2],['The',.86],['shopping',.94],['cart!',1.16]],dur=1.75); continue
        if (s,k)==('mouse','f3'):
            ws=words(' '.join(tx.split()[:-1]),t[:-1],q,d); out[s][k]=dict(clips=[[f,0,2.9,0],['zero.wav',0,9,3.2]],words=ws+[['Zero!',3.2]],dur=3.85); continue
        n=len(tx.split())
        if n!=len(t): print('COUNT',s,k,n,len(t),tx,[w[0] for w in v['w']]); t=[.2+(d-.3)*sum(len(a) for a in tx.split()[:i])/max(1,len(tx.replace(' ',''))) for i in range(n)] if abs(n-len(t))>2 else (t+[t[-1]+.2*(i+1) for i in range(n-len(t))])[:n]
        out[s][k]=dict(clips=[[f,0,9,0]],words=words(tx,t,q,d),dur=round(d,3))
json.dump(out,open(H+'../lines.json','w'),ensure_ascii=False)
for s in out: print(s,round(sum(v['dur'] for v in out[s].values()),1)); [print(' ',k,' '.join(f'{w}{t}' for w,t in v['words'])) for k,v in out[s].items()]
