# The sound of the motion video: the voice (ElevenLabs, voice/take-1.mp3) put on a beat of 120 a minute, and music made with the instruments of the ad (../film/sound.py).
# python3 sound.py out.wav
import sys,os,subprocess; HERE=os.path.dirname(os.path.abspath(__file__)); src=open(os.path.join(HERE,'../film/sound.py')).read()
a='OFF=3.0; LEN=41.0'; assert a in src; exec(src[:src.index('# Every spoken line')].replace(a,'OFF=0.0; LEN=26.0'))
# from, to (in the recording), when it is said in the video
SAY=[(.12,1.29,.15),(1.66,2.86,1.50),(3.02,4.12,3.00),(4.35,5.10,4.50),(5.39,6.34,5.62),(6.61,7.02,8.00),(7.31,8.02,8.50),(8.36,8.82,10.00),(8.97,10.32,10.50),(10.60,11.04,12.00),(11.17,12.06,12.66),
 (12.33,13.05,14.00),(13.16,14.00,14.75),(14.33,15.07,16.00),(15.24,16.26,16.75),(16.43,17.14,17.75),(17.28,17.88,18.50),(18.09,18.88,19.00),(19.09,20.16,20.00),(20.32,20.99,21.50),(21.18,22.12,22.25)]
x=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f'{HERE}/voice/take-1.mp3','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,'<f4').astype(float)
x=flt(x,90); x=x+.35*flt(x,3200)-.12*flt(x,180,420); e=np.sqrt(np.convolve(x**2,np.ones(960)/960,'same')); x=x*(np.maximum(e,.02*e.max())/e.max())**-.36
b=flt(x,300,4000); e=np.sqrt(np.convolve(b**2,np.ones(960)/960,'same')); x=x*.25/np.sqrt((b[e>.18*e.max()]**2).mean()); x=np.tanh(x*1.4)/1.4
V=np.zeros((N+SR*4,2)); on=np.zeros(N+SR*4)
for a0,a1,t in SAY:
    y=x[int(a0*SR):int(a1*SR)].copy(); y[:240]*=np.linspace(0,1,240); y[-1800:]*=np.linspace(1,0,min(1800,len(y))); i=int(t*SR); V[i:i+len(y)]+=np.stack([y,y],1); on[max(0,i-2600):i+len(y)]=1
    wet[i:i+len(y)]+=np.stack([y,y],1)*(.34 if t in(4.5,5.62,21.5) else .09)
CH={'D':['D3','A3','D4','F#4','A4','E5'],'Bm':['B2','F#3','B3','D4','F#4','A4'],'G':['G2','D3','G3','B3','D4','A4'],'A':['A2','E3','A3','C#4','E4','B4'],'Em':['E3','B3','E4','G4','B4','D5']}
arp=[0,2,4,3,5,3,4,2]
def low(c): r=hz(CH[c][0]); return r/2 if r>70 else r
def beat(t0,t1,c,g=1,clapon=True):
    n=CH[c]; put(pad(n[1:5],t1-t0+.25,1700,.02,.25),t0-.01,.40*g,0,.28)
    for k in range(int(round((t1-t0)/.25))):
        t=t0+k*.25; m=n[arp[k%8]]; put(marimba(hz(m)*(2 if m[-1]<'4' else 1),.5),t,.24*g*(1.15 if k%4==0 else .85),.35 if k%2 else -.35,.22)
        if k%2==0: put(kick(),t,.58*g)
        put(bass(low(c)*(2 if k%4==3 else 1),.24),t,(.34 if k%2 else .26)*g,0,.02)
        if clapon and k%4==2: put(clap(),t,.40*g,0,.22)
    for k in range(int(round((t1-t0)/.125))): put(shake(g=1 if k%4==2 else .5),t0+k*.125,.15*g,.45 if k%2 else -.45,.05)
def hit(t,c,g=1): put(boom(),t,.55*g,0,.2); put(kick(),t,.75*g); put(stab(CH[c][1:],.9,5000),t,.62*g,0,.4); put(clap(),t,.34*g,0,.3)
# 1: too much. A beat that gets busier and higher until it cannot go on
hit(0,'Em',.7)
for k,t in enumerate(np.arange(0,4.5,.25)):
    u=t/4.5; put(kick(),t,(.62 if k%2==0 else .16+.34*u)); put(bass(hz('E2')*2**(int(u*4)/12),.2),t,.30,0,.02)
    if k%4==2: put(clap(),t,.34,0,.2)
for k in range(9*4+18): # icons: one little sound each, sooner and sooner
    t=4.45*(k/54)**.72; put(marimba(hz(['E5','G5','B5','E5','A#5','D6','F5','B5'][k%8])*2**(int(t/1.5)/12),.22,1.5),t,.15+.10*t/4.5,np.sin(k*2.3)*.7,.12); put(tick(1500+k*36,.02),t,.10,np.cos(k*1.7)*.7,.08)
for t in (.67,2.0,3.5): hit(t,'Em',.62)
r=T(1.9); put(flt(rng.standard_normal(len(r)),600,7000)*(r/1.9)**2.6*.42,2.6,.52,0,.15); put(glide(1.9,220,1400)*.4,2.6,.13,0,.2)
# stop: one hit, then nothing. A dot is left
put(boom(),4.5,1.0,0,.35); put(kick(),4.5,1.0); put(clap(),4.5,.55,0,.6); put(tap(),5.16,.6,0,.25); put(bloop(300,1.6,.2),5.16,.30,0,.4)
put(whoosh(.62,300,6500,.9),5.38,.46,0,.2)
# 2: the logo
hit(6,'D',1.1); logo(6.0,1.25); put(whoosh(1.2,6500,400,.06),6.0,.30,0,.4)
for i,n in enumerate(['D5','F#5','A5','B5','D6','F#6']): put(marimba(hz(n),.5),6.12+i*.07,.24,(i-2.5)*.2,.35); put(bell(hz(n)*2,1.0),6.12+i*.07,.03,(i-2.5)*.2,.6)
beat(6.5,8,'D',.8)
for t in (7.0,7.32): put(bloop(620,1.25,.07),t,.15,0,.2)
put(whoosh(.5,500,5600,.85),7.55,.36,0,.2)
# 3 to 5: one, two, three
hit(8,'D',.9); beat(8,10,'D')
for i in range(20): put(tick(1700+rng.integers(-250,250),.018),8.95+i*.045,.075,.3,.05)
put(whoosh(.36,600,5200,.8),9.7,.30,0,.2); hit(10,'Bm',.9); beat(10,12,'Bm'); put(whoosh(.62,500,3600,.75),10.62,.26,-.4,.2); put(bloop(420,2.0,.2),11.25,.46,.2,.3); put(bell(hz('F#6'),1.6),11.25,.12,.2,.7); put(marimba(hz('F#5'),.9),11.25,.42,.2,.4)
put(whoosh(.36,600,5200,.8),11.7,.30,0,.2); hit(12,'G',.9); beat(12,14,'G'); put(tap(),13.0,1.0,0,.15); put(boom(),13.0,.42,0,.2); [put(marimba(hz(n),.6),13.06+i*.07,.30,(i-2)*.25,.35) for i,n in enumerate(['G5','B5','D6','G6'])]
# 6: a wrong turn, and back
hit(14,'Em',.8)
for k,t in enumerate(np.arange(14,14.75,.25)): put(kick(),t,.5); put(bass(hz('E2')*2**(-k/12),.24),t,.34)
put(glide(.55,900,260),14.18,.20,.3,.25); put(marimba(hz('D#4'),.45,1.4),14.42,.46,.3,.2); put(marimba(hz('A3'),.6,1.4),14.6,.48,.3,.25)
put(whoosh(.5,500,4200,.8),14.72,.30,0,.2); beat(15,16,'A')
for i,n in enumerate(['A4','C#5','E5','A5','C#6']): put(marimba(hz(n),.6),15.02+i*.085,.30,(i-2)*.25,.35)
hit(15.5,'A',.6); put(bell(hz('E6'),1.4),15.5,.12,.3,.7)
# 7: four things, four hits
for t,c,n,d in ((16,'G','D5',.75),(16.75,'A','E5',1.0),(17.75,'Bm','F#5',.75),(18.5,'A','A5',.5)):
    hit(t,c,1.0); put(whoosh(.16,900,5200,.85),t-.15,.30,0,.1); put(marimba(hz(n),.9),t,.46,.1,.35); put(bell(hz(n)*2,1.2),t,.09,.1,.6)
    for q in np.arange(.25,d,.25): put(stab(CH[c][2:],.24,3600),t+q,.30,0,.25); put(bass(low(c)*2,.22),t+q,.34); put(kick(),t+q,.50 if round(q*4)%2==0 else .28)
    for q in np.arange(0,d,.125): put(shake(g=.9),t+q,.16,.4,.05)
for k in range(5): put(clap(),18.5+k*.1,.10+.06*k,0,.2)
r=T(.9); put(flt(rng.standard_normal(len(r)),600,7500)*(r/.9)**2.4*.42,18.1,.40,0,.15)
# 8: the line
hit(19,'G',1.0); beat(19,20,'G',1.05); hit(20,'A',1.0); beat(20,21,'A',1.05); hit(21,'Bm',.6); beat(21,21.5,'Bm',.9,False); put(whoosh(.5,500,6500,.9),21.02,.42,0,.2)
# 9: home
hit(21.5,'D',1.15); logo(21.5,1.25); beat(22,23.5,'D',.72); hit(23.5,'D',.8); put(pad(CH['D'][:5],2.6,2300,.03,1.9),23.5,.55,0,.4)
for i,n in enumerate(['A4','D5','E5','F#5','A5','D6']): put(marimba(hz(n),.7),23.5+i*.11,.26,(i-2.5)*.2,.35)
for t in (24.4,): put(tick(2100,.03),t-.05,.12,0,.3); put(tick(2700,.03),t+.05,.10,0,.3)
logo(24.75,.7)
ir_t=T(1.6); ir=np.stack([flt(rng.standard_normal(len(ir_t)),280,6800)*np.exp(-ir_t*4) for _ in 'LR'],1); ir[:int(.012*SR)]=0; ir/=np.sqrt((ir**2).sum(0))
rev=np.stack([fftconvolve(wet[:,c],ir[:,c])[:len(wet)] for c in (0,1)],1); w=int(.09*SR); k=np.hanning(w*2); k/=k.sum(); d=np.convolve(on,k,'same')
mix=(dry+rev*.5)*(10**(-12*d/20))[:,None]; mix=np.tanh(flt(mix[:N],28)*1.2)/1.2*.82+V[:N]; mix=np.tanh(mix*1.15)/1.15; mix[-int(.5*SR):]*=np.linspace(1,0,int(.5*SR))[:,None]; mix/=max(1,abs(mix).max()/.95)
import wave
with wave.open(sys.argv[1],'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype('<i2').tobytes())
db=lambda z:20*np.log10(np.sqrt((z**2).mean())+1e-9)
music=((dry+rev*.5)*(10**(-12*d/20))[:,None])[:N]*.82
print('seconds',len(mix)/SR); print('voice above music, per line:',' '.join(f'{db(V[int(t*SR):int((t+b0-a0)*SR)])-db(music[int(t*SR):int((t+b0-a0)*SR)]):.0f}' for a0,b0,t in SAY)); print('loudness each second:',' '.join(f'{db(mix[i*SR:(i+1)*SR]):.0f}' for i in range(26)))
