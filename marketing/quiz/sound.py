# The sound of one quiz video: the recorded voice, and music made with the instruments of the ad (../film/sound.py), 120 beats a minute.
# python3 sound.py plans/01-first-photo.json out.wav
import sys,os,json,subprocess; HERE=os.path.dirname(os.path.abspath(__file__)); P=json.load(open(sys.argv[1])); OUT=sys.argv[2]; PT=P['T']; DUR=PT['dur']
src=open(HERE+'/../film/sound.py').read(); a='OFF=3.0; LEN=41.0'; assert a in src; exec(src[:src.index('# Every spoken line')].replace(a,f'OFF=0.0; LEN={DUR}'))
V=np.zeros((N+SR*4,2)); on=np.zeros(N+SR*4); lib={}
def rec(f):
    if f in lib: return lib[f]
    x=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f'{HERE}/{f}','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,'<f4').astype(float)
    x=flt(x,90); x=x+.35*flt(x,3200)-.12*flt(x,180,420); e=np.sqrt(np.convolve(x**2,np.ones(960)/960,'same')); x=x*(np.maximum(e,.02*e.max())/e.max())**-.36
    b=flt(x,300,4000); e=np.sqrt(np.convolve(b**2,np.ones(960)/960,'same')); x=x*.25/np.sqrt((b[e>.18*e.max()]**2).mean()); lib[f]=np.tanh(x*1.4)/1.4; return lib[f]
for f,a0,a1,t in P['say']:
    y=rec(f)[int(a0*SR):int(a1*SR)].copy(); m=min(1400,len(y)//3); y[:240]*=np.linspace(0,1,240); y[-m:]*=np.linspace(1,0,m); i=int(t*SR); s=np.stack([y,y],1)[:len(V)-i]; V[i:i+len(s)]+=s; on[max(0,i-2600):i+len(s)]=1; wet[i:i+len(s)]+=s*(.3 if abs(t-PT['R'])<.05 else .09)
CH={'D':['D3','A3','D4','F#4','A4','E5'],'Bm':['B2','F#3','B3','D4','F#4','A4'],'G':['G2','D3','G3','B3','D4','A4'],'A':['A2','E3','A3','C#4','E4','B4'],'Em':['E3','B3','E4','G4','B4','D5'],'F#m':['F#2','C#3','F#3','A3','C#4','E4']}
SONG=[['D','Bm','G','A'],['G','D','Em','A'],['Bm','G','D','A'],['D','F#m','G','Em'],['Em','G','D','A']][P['n']%5]; ARP=[[0,2,4,3,5,3,4,2],[0,3,2,4,5,4,2,3],[5,3,4,2,3,0,2,4]][P['n']%3]; quiet=not P['voice']
def low(c): r=hz(CH[c][0]); return r/2 if r>70 else r
def beat(t0,t1,c,g=1,clapon=True):
    n=CH[c]; put(pad(n[1:5],t1-t0+.25,1700,.02,.25),t0-.01 if t0>.01 else 0,.36*g,0,.28)
    for k in range(int(round((t1-t0)/.25))):
        t=t0+k*.25; m=n[ARP[k%8]]; put(marimba(hz(m)*(2 if m[-1]<'4' else 1),.5),t,(.33 if quiet else .24)*g*(1.15 if k%4==0 else .85),.35 if k%2 else -.35,.22)
        if k%2==0: put(kick(),t,.58*g)
        put(bass(low(c)*(2 if k%4==3 else 1),.24),t,(.34 if k%2 else .26)*g,0,.02)
        if clapon and k%4==2: put(clap(),t,.40*g,0,.22)
    for k in range(int(round((t1-t0)/.125))): put(shake(g=1 if k%4==2 else .5),t0+k*.125,.15*g,.45 if k%2 else -.45,.05)
def hit(t,c,g=1): put(boom(),t,.55*g,0,.2); put(kick(),t,.75*g); put(stab(CH[c][1:],.9,5000),t,.62*g,0,.4); put(clap(),t,.34*g,0,.3)
def play(t0,t1,g,k=0):
    t=t0
    while t<t1-.01: e=min(t1,t+2-((t-t0)%2)); beat(t,e,SONG[k%4],g); t=e; k+=1
c,R,E=PT['c'],PT['R'],PT['E']
hit(0,SONG[0],.7); play(0,c-.25,.92)
put(whoosh(.45,500,4200,.7),PT['a'][0][0]-.45,.26,0,.2)
for i,(s,_) in enumerate(PT['a']): put(whoosh(.2,700,4800,.85),s-.2,.22,.3,.15); put(tap(),s,.5,0,.2); put(marimba(hz(['A4','D5','F#5'][i]),.7),s,.34,(i-1)*.3,.35)
if quiet: # the words land on little notes when nobody speaks them
    for i in range(len(' '.join(P['q']).split())): put(marimba(hz(['D5','E5','F#5','A5','B5'][(i*2)%5]),.35),PT['q'][0]+.1+(PT['q'][1]-PT['q'][0]-.1)*i/len(' '.join(P['q']).split()),.26,np.sin(i*2)*.5,.25)
    for i in range(len(P['fact'])): put(marimba(hz(['F#5','A5'][i%2]),.8),PT['fact'][0]+i*(PT['fact'][1]-PT['fact'][0])*.46,.34,0,.4); put(bloop(520,1.5,.12),PT['fact'][0]+i*(PT['fact'][1]-PT['fact'][0])*.46,.16,0,.3)
# three, two, one
for k in range(3): t=c+k*.5; put(kick(),t,.7); put(marimba(hz(['D4','E4','F#4'][k]),.6,1.5),t,.55,0,.3); put(tick(1900+k*300,.03),t,.30,0,.2); put(tick(1500+k*300,.03),t+.25,.20,0,.2); put(bass(hz('A2')*2**(k/12),.3),t,.30)
r=T(1.45); put(flt(rng.standard_normal(len(r)),600,7000)*(r/1.45)**2.6*.42,c,.42,0,.15); put(glide(1.45,260,1300)*.4,c,.12,0,.2)
for k in range(int(round((R-c+.25)/.25))): put(bloop(430+40*(k%3),1.35,.09),c-.25+k*.25+.18,.13,.2,.2)
# the answer
hit(R,'D',1.1); put(tap(),R,.8,0,.2); put(bell(hz('F#6'),1.8),R,.13,.1,.7)
for i,n in enumerate(['D5','F#5','A5','B5','D6','F#6']): put(marimba(hz(n),.6),R+.04+i*.07,.32,(i-2.5)*.2,.35)
play(R+.5,E-.5,.85,1); put(whoosh(.55,500,5600,.85),E-.42,.40,0,.2)
# home
hit(E,'D',1.05); logo(E,1.2); beat(E+.5,E+2,'G',.7); beat(E+1.5,E+2.5,'A',.55,False); hit(E+2.5,'D',.7); put(pad(CH['D'][:5],.75,2300,.03,.6),E+2.5,.5,0,.4); logo(E+2.5,.6)
ir_t=T(1.6); ir=np.stack([flt(rng.standard_normal(len(ir_t)),280,6800)*np.exp(-ir_t*4) for _ in 'LR'],1); ir[:int(.012*SR)]=0; ir/=np.sqrt((ir**2).sum(0))
rev=np.stack([fftconvolve(wet[:,i],ir[:,i])[:len(wet)] for i in (0,1)],1); w=int(.09*SR); k=np.hanning(w*2); k/=k.sum(); d=np.convolve(on,k,'same')
mus=(dry+rev*.5)*(10**(-12*d/20))[:,None]; mix=np.tanh(flt(mus[:N],28)*1.2)/1.2*.82+V[:N]; mix=np.tanh(mix*1.15)/1.15; mix[-int(.4*SR):]*=np.linspace(1,0,int(.4*SR))[:,None]; mix/=max(1,abs(mix).max()/.95)
import wave
with wave.open(OUT,'wb') as z: z.setnchannels(2); z.setsampwidth(2); z.setframerate(SR); z.writeframes((mix*32767).astype('<i2').tobytes())
db=lambda z:20*np.log10(np.sqrt((z**2).mean())+1e-9); m=mus[:N]*.82
print(P['id'],round(len(mix)/SR,2),'s | voice above music:',' '.join(f'{db(V[int(t*SR):int((t+b-a0)*SR)])-db(m[int(t*SR):int((t+b-a0)*SR)]):.0f}' for f,a0,b,t in P['say']))
