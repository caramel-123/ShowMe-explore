# The sound of the story: the voices (ElevenLabs, voices/takes), the breaths on the beat, and a beat made with the instruments of the ad (../film/sound.py).
import sys,os,json; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); src=open(os.path.join(HERE,'../film/sound.py')).read()
from times import *
a='OFF=3.0; LEN=41.0'; assert a in src; exec(src[:src.index('# Every spoken line')].replace(a,f'OFF=0.0; LEN={END}'))
import subprocess
_put=put
def put(x,t,*a,**k): _put(x,at(t),*a,**k)                     # every time in this file is scene time; at() turns it into finished time
def load(n,sp=1,a=0,b=99): return np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f'{HERE}/voices/takes/{n}.mp3','-af',f'atrim={a}:{b},asetpts=PTS-STARTPTS,atempo={sp}','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,'<f4').astype(float)
V=np.zeros((N+SR*4,2)); on=np.zeros(N+SR*4); lips={k:np.zeros(int(SR*(LAST+4))) for k in('mother','son')}   # on the scene clock
def clean(x,level):
    x=flt(x,90); x=x+.35*flt(x,3200)-.12*flt(x,180,420); e=np.sqrt(np.convolve(x**2,np.ones(960)/960,'same')); x=x*(np.maximum(e,.02*e.max())/e.max())**-.42
    b=flt(x,300,4000); e=np.sqrt(np.convolve(b**2,np.ones(960)/960,'same')); x=x*level/np.sqrt((b[e>.18*e.max()]**2).mean()); x=np.tanh(x*1.4)/1.4; x[:240]*=np.linspace(0,1,240); x[-720:]*=np.linspace(1,0,720); return x
out={}
for n,rec,a0,a1,t,sp,who,words in LINES:
    x=clean(load(rec,sp,a0,a1),.27 if who=='son' else .23 if n=='son3' else .21); call=n in('call1','help','call2','adjust','son1','son2','son3')
    if call: x=.72*x+.5*flt(x,420,3300)                                             # a little like a phone
    j=int(t*SR); i=int(at(t)*SR); V[i:i+len(x)]+=np.stack([x,x],1)*1.0; on[max(0,i-3000):i+len(x)]=1; e=np.sqrt(np.convolve(x**2,np.ones(1600)/1600,'same')); lips[who][j:j+len(x)]=np.maximum(lips[who][j:j+len(x)],e/e.max()); out[n]=(round(i/SR,3),round((i+len(x))/SR,3))
    wet[i:i+len(x)]+=np.stack([x,x],1)*(.05 if call else .42 if n in('train','alone') else .30 if who=='son' else .10)
def huss(t,k,g=1):
    a0,a1=HUSS[k%len(HUSS)]; x=clean(load('mom-huss',1.12,a0,a1),.17); x=x[:int(.40*SR)]; x[-1500:]*=np.linspace(1,0,1500); i,j=int(at(t)*SR),int(t*SR); V[i:i+len(x)]+=np.stack([x,x],1)*g; wet[i:i+len(x)]+=np.stack([x,x],1)*.22*g; e=np.sqrt(np.convolve(x**2,np.ones(1600)/1600,'same')); lips['mother'][j:j+len(x)]=e/e.max()
def cow(f,d=.30): t=T(d); s=np.sign(np.sin(2*np.pi*f*t))+np.sign(np.sin(2*np.pi*f*1.48*t)); return att(flt(s,500,5200)*np.exp(-t*11)*.4,.002)
def sub(f0,f1,d): t=T(d); f=f0*(f1/f0)**np.minimum(1,t/(d*.5)); return att(np.tanh(2.2*np.sin(2*np.pi*np.cumsum(f)/SR))*np.exp(-t*2.6)*np.minimum(1,(d-t)/.03),.003)
def ringing(t,g=1):                                         # a phone that rings
    for k in range(2):
        d=.20; q=T(d); put(att(np.sin(2*np.pi*(880 if k==0 else 1108)*q)*(1+.6*np.sign(np.sin(2*np.pi*22*q)))*np.minimum(1,(d-q)/.02),.004),t+k*.21,.07*g,0,.25)
# two breaths before anything is said
for k,t in enumerate(COLD): huss(t,k,1.1); put(kick(),t,.75); put(sub(62,46,.40),t,.40); put(clap(),t,.30,0,.2); put(cow(hz(['D5','F5'][k])),t,.20,.1,.2)
# the town: a beat under every word, like a story told fast
put(boom(),.98,.45,0,.2); put(pad(['D3','A3','F4'],2.6,900,.05,.2),.98,.34,0,.3)
def run(t0,t1,root,g=1):
    for i,t in enumerate(np.arange(t0,t1,STEP/2)):
        put(kick() if i%2==0 else shake(),t,(.50 if i%2==0 else .20)*g,0 if i%2==0 else .3); put(bass(hz(root),.18),t,.16*g)
        if i%4==2: put(clap(),t,.22*g,0,.15)
run(1.00,3.50,'D2'); [put(marimba(hz(n),.3),1.00+STEP/2*k,.05,(k%3-1)*.4,.3) for k,n in enumerate(['D5','F5','A5','F5','D5','F5','A5','D6','A5','F5','D5','F5'])]
put(whoosh(.26,500,5200,.8),3.30,.34,0,.2); put(boom(),4.07,.60,0,.25); put(tap(),4.62,.55,0,.1); put(boom(),4.62,.45,0,.25); put(pad(['D2','A2','C#3'],.95,380,.02,.2),4.07,.50,0,.4)
# every single day: three hits, three cuts
run(22.0,22.85,'D2'); ringing(22.02,.6); put(whoosh(.20,700,5200,.7),22.72,.30,0,.2)
for t,n,c in zip(DAYS,('F2','G2','A2'),('F4','G4','A4')): put(kick(),t,.95); put(clap(),t,.50,0,.3); put(bass(hz(n),.34),t,.30); put(stab([n.replace('2','3'),c],.35,2900),t,.34,0,.25); put(whoosh(.14,5200,700,.2),t,.26,0,.2)
for k in range(12): put(tick(2300 if k%2 else 1800,.02),22.90+k*.12,.09,.4 if k%2 else -.4,.1)
# the calls: every one comes sooner, and the notes go up
ringing(5.16,.8); ringing(6.70,.7)
for i,t in enumerate(np.arange(5.26,10.4,.42)): put(tick(1500,.03),t,.06+.008*i,.3 if i%2 else -.3,.15); put(bass(hz('D2')*(1 if t<7.2 else 2**(3/12) if t<9 else 2**(5/12)),.30),t,.12+.012*i,0,.03)
for t,n in zip(SONS,('F4','G#4','B4')): put(stab(['D3',n],.35,2600),t,.30,0,.25); put(tap(),t,.45,0,.1)
r=T(1.55); put(flt(rng.standard_normal(len(r)),700,5000)*(r/1.55)**3*.35,8.95,.40,0,.2); put(glide(1.5,180,900)*.4,9.0,.10,0,.3)
# he shouts
for t in (10.60,11.20): put(boom(),t,.80,0,.2); put(kick(),t,.8); put(clap(),t,.40,0,.4)
put(whoosh(.45,3800,500,.12),11.62,.36,0,.4)
for t in (12.36,12.70): put(tick(1900,.03),t,.10,0,.4)      # she blinks
# alone
put(boom(),12.98,.75,0,.4); put(pad(['D2','A2','F3'],1.6,420,.05,.1),12.98,.55,0,.4); put(kick(),13.12,.8); put(boom(),13.82,.8,0,.4); put(clap(),13.82,.35,0,.5)
r=T(.62); put(flt(rng.standard_normal(len(r)),400,6500)*(r/.62)**2.5*.5,13.93,.40,0,.15)
# the training: one breath, one beat
mel=['D5','F5','D5','G5','G#5','A5']
for k,t in enumerate(HARD):
    huss(t,k+1,1.15); put(kick(),t,1.0); put(sub([73.4,58.3,49][k//2],[73.4,58.3,49][k//2]*.8,.41),t,.62); put(clap(),t,.55,0,.22); put(cow(hz(mel[k])),t,.32,.1,.2)
    for q,g in ((.5,.55),(.75,.7)): put(kick(),t+STEP*q,g*.75)
    put(cow(hz(mel[(k+2)%6])),t+STEP*.5,.20,-.2,.2); put(cow(hz(mel[(k+4)%6])),t+STEP*.75,.14,.3,.2)
    for q in range(4): put(shake(),t+STEP*q/4,.22,.4 if q%2 else -.4,.05)
put(whoosh(.34,4200,300,.12),17.44,.30,0,.3)
# the dot arrives, and the film of the team starts
put(pad(['D3','A3','D4','F#4'],2.7,1300,.25,.5),17.48,.30,0,.4)
for i,n in enumerate(['D5','A5','F#5','D6','A5','F#6']): put(bell(hz(n),1.6),17.66+i*.21,.045,(i%3-1)*.5,.6); put(marimba(hz(n),.6),17.66+i*.21,.07,(i%3-1)*.5,.4)
logo(19.02,.8)
ir_t=T(1.6); ir=np.stack([flt(rng.standard_normal(len(ir_t)),280,6800)*np.exp(-ir_t*4) for _ in 'LR'],1); ir[:int(.012*SR)]=0; ir/=np.sqrt((ir**2).sum(0))
rev=np.stack([fftconvolve(wet[:,c],ir[:,c])[:len(wet)] for c in (0,1)],1); w=int(.10*SR); k=np.hanning(w*2); k/=k.sum(); d=np.convolve(on,k,'same')
mix=(dry+rev*.5)*(10**(-8*d/20))[:,None]; mix=np.tanh(flt(mix[:N],28)*1.2)/1.2*.85+V[:N]; mix=np.tanh(mix*1.15)/1.15; mix[-int(.12*SR):]*=np.linspace(1,0,int(.12*SR))[:,None]; mix/=max(1,abs(mix).max()/.95)
import wave
with wave.open(sys.argv[1],'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype('<i2').tobytes())
h=SR//FPS; json.dump({'lips':{k:[round(float(v[i*h:(i+1)*h].mean()),3) for i in range(f(LAST))] for k,v in lips.items()},'said':out},open(sys.argv[2],'w'))
print('seconds',len(mix)/SR,'peak',abs(mix).max().round(2)); [print(f'{k:10s}{a:6.2f} to {b:6.2f}') for k,(a,b) in out.items()]
print(' '.join(f'{20*np.log10(np.sqrt((mix[int(a*SR):int((a+1)*SR)]**2).mean())+1e-9):.0f}' for a in range(int(END))))
