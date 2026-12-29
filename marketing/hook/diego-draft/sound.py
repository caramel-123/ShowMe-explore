# The sound of the story: the voices (ElevenLabs, voices/takes), the breaths on the beat, and a beat made with the instruments of the ad (../film/sound.py).
import sys,os,json; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); src=open(os.path.join(HERE,'../film/sound.py')).read()
from times import *
a='OFF=3.0; LEN=41.0'; assert a in src; exec(src[:src.index('# Every spoken line')].replace(a,f'OFF=0.0; LEN={END}'))
import subprocess
_put=put
def put(x,t,*a,**k): _put(x,at(t),*a,**k)
def load(n,sp=1,a=0,b=99): return np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f'{HERE}/voices/takes/{n}.mp3','-af',f'atrim={a}:{b},asetpts=PTS-STARTPTS,atempo={sp}','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,'<f4').astype(float)
V=np.zeros((N+SR*4,2)); on=np.zeros(N+SR*4); lips={'mother':np.zeros(N+SR*4),'son':np.zeros(N+SR*4)}
def clean(x,level):
    x=flt(x,90); x=x+.35*flt(x,3200)-.12*flt(x,180,420); e=np.sqrt(np.convolve(x**2,np.ones(960)/960,'same')); x=x*(np.maximum(e,.02*e.max())/e.max())**-.25
    b=flt(x,300,4000); e=np.sqrt(np.convolve(b**2,np.ones(960)/960,'same')); x=x*level/np.sqrt((b[e>.18*e.max()]**2).mean()); x=np.tanh(x*1.4)/1.4; x[:240]*=np.linspace(0,1,240); x[-720:]*=np.linspace(1,0,720); return x
out={}
for n,rec,a0,a1,t,sp,who,words in LINES:
    big=n in('diego1','diego2'); x=clean(load(rec,sp,a0,a1),.30 if big else .15 if n=='ma0' else .24 if who=='son' else .15); call=n in('call1','help','call2','adjust','son1','son2')
    if call: x=.72*x+.5*flt(x,420,3300)                                             # a little like a phone
    T0=t; t=at(t); i=int(t*SR); V[i:i+len(x)]+=np.stack([x,x],1)*1.0; on[max(0,i-3000):i+len(x)]=1; e=np.sqrt(np.convolve(x**2,np.ones(1600)/1600,'same')); lips[who][i:i+len(x)]=np.maximum(lips[who][i:i+len(x)],e/e.max()); out[n]=(t,round(t+len(x)/SR,3))
    wet[i:i+len(x)]+=np.stack([x,x],1)*(.45 if big else .05 if call else .5 if n in('train','alone') else .30 if who=='son' else .16)
def huss(t,k,g=1):
    a0,a1=HUSS[k%len(HUSS)]; x=clean(load('mom-huss',1.12,a0,a1),.17); x=x[:int(.40*SR)]; x[-1500:]*=np.linspace(1,0,1500); i=int(at(t)*SR); V[i:i+len(x)]+=np.stack([x,x],1)*g; wet[i:i+len(x)]+=np.stack([x,x],1)*.22*g; e=np.sqrt(np.convolve(x**2,np.ones(1600)/1600,'same')); lips['mother'][i:i+len(x)]=e/e.max()
def cow(f,d=.30): t=T(d); s=np.sign(np.sin(2*np.pi*f*t))+np.sign(np.sin(2*np.pi*f*1.48*t)); return att(flt(s,500,5200)*np.exp(-t*11)*.4,.002)
def sub(f0,f1,d): t=T(d); f=f0*(f1/f0)**np.minimum(1,t/(d*.5)); return att(np.tanh(2.2*np.sin(2*np.pi*np.cumsum(f)/SR))*np.exp(-t*2.6)*np.minimum(1,(d-t)/.03),.003)
def ringing(t,g=1):                                         # a phone that rings
    for k in range(2):
        d=.20; q=T(d); put(att(np.sin(2*np.pi*(880 if k==0 else 1108)*q)*(1+.6*np.sign(np.sin(2*np.pi*22*q)))*np.minimum(1,(d-q)/.02),.004),t+k*.21,.07*g,0,.25)
# DIEGO! no music, just her voice, a hit, and the whole street that answers
put(boom(),30.0,.9,0,.3); put(kick(),30.0,.8); put(clap(),30.0,.4,0,.4); put(sub(58,40,.9),30.02,.45); put(boom(),30.55,.6,0,.3)
shout=clean(load('diego-b',1.0,.14,1.86),.30)
for d,g,c,p in ((.36,.34,2600,-.6),(.72,.20,1700,.6),(1.08,.11,1100,-.4)): x=flt(shout,350,c); put(x[int(.9*SR):],32.0+d-.2,g,p,.9)               # it comes back from the houses
def alarm(d): t=T(d); return flt(np.sign(np.sin(2*np.pi*np.where((t*5)%1<.5,960,720)*t)),500,3000)*np.minimum(1,t/.03)*np.minimum(1,(d-t)/.10)
put(alarm(.85),32.10,.040,.5,.5)                            # a car alarm goes off
put(whoosh(.55,300,4200,.35),32.0,.40,0,.3)
for k in range(9): put(tap(),32.12+k*.075,.22,(k%5-2)*.4,.3); put(tick(1700+190*(k*7%5),.03),32.15+k*.082,.12,(k%4-1.5)*.5,.3)
put(whoosh(.42,5200,260,.10),33.999+.001,.85,0,.3); put(boom(),34.0,.75,0,.2); put(clap(),34.02,.35,0,.3)
for k in range(8): put(tap(),34.18+k*.047+.01*(k%3),.30-.025*k,(k%5-2)*.35,.2); put(tick(2100-120*k,.03),34.22+k*.05,.10,(k%3-1)*.5,.2)
# the town: low and serious
put(boom(),.98,.45,0,.2); put(pad(['D2','A2','D3','F3'],4.3,420,.3,.5),.98,.60,0,.3); put(pad(['D4','A4'],3.0,2400,.9,.6),1.2,.08,0,.5)
for k in range(8): put(kick(),1.02+k*.42*.98,.16)
for t in (2.10,2.55,3.05,3.45): put(tick(2600,.03),t,.05,.5,.3); put(bloop(700,1.4,.09),t+.08,.05,-.5,.3)
put(whoosh(.30,500,5200,.8),3.80,.30,0,.2); put(boom(),4.08,.55,0,.25); put(pad(['D2','A2','C#3'],1.1,380,.02,.3),4.08,.55,0,.4)
# the calls: every one comes sooner, and the notes go up
ringing(35.0,.7); ringing(5.16); ringing(7.14,.9)
for i,t in enumerate(np.arange(5.26,9.95,.42)): put(tick(1500,.03),t,.06+.008*i,.3 if i%2 else -.3,.15); put(bass(hz('D2')*(1 if t<7.2 else 2**(3/12) if t<9 else 2**(5/12)),.30),t,.12+.012*i,0,.03)
for t,n in ((9.03,'F4'),(9.49,'G#4')): put(stab(['D3',n],.35,2600),t,.30,0,.25); put(tap(),t,.45,0,.1)
r=T(.95); put(flt(rng.standard_normal(len(r)),700,5000)*(r/.95)**3*.35,9.0,.36,0,.2)
# the second DIEGO: the camera falls into her mouth
put(boom(),36.0,.9,0,.3); put(kick(),36.0,.8); put(clap(),36.0,.4,0,.4); put(sub(60,34,1.7),36.0,.5); r=T(1.55); put(flt(rng.standard_normal(len(r)),300,5200)*(r/1.55)**3*.5,36.15,.55,0,.1); put(glide(1.55,160,1300)*.4,36.15,.14,0,.2)
# he shouts
for t in (10.60,11.20): put(boom(),t,.80,0,.2); put(kick(),t,.8); put(clap(),t,.40,0,.4)
put(whoosh(.45,3800,500,.12),11.62,.36,0,.4)
for t in (12.36,12.66): put(tick(1900,.03),t,.10,0,.4)      # she blinks
# alone
put(boom(),12.98,.5,0,.4); put(pad(['D2','A2','F3'],1.95,360,.05,.1),12.98,.60,0,.4)
r=T(.62); put(flt(rng.standard_normal(len(r)),400,6500)*(r/.62)**2.5*.5,14.31,.36,0,.15)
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
mix=(dry+rev*.5)*(10**(-7*d/20))[:,None]; mix=np.tanh(flt(mix[:N],28)*1.2)/1.2*.85+V[:N]; mix=np.tanh(mix*1.15)/1.15; mix[-int(.12*SR):]*=np.linspace(1,0,int(.12*SR))[:,None]; mix/=max(1,abs(mix).max()/.95)
import wave
with wave.open(sys.argv[1],'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype('<i2').tobytes())
h=SR//FPS; json.dump({'lips':{k:[round(float(v[i*h:(i+1)*h].mean()),3) for i in range(FRAMES)] for k,v in lips.items()},'said':out},open(sys.argv[2],'w'))
print('seconds',len(mix)/SR,'peak',abs(mix).max().round(2)); [print(f'{k:10s}{a:6.2f} to {b:6.2f}') for k,(a,b) in out.items()]
print(' '.join(f'{20*np.log10(np.sqrt((mix[int(a*SR):int((a+1)*SR)]**2).mean())+1e-9):.0f}' for a in range(int(END))))
