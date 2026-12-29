# The music, every sound and the voices of the Showme film. The music is made from nothing but maths, 120 beats a minute, timed to film.js.
# The voices are recordings from ElevenLabs, cut into lines by voices/cut.py. The film starts at -3, so OFF moves everything 3 seconds later.
import sys, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
SR=48000; OFF=3.0; LEN=41.0; N=int(SR*LEN); rng=np.random.default_rng(7)
dry=np.zeros((N+SR*4,2)); wet=np.zeros_like(dry); duckd=np.zeros_like(dry)
def T(d): return np.arange(int(SR*d))/SR
def hz(n): # 'D4'
    s={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}[n[0]]+(n[1]=='#')-(n[1]=='b'); return 440*2**((s+12*(int(n[-1])+1)-69)/12)
def put(x,t,g=1,pan=0,rev=.2,bus=None):
    i=int((t+OFF)*SR)
    if i<0: x=x[-i:]; i=0
    a=(pan+1)*np.pi/4; st=x if x.ndim==2 else np.stack([x*np.cos(a),x*np.sin(a)],1)*1.2; st=st[:len(dry)-i]*g; b=dry if bus is None else bus; b[i:i+len(st)]+=st; wet[i:i+len(st)]+=st*rev
def flt(x,lo=None,hi=None,o=2):
    if lo and hi: s=butter(o,[lo,hi],'band',fs=SR,output='sos')
    elif lo: s=butter(o,lo,'high',fs=SR,output='sos')
    else: s=butter(o,hi,'low',fs=SR,output='sos')
    return sosfilt(s,x,axis=0)
def att(x,a=.003): n=int(a*SR); x=x.copy(); x[:n]*=np.linspace(0,1,n)**.7; m=min(len(x),200); x[-m:]*=np.linspace(1,0,m); return x
def marimba(f,d=.9,b=1): t=T(d); return att(np.sin(2*np.pi*f*t)*np.exp(-t*5.2)+.34*b*np.sin(2*np.pi*f*3.93*t)*np.exp(-t*16)+.13*b*np.sin(2*np.pi*f*9.3*t)*np.exp(-t*42)+.05*rng.standard_normal(len(t))*np.exp(-t*260),.0015)
def bell(f,d=2.2): t=T(d); m=np.sin(2*np.pi*f*3.0*t)*np.exp(-t*3.4)*1.5; return att(np.sin(2*np.pi*f*t+m)*np.exp(-t*2.1)+.35*np.sin(2*np.pi*f*2*t)*np.exp(-t*3.6),.002)
def ep(f,d=2.4): t=T(d); m=np.sin(2*np.pi*f*t)*(.9*np.exp(-t*2.6)); return att((np.sin(2*np.pi*f*t+m)+.12*np.sin(2*np.pi*f*7*t)*np.exp(-t*20))*np.exp(-t*1.25),.004)
def bass(f,d=.42): t=T(d); s=np.tanh(1.8*np.sin(2*np.pi*f*t)+.5*np.sin(4*np.pi*f*t)); return att(flt(s,hi=520)*np.minimum(1,(d-t)/.05)*np.exp(-t*1.6),.004)
def saw(f,t,p=0): return 2*((f*t+p)%1)-1
def pad(notes,d,cut=1500,a=.4,r=.5):
    t=T(d); L=np.zeros(len(t)); R=np.zeros(len(t))
    for n in notes:
        for k,c in enumerate((-7,-2.5,3,8)): s=saw(hz(n)*2**(c/1200),t,rng.random()); L+=s*(.5+.16*(k%2)); R+=s*(.66-.16*(k%2))
    x=flt(np.stack([L,R],1),hi=cut)*.16; e=np.minimum(1,t/a)*np.minimum(1,(d-t)/r); return x*e[:,None]
def stab(notes,d=.5,cut=3600): x=pad(notes,d,cut,.004,.12); t=T(d); return x*np.exp(-t*4.2)[:,None]*2.1
def kick(g=1): t=T(.34); f=46+92*np.exp(-t*34); return att(np.tanh(1.7*np.sin(2*np.pi*np.cumsum(f)/SR))*np.exp(-t*9.5)+.12*rng.standard_normal(len(t))*np.exp(-t*420),.001)*g
def clap(): t=T(.26); n=flt(rng.standard_normal(len(t)),900,5200); e=sum(np.where(t>=q,np.exp(-(t-q)*(210 if q<.02 else 24)),0) for q in (0,.010,.021)); return n*e*.5
def snap(): t=T(.16); return att(flt(rng.standard_normal(len(t)),1700,6200)*np.exp(-t*46)+.4*np.sin(2*np.pi*1900*t)*np.exp(-t*90),.0006)
def shake(d=.07,g=1): t=T(d); return flt(rng.standard_normal(len(t)),6500)*np.minimum(1,t/.012)*np.exp(-t*52)*g
def bloop(f,up=1.5,d=.16): t=T(d); w=f*(1+(up-1)*(1-np.exp(-t*34))); return att(np.sin(2*np.pi*np.cumsum(w)/SR)*np.exp(-t*19)+.03*rng.standard_normal(len(t))*np.exp(-t*300),.002)
def tick(f=2400,d=.03): t=T(d); return att(np.sin(2*np.pi*f*t)*np.exp(-t*190)+.4*rng.standard_normal(len(t))*np.exp(-t*420),.0004)
def tap(): t=T(.12); return att(np.sin(2*np.pi*(210+260*np.exp(-t*90))*t)*np.exp(-t*42)+.35*flt(rng.standard_normal(len(t)),2200,7000)*np.exp(-t*150),.0006)
def sweep(x,f0,f1,q=.55,curve=1.0):
    n=len(x); m=14; fs=np.geomspace(min(f0,f1),max(f0,f1),m); pos=(np.linspace(0,1,n)**curve)*(m-1); pos=pos if f1>f0 else (m-1)-pos; y=np.zeros(n)
    for k,f in enumerate(fs): w=np.clip(1-abs(pos-k),0,1); y+=flt(x,max(30,f*(1-q)),min(SR*.46,f*(1+q)))*w
    return y
def whoosh(d,f0,f1,peak=.6): t=T(d); u=t/d; e=np.where(u<peak,(u/peak)**2.2,((1-u)/(1-peak))**1.6); return sweep(rng.standard_normal(len(t)),f0,f1)*e
def glide(d,f0,f1): t=T(d); u=t/d; f=f0*(f1/f0)**(u**1.25); p=2*np.pi*np.cumsum(f)/SR; return (np.sin(p)+.35*np.sin(2*p)+.12*np.sin(3*p))*np.minimum(1,u*8)*np.minimum(1,(1-u)*30)
def boom(): t=T(1.5); f=38+60*np.exp(-t*12); return att(np.tanh(1.4*np.sin(2*np.pi*np.cumsum(f)/SR))*np.exp(-t*3.2),.002)
def logo(t,g=1,hi=False): # the two notes that say Show - Me
    for q,(n,gg) in enumerate([('A4',.75),('D5',1)]):
        o=2 if hi else 1; put(marimba(hz(n)*o,1.2),t+q*.25,.42*g*gg,rev=.4); put(bell(hz(n)*2*o),t+q*.25,.10*g*gg,rev=.6)

# Every spoken line: file, when it starts, how loud, left or right, how much faster
SAY=[('mom-how',-2.52,1,-.18,1),('kid-settings',-.20,1,.18,1),('mom-where',1.04,1,-.18,1),('kid-gear',2.44,1,.18,1),('mom-gear',3.79,1,-.18,1),
 ('meet',10.55,1.15,0,1),('shows',11.55,1,0,1),('ask',13.98,1,0,1),('mom-asks',14.62,.95,.12,1.12),('follow',16.42,1,0,1),('wrong',18.55,1,0,1),('back',19.32,1,0,1),('learn',20.42,1,0,1.06),
 ('brighter',23.53,1.1,0,1),('bigger',24.47,1,0,1),('louder',25.47,1.12,0,1),('connected',26.47,1,0,1),('closer',27.47,.95,0,1),
 ('mom-did',28.40,1,-.15,1.06),('kid-showme',30.84,1,.15,1),('showme',32.53,1.1,0,1),('step',34.28,1.15,0,1),('doing',35.21,1,0,1)]
def voices(mix):
    import os,subprocess
    here=os.environ.get('FILM') or os.path.dirname(os.path.abspath(sys.argv[0])); v=np.zeros((N+SR*4,2)); on=np.zeros(N+SR*4)
    for name,t,g,p,sp in SAY:
        x=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f'{here}/voices/{name}.wav','-af',f'atempo={sp}','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,'<f4').astype(float)
        x=flt(x,85); x=x+.35*flt(x,3200)*1.0-.12*flt(x,180,420); e=np.sqrt(np.convolve(x**2,np.ones(960)/960,'same')); x=x*(np.maximum(e,.02*e.max())/e.max())**-.28    # clearer, and more even
        b=flt(x,300,4000); e=np.sqrt(np.convolve(b**2,np.ones(960)/960,'same')); x=x*.15/np.sqrt((b[e>.18*e.max()]**2).mean()); x=np.tanh(x*1.5)/1.5; x[:240]*=np.linspace(0,1,240); x[-960:]*=np.linspace(1,0,960)
        i=int((t+OFF)*SR); a=(p+1)*np.pi/4; v[i:i+len(x)]+=np.stack([x*np.cos(a),x*np.sin(a)],1)*1.414*g; q=on[max(0,i-int(.10*SR)):i+len(x)]; q[:]=np.maximum(q,1.35 if name in ('meet','brighter','closer','connected','showme','step') else 1.5 if name.startswith('pitch') else 1); print(f'{name:13s}{t:7.2f} to {t+len(x)/SR:6.2f}')
    w=int(.16*SR); k=np.hanning(w*2); k/=k.sum(); on=np.convolve(on,k,'same')[:N]   # the music steps back a little before each line
    room=np.stack([fftconvolve(v[:,c],ir[:,c])[:N] for c in (0,1)],1)*.05
    y=mix*.80*(10**(-DUCK*on/20))[:,None]+v[:N]+room; return np.tanh(y*1.1)/1.1
DUCK=11
# 1 — nobody is getting anywhere: a dry little plunk that keeps stopping
for t,n in [(-2.5,'D3'),(-2,'A3'),(-1.5,'F#3'),(-1,'D3'),(-.5,'E3'),(0,'D3'),(.5,'A3'),(1,'F#3'),(1.5,'D3'),(2,'E3'),(2.5,'B3'),(2.75,'A3'),(3,'F#3'),(3.5,'E3'),(4,'C#3'),(4.5,'C#3'),(4.75,'C3')]: put(marimba(hz(n),.35,1.3),t,.26,-.1,.10)
for t in np.arange(-2.25,4.6,.5): put(tick(1500,.02),t,.05,.3,.05)
for t,f,p in [(-2.6,330,-.35),(-.25,520,.35),(1,330,-.35),(2.4,520,.35),(3.75,300,-.35),(5,560,.35)]: put(bloop(f),t,.34,p,.12)
for k in range(5): # typing: three soft ticks, waiting
    for j in range(3):
        t=5.12+k*.8+j*.128
        if t<6.4: put(tick(900+j*160,.03),t,.11,.35,.08)
put(bell(hz('A5'),1.4),6.0,.045,.3,.8); put(bell(hz('D6'),1.4),6.2,.035,.3,.8)  # it turns orange
put(glide(.30,420,190),6.95,.10,.25,.05); put(bloop(170,3.4,.34),7.25,.55,.2,.2); put(whoosh(.8,350,3800,.8),7.22,.30,0,.2); put(whoosh(1.1,2600,180,.3),7.4,.24,0,.25)
# 2 — the logo
put(boom(),8,.62,0,.12); put(kick(),8,.5); put(whoosh(1.4,700,7000,.12),8.0,.13,0,.4)
for q in range(11): put(tick(3200+q*90,.05),8.04+q*.055*(1+q*.075),.055*(1-q/14),np.sin(q*1.5)*.6,.5) # the spinning ring
logo(8.0,1.15); put(bell(hz('F#5')),8.5,.09,0,.6)
for t,f in [(9.6,1150),(10.08,1500),(10.6,1300),(11.34,1700)]: put(bloop(f*.5,1.25,.07),t,.13,0,.2) # it looks around
for t in (10.36,12.05,15.3): put(tick(2100,.03),t-.05,.10,0,.2); put(tick(2700,.03),t+.05,.08,0,.2) # it blinks
for i in range(6): put(marimba(hz(['D4','F#4','A4','B4','D5','F#5'][i]),.5),10.74+i*.05,.17,(i-2.5)*.16,.3)
# the beat
CH={'D':['D3','A3','D4','F#4','A4','E5'],'Bm':['B2','F#3','B3','D4','F#4','A4'],'G':['G2','D3','G3','B3','D4','A4'],'A':['A2','E3','A3','C#4','E4','B4'],'Em':['E3','B3','E4','G4','B4','D5'],'F#':['F#2','D3','F#3','A3','D4','A4']}
bars=[(8,'D'),(10,'G'),(12,'D'),(14,'Bm'),(16,'G'),(18,'Em'),(19,'A'),(20,'D')]
arp=[0,2,4,3,5,3,4,2]
for i,(t0,c) in enumerate(bars):
    d=(bars[i+1][0] if i+1<len(bars) else 21)-t0; n=CH[c]; put(pad(n[1:5],d+.3,1100 if t0<12 else 1500),t0-.02,.44,0,.28,duckd)
    for k in range(int(d/.25)):
        t=t0+k*.25
        if t0>=8.0 and t>=9: put(marimba(hz(n[arp[k%8]])*(2 if n[arp[k%8]][-1]<'4' else 1),.5),t,.215*(1.15 if k%4==0 else .85),.35 if k%2 else -.35,.22)
    for k in range(int(d/.5)):
        t=t0+k*.5; r=hz(n[0]); r=r/2 if r>70 else r
        if t>=10: put(bass(r*(2 if k%4==3 else 1),.40),t+(.25 if k%2 else 0),.27,0,.02)
for t in np.arange(8.5,20.99,.5): put(kick(),t,.36 if t>=10 else .26)
for t in np.arange(11,21,1): put(snap(),t-.5,.42,.12,.28)
for k,t in enumerate(np.arange(10,21,.125)): put(shake(g=1 if k%4==2 else .5),t,.13,.45 if k%2 else -.45,.05)
# 3 — on the phone
put(whoosh(1.2,250,1700,.55),12.45,.34,.3,.25); put(whoosh(.9,900,4800,.7),12.8,.13,-.2,.3); put(marimba(hz('A5'),.5),13.75,.30,.4,.3); put(tap(),13.75,.3,.4,.1)
put(tap(),14.25,.50,.35,.1); put(bloop(420,1.7,.14),14.32,.24,.3,.15)
for i in range(23): put(tick(1700+rng.integers(-250,250),.018),14.63+i*.0565,.05,.3,.05)
put(tap(),15.98,.50,.45,.1); put(bloop(620,.6,.12),16.05,.2,.3,.15)
def hop(t0,t1,n,p=.3): put(whoosh(t1-t0+.06,900,2600,.7),t0,.07,p,.2); put(marimba(hz(n),.8),t1,.42,p,.35); put(bell(hz(n)*2,1.2),t1,.05,p,.6)
def card(t): put(whoosh(.22,1800,700,.4),t-.05,.09,.3,.1); put(bloop(300,1.4,.1),t+.04,.20,.3,.12)
card(16.3); hop(16.22,16.72,'D5'); put(tap(),17.25,.55,.3,.1); put(whoosh(.4,500,2400,.5),17.24,.12,.3,.2); card(17.55); hop(17.55,17.95,'F#5')
put(tap(),18.25,.5,.3,.1); put(whoosh(.35,2200,600,.4),18.28,.12,.3,.2)                       # the wrong page: uh-oh
put(marimba(hz('Eb4'),.45,1.4),18.5,.40,.2,.2); put(marimba(hz('A3'),.6,1.4),18.75,.42,.2,.25); card(18.62); hop(18.72,19.08,'E5')
put(tap(),19.5,.5,.3,.1); put(whoosh(.35,600,2400,.6),19.5,.12,.3,.2); card(19.78); hop(19.64,20,'F#5'); put(tap(),20.25,.55,.3,.1); card(20.5); hop(20.42,20.8,'A5')
# it gets brighter
t=T(2.5); lift=pad(['D3','A3','D4','F#4','A4','E5'],2.6,5200,1.9,.05); put(lift*np.linspace(.15,1,len(lift))[:,None]**1.6,20.95,.62,0,.35)
put(glide(1.75,293.66,1174.7),21,.085,0,.5); put(whoosh(2.5,250,9000,.93),21,.36,0,.3)
for k in range(28): u=k/28; put(bell(hz(['D5','E5','F#5','A5','B5','D6'][k%6])*(2 if u>.6 else 1),.9),21+1.75*u**.8,.018+.045*u,np.sin(k*2.1)*.7,.7)
for k in range(12): put(clap(),22.5+k*.0833,.05+.02*k,0,.2)
# 4 — words, one a second
put(boom(),23.5,.62,0,.15)
W=[(23.5,'G'),(24.5,'A'),(25.5,'Bm'),(26.5,'F#'),(27.5,'G')]
for i,(t0,c) in enumerate(W):
    n=CH[c]; put(stab(n[1:],.75,4800),t0,.62,0,.35); put(stab(n[2:],.32,3600),t0+.5,.26,0,.3); put(stab(n[2:],.28,3600),t0+.75,.30,0,.3); r=hz(n[0]); r=r/2 if r>70 else r
    for q,g in ((0,1),(.25,.7),(.5,1),(.75,.8)): put(bass(r*(2 if q==.75 else 1),.24),t0+q,.38*g,0,.02)
    for q in (0,.5): put(kick(),t0+q,.62)
    put(clap(),t0+.5,.46,0,.22)
    for q in range(8): put(shake(g=1 if q%2 else .6),t0+q*.125,.12,.4 if q%2 else -.4,.05)
    put(marimba(hz(['D5','E5','F#5','A5','B5'][i]),.9),t0,.42,.1,.35); put(bell(hz(['D5','E5','F#5','A5','B5'][i])*2,1.4),t0,.07,.1,.6); put(whoosh(.32,700,3600,.8),t0-.3,.13,0,.15)
for k in range(4): put(kick(),25.5+k*.125,.34-.05*k); put(marimba(hz('F#4'),.2,1.6),25.62+k*.125,.16,(-1)**k*.6,.2)     # louder
put(whoosh(.36,3000,900,.85),26.18,.22,-.7,.1); put(whoosh(.36,3000,900,.85),26.18,.22,.7,.1); put(tap(),26.66,.4)               # two halves meet
for k,n in enumerate(['A5','D6','F#6']): put(bell(hz(n),.9),26.7+k*.09,.10,.3,.5)
put(whoosh(.5,2600,300,.7),27.42,.18,0,.2)
# 5 — the call back
for t0,n in [(28.5,['G2','D3','B3','F#4']),(29.5,['A2','E3','C#4','E4']),(30.5,['B2','F#3','D4','A4']),(31.5,['G2','D3','B3','D4','A4'])]:
    for k,x in enumerate(n): put(ep(hz(x),2.0),t0+k*.018,.17,(k-1.5)*.2,.4)
put(bloop(330),28.5,.42,-.35,.15); put(bell(hz('B5'),1.6),28.75,.05,-.2,.7); put(bloop(560),29.72,.36,.35,.12)
for k in range(2):
    for j in range(3): t=30.05+k*.36+j*.12; put(tick(900+j*160,.03),t,.09,.35,.1)
put(marimba(hz('E5'),.5),30,.22,.35,.3); put(bloop(700,1.5),30.75,.40,.35,.15); logo(30.8,.62)
put(whoosh(.55,500,3000,.7),31.42,.22,0,.2); put(bloop(240,2.4,.2),31.88,.46,0,.2); put(marimba(hz('D5'),.4),31.86,.24,.1,.3)
for k,g in enumerate((.10,.14,.18,.22,.28,.34)): put(clap(),31.75+k*.125,g*.8,0,.2)
put(whoosh(.55,900,5200,.85),31.95,.16,0,.3)
# 6 — the logo again, and home
put(kick(),32.5,.6); put(boom(),32.5,.36,0,.12); logo(32.5,1.1); put(pad(CH['G'][1:5],1.3,1700,.05,.3),32.5,.42,0,.3,duckd)
for q in range(9): put(tick(3300+q*90,.05),32.1+q*.06,.045,np.sin(q*1.5)*.6,.5)
for t in (33.6,35.88): put(tick(2100,.03),t-.05,.10,0,.2); put(tick(2700,.03),t+.05,.08,0,.2)
put(whoosh(.75,260,6500,.72),33.45,.40,0,.3); put(boom(),34,.60,0,.2); put(kick(),34,.6); put(stab(CH['D'][1:],1.4,5200),34,.62,0,.45); put(pad(CH['D'][:5],3.6,2100,.05,2.6),34,.52,0,.35)
for i,n in enumerate(['A4','D5','E5','F#5','A5']): put(marimba(hz(n),.7),34.3+i*.11,.24,(i-2)*.2,.35)
for k in range(6): put(marimba(hz(CH['D'][arp[k%8]])*(2 if CH['D'][arp[k%8]][-1]<'4' else 1),.5),35+k*.25,.11,.35 if k%2 else -.35,.3)
logo(36,1.0); put(bell(hz('D6'),2.0),36.5,.05,0,.8)
# rooms, breathing, loudness
kt=np.concatenate([np.arange(8.5,21,.5),np.arange(23.5,28.5,.5),[32.5,34]]); duck=np.ones(len(dry)); r=T(.28); shape=1-.55*np.exp(-r*11)
for t in kt: i=int((t+OFF)*SR); duck[i:i+len(shape)]=np.minimum(duck[i:i+len(shape)],shape)
ir_t=T(2.0); ir=np.stack([flt(rng.standard_normal(len(ir_t)),280,6800)*np.exp(-ir_t*3.4) for _ in 'LR'],1); ir[:int(.012*SR)]=0; ir/=np.sqrt((ir**2).sum(0))
rev=np.stack([fftconvolve(wet[:,c],ir[:,c])[:len(wet)] for c in (0,1)],1)
mix=dry+duckd*duck[:,None]+rev*.55*np.minimum(1,.35+.65*duck)[:,None]; mix=flt(mix[:N],28); mix=np.tanh(mix*1.25)/1.25; mix[-int(.35*SR):]*=np.linspace(1,0,int(.35*SR))[:,None]; mix/=abs(mix).max()/.92; mix=voices(mix)
import wave
with wave.open(sys.argv[1],'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype('<i2').tobytes())
print('seconds',len(mix)/SR,'peak',abs(mix).max().round(2),'loudness per 2 s',' '.join(f'{20*np.log10(np.sqrt((mix[int(a*SR):int((a+2)*SR)]**2).mean())+1e-9):.0f}' for a in range(0,int(LEN)-1,2)))
