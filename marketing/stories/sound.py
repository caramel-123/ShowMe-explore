# The sound of one story video: the recorded voice, and music and effects made with the instruments of the ad (marketing/film/sound.py).
# python3 sound.py cart-ev.json cart-raw.wav path/to/film/sound.py
import sys,os,json,subprocess
HERE=os.path.dirname(os.path.abspath(__file__)); D=json.load(open(sys.argv[1])); OUT=sys.argv[2]; FILM=sys.argv[3]; DUR=D['len']; NAME=D['name']
src=open(FILM).read(); a='OFF=3.0; LEN=41.0'; assert a in src; exec(src[:src.index('# Every spoken line')].replace(a,f'OFF=0.0; LEN={DUR}'))
A={l['k']:l['t'] for l in D['lines']}; END=D['end']; W=D['words']
def at(k,text): # when a word of a line is spoken
    for w,s,e in W:
        if s>=A[k]-.03 and w.lower().strip('.,!?')==text: return s
    raise KeyError((k,text))
V=np.zeros((N+SR*4,2)); on=np.zeros(N+SR*4); lib={}
def rec(f):
    if f in lib: return lib[f]
    x=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f'{HERE}/voice/{f}','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,'<f4').astype(float)
    x=flt(x,90); x=x+.35*flt(x,3200)-.12*flt(x,180,420); e=np.sqrt(np.convolve(x**2,np.ones(960)/960,'same')); x=x*(np.maximum(e,.02*e.max())/e.max())**-.36
    b=flt(x,300,4000); e=np.sqrt(np.convolve(b**2,np.ones(960)/960,'same')); x=x*.25/np.sqrt((b[e>.18*e.max()]**2).mean()); lib[f]=np.tanh(x*1.4)/1.4; return lib[f]
spoken=[]
for l in D['lines']:
    for f,a0,a1,off in l['clips']:
        y=rec(f)[int(a0*SR):int(a1*SR)].copy(); m=min(1400,len(y)//3); y[:240]*=np.linspace(0,1,240); y[-m:]*=np.linspace(1,0,m); t=l['t']+off; i=int(t*SR); s=np.stack([y,y],1)[:len(V)-i]; V[i:i+len(s)]+=s; on[max(0,i-2600):i+len(s)]=1; wet[i:i+len(s)]+=s*(.25 if l['t']>=END-.1 else .08); spoken.append((l['k'],t,len(s)/SR))
# ---- more instruments
def clar(f,d=.3): t=T(d); v=f*(1+.004*np.sin(2*np.pi*5.6*t)*np.minimum(1,t/.15)); p=2*np.pi*np.cumsum(v)/SR; x=np.sin(p)+.42*np.sin(3*p)+.20*np.sin(5*p)+.07*np.sin(7*p); return att(x*np.minimum(1,t/.02)*np.minimum(1,(d-t)/.05)*.6,.004)
def brass(f0,f1,d,wah=0): t=T(d); u=t/d; f=f0*(f1/f0)**(u**.8)*(1+.012*np.sin(2*np.pi*6*t)*np.minimum(1,t/.2)); p=np.cumsum(f)/SR; x=2*(p%1)-1; lo=flt(x,hi=700); hi=flt(x,hi=2300); m=(.5-.5*np.cos(2*np.pi*wah*t)) if wah else np.minimum(1,t/.05); return att((lo+(hi-lo)*m)*np.minimum(1,t/.03)*np.minimum(1,(d-t)/.10)*.7,.004)
def banjo(f,d=.28): t=T(d); return att(sum(np.sin(2*np.pi*f*k*t)*np.exp(-t*(9+5*k))/k**.8 for k in range(1,8))*.45+.05*rng.standard_normal(len(t))*np.exp(-t*300),.0012)
def tuba(f,d=.3): t=T(d); return att((np.sin(2*np.pi*f*t)+.45*np.sin(4*np.pi*f*t)+.18*np.sin(6*np.pi*f*t))*np.minimum(1,t/.015)*np.exp(-t*3.2)*np.minimum(1,(d-t)/.05),.003)
def snare(): t=T(.22); return att(flt(rng.standard_normal(len(t)),900,7500)*np.exp(-t*24)*.8+.6*np.sin(2*np.pi*190*t)*np.exp(-t*34),.0006)
def gate(): t=T(.24); n=flt(rng.standard_normal(len(t)),350,6500); return att((n*np.where(t<.17,.55+.45*np.exp(-t*30),np.exp(-(t-.17)*90)*.5)+.7*np.sin(2*np.pi*200*t)*np.exp(-t*30))*.75,.0006)
def brush(g=1): t=T(.12); return flt(rng.standard_normal(len(t)),3500)*np.sin(np.pi*np.minimum(1,t/.12))**1.5*.5*g
def block(f=900): t=T(.09); return att(np.sin(2*np.pi*f*t)*np.exp(-t*60)+.5*np.sin(2*np.pi*f*1.52*t)*np.exp(-t*80),.0006)
def slap(f,d=.2): t=T(d); return att(np.tanh(2.2*(np.sin(2*np.pi*f*t)+.5*np.sin(4*np.pi*f*t)+.3*np.sin(6*np.pi*f*t)*np.exp(-t*20)))*np.exp(-t*5)*np.minimum(1,(d-t)/.03)+.25*flt(rng.standard_normal(len(t)),2000,6000)*np.exp(-t*160),.001)
def pizz(f,d=.35): t=T(d); return att((np.sin(2*np.pi*f*t)+.5*np.sin(4*np.pi*f*t)*np.exp(-t*8)+.25*np.sin(6*np.pi*f*t)*np.exp(-t*16))*np.exp(-t*13),.0015)
def strs(notes,d,cut=2600): return pad(notes,d,cut,.012,.05)
def chord(n,f,t,g,pan=0,rev=.15,**k):
    for i,x in enumerate(n): put(f(hz(x),**k),t+i*.004,g/len(n)**.6,pan+(i-1)*.12,rev)
# ---- the music, in pieces: each starts on the picture's cut
RAG={'D':['D2','A2',['F#3','A3','D4']],'B7':['B1','F#2',['D#3','A3','B3']],'E7':['E2','B2',['D3','G#3','B3']],'A7':['A1','E2',['C#3','G3','A3']],'G':['G2','D3',['G3','B3','D4']],'Gm':['G2','D3',['G3','A#3','D4']],'F#7':['F#2','C#3',['E3','A#3','C#4']],'Bm':['B1','F#2',['D3','F#3','B3']]}
TUNE={'D':'F#5 - A5 F#5 - D5','B7':'D#5 - F#5 A5 B5 A5','E7':'G#5 - B5 G#5 - E5','A7':'A5 G5 E5 C#5 - E5','G':'B5 - D6 B5 - G5','Gm':'A#5 - D6 A#5 A5 G5','F#7':'E5 - C#5 F#5 - A#5','Bm':'D5 F#5 B5 A5 - F#5'}
SONGS=[['D','B7','E7','A7'],['G','Gm','D','A7'],['D','F#7','Bm','E7'],['G','D','E7','A7']]
def rag(t0,t1,s=0,g=1,lead=1,drums=1,b=.385):
    song=SONGS[s%4]; k=0; t=t0
    while t<t1-.05:
        c=song[(k//4)%4]; q=RAG[c]; j=k%4
        if j%2==0: put(tuba(hz(q[j//2])*(2 if hz(q[j//2])<62 else 1),.32),t,.52*g,0,.05)
        else: chord(q[2],banjo,t,.52*g,.18,.10)
        if drums: put(brush(1 if j%2 else .6),t,.30*g,-.2,.05); (j%2 and put(snare(),t,.13*g,-.1,.1)); put(brush(.5),t+b*.66,.20*g,.25,.05); (j%2==0 and put(kick(),t,.26*g))
        if lead and j==0:
            for i,n in enumerate(TUNE[c].split()):
                u=t+b*[0,.66,1,2,2.66,3][i]
                if n!='-' and u<t1-.04: d=b*(.6 if i in (0,2,3) else .45); put(clar(hz(n),d),u,.15*g*lead,-.25,.25); put(marimba(hz(n),.4),u,.17*g*lead,.25,.2)
        t+=b; k+=1
def nineties(t0,t1,s=0,g=1,lead=1,b=.5):
    CH=[[('E2',['G3','B3','D4','F#4']),('A2',['G3','B3','C#4','E4']),('D2',['F#3','A3','C#4','E4']),('B1',['F#3','A3','D4','F#4'])],[('G2',['B3','D4','F#4','A4']),('A2',['B3','C#4','E4','A4']),('F#2',['A3','C#4','E4','A4']),('B2',['A3','D4','F#4','B4'])]][s%2]
    BP=[0,.75,1.5,1.75,2.5,3.25]; RF=['F#5','A5','B5','A5','D6','B5','A5','F#5']; n=0; t=t0
    while t<t1-.05:
        r,c=CH[n%4]
        for q in BP:
            if t+q*b<t1-.05: put(slap(hz(r)*(2 if q in (.75,2.5) else 1),.2),t+q*b,.34*g,0,.02)
        for q in (0,1.5,3.5) if n%2 else (0,1.5):
            if t+q*b<t1-.05: chord(c,ep,t+q*b,.34*g,.1,.25,d=.5 if q else .9)
        for q in range(4):
            if t+q*b<t1-.05: put(kick() if q%2==0 else gate(),t+q*b,(.50 if q%2==0 else .34)*g,0,.03 if q%2==0 else .22)
        if t+2.5*b<t1-.05: put(kick(),t+2.5*b,.34*g)
        for q in range(8):
            u=t+(q*.5+(.06 if q%2 else 0))*b
            if u<t1-.05: put(shake(.05,1 if q%2 else .5),u,.18*g,.4 if q%2 else -.4,.04)
            if lead and u<t1-.05 and (q+n*3)%8 in (0,3,4,6): put(bell(hz(RF[(q+n*2)%8]),.5),u,.055*g*lead,-.3 if q%2 else .3,.35)
        t+=4*b; n+=1
CB={'D':['D3','A3','D4','F#4','A4','E5'],'Bm':['B2','F#3','B3','D4','F#4','A4'],'G':['G2','D3','G3','B3','D4','A4'],'A':['A2','E3','A3','C#4','E4','B4']}
def ours(t0,t1,g=1,k=0,drums=1): # the sound of the ad
    t=t0; ARP=[0,2,4,3,5,3,4,2]
    while t<t1-.05:
        n=CB[['D','Bm','G','A'][k%4]]; e=min(t1,t+2); put(pad(n[1:5],e-t+.25,1700,.02,.25),t,.36*g,0,.28); r=hz(n[0]); r=r/2 if r>70 else r
        for q in range(int(round((e-t)/.25))):
            u=t+q*.25; m=n[ARP[q%8]]; put(marimba(hz(m)*(2 if m[-1]<'4' else 1),.5),u,.26*g*(1.15 if q%4==0 else .85),.35 if q%2 else -.35,.22)
            if drums:
                if q%2==0: put(kick(),u,.55*g)
                put(bass(r*(2 if q%4==3 else 1),.24),u,(.34 if q%2 else .26)*g,0,.02); (q%4==2 and put(clap(),u,.36*g,0,.22)); put(shake(g=1 if q%2 else .5),u,.15*g,.4,.05)
        t+=2; k+=1
def night(t0,t1,g=1): # low, slow, a clock and crickets
    put(pad(['B2','F#3','D4'],t1-t0+.3,700,.5,.4),t0,.52*g,0,.4); n=0; t=t0+.2
    while t<t1-.1:
        put(block(1250 if n%2 else 980),t,.11*g,.5,.3); (n%2==0 and put(pizz(hz(['B2','D3','F#3','E3'][(n//2)%4]),.5),t,.55*g,-.1,.3)); (n%4==3 and put(ep(hz(['F#5','E5','C#5'][(n//4)%3]),1.4),t,.10*g,.2,.6)); t+=.42; n+=1
    for i in range(int((t1-t0)/.62)):
        for j in range(3): x=T(.035); put(np.sin(2*np.pi*4300*x)*np.sin(np.pi*x/.035)**2,t0+.35+i*.62+j*.05,.035*g,-.6,.3)
def sneak(t0,t1,g=1,b=.30,up=0): # tiptoe
    L=['B2','D3','F#3','D3','A#2','C#3','F#3','C#3']; n=0; t=t0
    while t<t1-.05: put(pizz(hz(L[n%8])*2**(up/12),.35),t,.60*g,-.1,.2); (n%2 and put(brush(.7),t,.16*g,.2,.05)); (n%4==2 and put(block(1100),t,.13*g,.4,.2)); (n%8==6 and put(clar(hz('F#5')*2**(up/12),.18),t,.12*g,-.2,.3)); t+=b; n+=1
def sleepy(t0,t1,g=1): put(strs(['D3','F#3','B3'],min(t1-t0,1.6),900),t0,.28*g,0,.4); [put(bell(hz(n),1.2),t0+i*.34,.07*g,(i-1)*.3,.6) for i,n in enumerate(['F#6','D6','B5','A5']) if t0+i*.34<t1]
def fanfare(t,g=1):
    for i,(u,n,d) in enumerate([(0,['D4','F#4','A4'],.14),(.16,['D4','F#4','A4'],.14),(.32,['F#4','A4','D5'],.75)]):
        for q,x in enumerate(n): put(brass(hz(x)*.985,hz(x),d),t+u,.20*g,(q-1)*.35,.4)
    put(kick(),t+.32,.7*g); put(snare(),t+.32,.35*g,0,.3); put(shake(.5,1),t+.32,.35*g,.2,.4)
def hit(t,g=1): put(boom(),t,.55*g,0,.2); put(kick(),t,.75*g); put(stab(CB['D'][1:],.9,5000),t,.62*g,0,.4); put(clap(),t,.34*g,0,.3)
def scare(t0,t1): # stiff strings, faster and higher
    t=t0; n=0
    while t<t1-.04: put(strs([['B3','C4','F#4'],['C4','C#4','G4']][(n//4)%2],.13,3000),t,(.42+.05*n/4),.2 if n%2 else -.2,.15); (n%2==0 and put(tuba(hz('B1'),.2),t,.45,0,.05)); t+=.19; n+=1
# ---- every effect the pictures ask for
def coin(i): return bell(hz(['A6','D7','F#7','E7','B6'][i%5]),.7)
def noise(d,lo,hi,k): t=T(d); return att(flt(rng.standard_normal(len(t)),lo,hi)*np.exp(-t*k),.001)
def fx(e):
    t,y,n,d=e['t'],e['type'],e.get('n',0),e.get('d',1)
    if y=='cut': put(brush(.6),t-.03,.10,0,.05)
    elif y=='whip': put(whoosh(.30,600,5200,.7),t-.21,.42,0,.18)
    elif y=='whoosh': put(whoosh(.45,400,3800,.5),t-.05,.42,.1,.2)
    elif y=='pop': put(bloop(480,1.7,.14),t,.40,.1,.2); put(tap(),t,.30,0,.1)
    elif y=='pops': [put(bloop(420+60*(i%5),1.6,.12),t+i*.16,.26,(-1)**i*.5,.2) for i in range(n)]
    elif y=='coins': [put(coin(i),t+i*.07,.075,(-1)**i*.45,.35) for i in range(n)]
    elif y=='coin': put(coin(n),t,.09,(-1)**n*.3,.35); put(tick(3400+80*n,.03),t,.16,0,.2)
    elif y=='sad': [put(brass(hz(a),hz(b),q,5 if i==3 else 0),t+u,.30,0,.3) for i,(u,a,b,q) in enumerate([(0,'A#3','A3',.20),(.23,'A3','G#3',.20),(.46,'G#3','G3',.20),(.69,'G3','F#3',.62)])]
    elif y=='boing': x=T(.55); f=190+150*np.exp(-x*5)*np.sin(2*np.pi*13*x)+130*x; put(att(np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-x*4.5),.003),t,.42,0,.2)
    elif y=='step': put(noise(.06,300,1800,70),t,.40,0,.1); put(tick(420,.05),t,.34,0,.1)
    elif y=='stomp': put(kick(),t,.62,-.2,.2); put(noise(.12,120,900,30),t,.55,-.2,.2)
    elif y=='tock': put(block(620+70*(n%6)),t,.34,(-1)**n*.25,.12); put(noise(.05,1500,6000,90),t,.18,0,.1)
    elif y=='thud': put(kick(),t,.60,0,.15); put(noise(.16,100,900,26),t,.50,0,.15)
    elif y=='wood': [put(block(q),t+i*.07,.40,0,.2) for i,q in enumerate((520,410))]; put(noise(.10,300,2400,50),t,.35,0,.15)
    elif y=='roll': x=T(d); m=.6+.4*np.sin(2*np.pi*11*x); put(flt(rng.standard_normal(len(x)),350,1600)*m*np.minimum(1,x/.12)*np.minimum(1,(d-x)/.25),t,.10,.15,.08); [put(tick(5200,.02),t+i*.11,.05,.3,.1) for i in range(int(d/.11))]
    elif y=='boom': put(boom(),t,.75,0,.3); put(noise(.7,200,6500,7),t,.42,0,.4); fanfare(t+.30,.9)
    elif y=='shine': [put(bell(hz(q),1.0),t+i*.05,.075,(i-2)*.2,.6) for i,q in enumerate(['D6','F#6','A6','D7','F#7'])]
    elif y=='slam': put(boom(),t,.85,0,.3); put(noise(.35,80,3000,12),t,.80,0,.35); put(kick(),t,.8)
    elif y=='buzz': x=T(.42); put(att(np.sign(np.sin(2*np.pi*116*x))*.5+np.sign(np.sin(2*np.pi*123*x))*.5,.004),t,.17,0,.1)
    elif y=='snore': x=T(.55); put(flt(rng.standard_normal(len(x)),160,900)*np.sin(np.pi*x/.55)**1.4*(.55+.45*np.sign(np.sin(2*np.pi*27*x))),t,.42,-.2,.15); x=T(.40); put(np.sin(2*np.pi*(900+500*x)*x)*np.sin(np.pi*x/.4)**2,t+.60,.07,.2,.3)
    elif y=='note': put(marimba(hz(['D5','F#5','A5'][n]),.8),t,.42,(n-1)*.3,.35); put(bell(hz(['D6','F#6','A6'][n]),.8),t,.07,(n-1)*.3,.5)
    elif y=='ding': put(bell(hz('A5'),1.4),t,.20,0,.5); put(bell(hz('D6'),1.6),t+.09,.18,.1,.5)
    elif y=='keys': [put(tick(1500+rng.random()*900,.03),t+i*.075+rng.random()*.03,.20+.1*rng.random(),(rng.random()-.5)*.6,.08) for i in range(int(d/.075))]; [put(noise(.03,900,5000,130),t+i*.075,.20,0,.05) for i in range(int(d/.075))]
    elif y=='click': put(tick(2600,.025),t,.55,0,.12); put(tick(1700,.03),t+.055,.36,0,.12)
    elif y=='glide': put(glide(d,320,760),t,.13,0,.25)
    elif y=='tap': put(tap(),t,.85,0,.2); put(bloop(620,1.6,.16),t+.02,.36,0,.3)
    elif y=='night': pass
    elif y=='squeak': [put(att((lambda x:np.sin(2*np.pi*np.cumsum(2500+900*np.sin(np.pi*x/.10))/SR)*np.sin(np.pi*x/.10))(T(.10)),.002),t+q,.17,.2,.25) for q in (.62,.76)]; [put(strs(['F#5','G5','C6'],.16,6500),t+.03+i*.19,.50,0,.3) for i in range(3)]
    elif y=='drip': [put(bloop(900,2.0,.10),t+.25+i*.33,.26,.3*(-1)**i,.4) for i in range(3)]
    elif y=='cards': [put(noise(.045,1800,7500,75),t+i*.05,.42,(rng.random()-.5)*.9,.1) for i in range(n)]
    elif y=='slide': put(noise(.45,1500,5200,4)*np.minimum(1,T(.45)/.1),t,.16,0,.1)
    elif y=='snapcard': put(noise(.06,1200,7000,70),t,.60,0,.15); put(block(700),t,.40,0,.2); [put(marimba(hz(q),.7),t+.05+i*.07,.32,0,.35) for i,q in enumerate(['A5','D6'])]
    elif y=='scratch': x=T(.34); f=700+1900*np.abs(np.sin(2*np.pi*4.2*x)); put(att((np.sin(2*np.pi*np.cumsum(f)/SR)*.4+flt(rng.standard_normal(len(x)),900,5000)*.8)*np.minimum(1,(.34-x)/.06),.002),t,.38,0,.1)
    elif y=='clunk': put(block(300),t,.55,0,.15); put(noise(.09,200,2600,45),t,.60,0,.12); put(tick(900,.04),t+.09,.40,0,.1)
    elif y=='flip': put(whoosh(.24,900,5200,.5),t-.05,.34,0,.15); [put(marimba(hz(q),.5),t+.06+i*.05,.30,0,.3) for i,q in enumerate(['A5','E5','A5'])]
    elif y=='paper': [put(noise(.16,1400,7000,16),t+i*.13,.26,(-1)**i*.2,.1) for i in range(3)]
    elif y=='tada': [put(brass(hz(q)*.99,hz(q),.40),t+u,.16,p,.4) for u,q,p in ((0,'A4',-.3),(.0,'F#4',.3),(.12,'D5',0),(.12,'A4',.3),(.12,'F#4',-.3))]; put(shake(.4,1),t+.12,.30,.2,.4)
    elif y=='cheer': [put(clap(),t+rng.random()*1.5,.10+.08*rng.random(),(rng.random()-.5)*1.4,.3) for _ in range(38)]; put(whoosh(1.4,700,2600,.35),t,.12,0,.4)
    else: print('NO SOUND FOR',y)
for e in D['ev']: fx(e)
# ---- the running order
if NAME=='cart':
    rag(0,A['b1']-.10,0); rag(A['b1'],at('b1','one')-.02,1,lead=.8); rag(A['b2'],at('b2','stop')-.45,0,.9,lead=.7); sleepy(at('b2','stop'),A['c1']-.1,.4)
    night(A['c1'],A['c2']+.05); sneak(A['c2'],A['c3']-.04,1,.21,3); x=T(1.6); put(flt(rng.standard_normal(len(x)),600,7000)*(x/1.6)**2.6*.3,A['c3']-1.42,.4,0,.15)
    rag(A['d1'],26.10,2); sneak(26.17,A['d2']-.05,.9,.22); sneak(A['d2'],A['d3']-.05,1,.30,-2); sneak(A['d3'],A['e1']-.1,1,.27)
    rag(A['e1'],at('e1','manual')-.05,3,.85,lead=.7); sleepy(at('e1','nobody'),A['e2']-.08); rag(A['e2'],39.10,1); rag(39.13,A['e3']-.02,0); rag(A['e3'],43.36,2,.8,lead=.6); fanfare(43.40,.8); rag(A['f1'],A['f2']-.05,0,1.12,lead=1.15); ours(A['f2'],A['g1']-.05,.55,2,0); ours(A['g1'],at('g1','nobody')-.10,.7,0,0); sneak(at('g1','nobody'),A['g2']-.12,.9,.25)
else:
    scare(0,at('a1','is')-.05); nineties(4.80,A['b1']-.03,1,.9,0); nineties(A['b1'],10.28,0,.95,.8)
    for i in range(3): put(block(1250 if i%2 else 980),A['b2']+.1+i*.42,.24,0,.3)
    nineties(A['c1'],at('c1','giant')-.05,1,.75,0); sleepy(at('c1','nobody'),A['d1']-.1); night(A['d1'],23.05)
    nineties(A['d2'],A['e1']-.1,1); nineties(A['e1'],A['e2']-.03,0,.72,0); nineties(at('e2',"that's"),A['f1']-.08,1,.95); sneak(A['f1'],37.75,1,.25); sneak(37.80,40.05,1.1,.20,2); nineties(40.25,A['f2']-.05,0,.9); night(A['f3'],46.85,.9)
    nineties(A['g1'],A['h1']-.05,1,1.08,1.2); ours(A['h1'],A['h2']-.10,.7,0,0)
S0=A['g2'] if NAME=='cart' else A['h2']
hit(S0,.8); ours(S0,END-.45,.9); put(whoosh(.55,500,5600,.85),END-.42,.40,0,.2)
hit(END,1.05); logo(END,1.2); ours(END+.5,END+2.5,.6,2); hit(END+2.75,.65); put(pad(CB['D'][:5],1.5,2300,.03,.9),END+2.75,.5,0,.4); logo(END+2.75,.8)
# ---- together
ir_t=T(1.6); ir=np.stack([flt(rng.standard_normal(len(ir_t)),280,6800)*np.exp(-ir_t*4) for _ in 'LR'],1); ir[:int(.012*SR)]=0; ir/=np.sqrt((ir**2).sum(0))
rev=np.stack([fftconvolve(wet[:,i],ir[:,i])[:len(wet)] for i in (0,1)],1); w=int(.09*SR); k=np.hanning(w*2); k/=k.sum(); d=np.convolve(on,k,'same')
mus=(dry+rev*.5)*(10**(-10.5*d/20))[:,None]; mix=np.tanh(flt(mus[:N],28)*1.2)/1.2*.82+V[:N]; mix=np.tanh(mix*1.15)/1.15; mix[-int(.5*SR):]*=np.linspace(1,0,int(.5*SR))[:,None]; mix/=max(1,abs(mix).max()/.95)
import wave
with wave.open(OUT,'wb') as z: z.setnchannels(2); z.setsampwidth(2); z.setframerate(SR); z.writeframes((mix*32767).astype('<i2').tobytes())
db=lambda z:20*np.log10(np.sqrt((z**2).mean())+1e-9); m=mus[:N]*.82
print(NAME,round(len(mix)/SR,2),'s | voice above music:',' '.join(f'{k}:{db(V[int(t*SR):int((t+q)*SR)])-db(m[int(t*SR):int((t+q)*SR)]):.0f}' for k,t,q in spoken))
