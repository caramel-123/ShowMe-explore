# The music, sounds and voices of the team video. The instruments and the voice treatment are the ad's own (film/sound.py), so both videos sound alike.
import sys,os; HERE=os.path.dirname(os.path.abspath(__file__)); src=open(os.path.join(HERE,'../film/sound.py')).read()
a='OFF=3.0; LEN=41.0'; assert a in src; exec(src[:src.index('# 1 — nobody')].replace(a,'OFF=0.0; LEN=52.0')); os.environ['FILM']=HERE
SG=20 # how long the Singapore part is; everything after second 15 moves back by that much, as in team.js
# Every spoken line: file, when it starts, how loud, left or right, how much faster. The pitch lines are the real speech, cut by pitch/cut.sh.
SAY=[('meet-team',.40,1.1,0,1),('mel',4.12,1.05,0,1),('bun',6.12,1.05,0,1),('liza',8.12,1.05,0,1),('mei',10.12,1.05,0,1),('together',12.30,1.05,0,1),
 ('singapore',14.85,1.05,0,1),('pitch-gap',19.05,1.0,0,1),('pitch-help',23.10,1.0,0,1),('pitch-aging',27.60,1.0,0,1)]+[(n,t+SG,g,0,1) for n,t,g in [('our-shirt',15.45,1.05),('promise',17.45,1.05),('stickers',20.30,1.05),('yours',22.72,1.05),('booth',25.12,1.05),('showme',27.53,1.1),('step',28.90,1.15),('doing',29.83,1)]]
gone=[q[0] for q in SAY if not os.path.exists(f'{HERE}/voices/{q[0]}.wav')]; SAY=[q for q in SAY if q[0] not in gone]; print('not recorded yet:',gone or 'none')
CH={'D':['D3','A3','D4','F#4','A4','E5'],'Bm':['B2','F#3','B3','D4','F#4','A4'],'G':['G2','D3','G3','B3','D4','A4'],'A':['A2','E3','A3','C#4','E4','B4'],'Em':['E3','B3','E4','G4','B4','D5'],'F#':['F#2','D3','F#3','A3','D4','A4']}
def hop(t0,t1,n,p=.2,g=1): put(whoosh(t1-t0+.06,900,2600,.7),t0,.07*g,p,.2); put(marimba(hz(n),.8),t1,.42*g,p,.35); put(bell(hz(n)*2,1.2),t1,.05*g,p,.6)
def grow(t): put(whoosh(.62,300,5200,.72),t-.44,.30,0,.25); put(boom(),t,.40,0,.12)           # the dot becomes the next scene
bars=[(0,'D'),(2,'G'),(4,'D'),(6,'Bm'),(8,'G'),(10,'A'),(12,'D'),(14,'A'),(15,'D'),(17,'G'),(19,'Bm'),(21,'G'),(23,'D'),(25,'A'),(27.5,'G'),(29.5,'D'),(31.5,'Em'),(33.5,'A')]+[(t+SG,c) for t,c in [(15,'G'),(17,'Bm'),(18.5,'A'),(20,'D'),(22,'G'),(24,'A'),(25,'G'),(26,'A')]]; arp=[0,2,4,3,5,3,4,2]; END=27+SG
TALK=(18.9,33.4); calm=lambda t:TALK[0]<=t<TALK[1]          # while she speaks on the stage: soft chords, no drums
for i,(t0,c) in enumerate(bars):
    d=(bars[i+1][0] if i+1<len(bars) else END)-t0; n=CH[c]; put(pad(n[1:5],d+.3,1000 if t0<4 else 1700),t0-.02 if t0 else 0,.40,0,.28,duckd)
    for k in range(int(d/.25)):
        t=t0+k*.25; m=n[arp[k%8]]
        if t>=2.5 and not (calm(t) and k%2): put(marimba(hz(m)*(2 if m[-1]<'4' else 1),.5),t,(.11 if calm(t) else .20)*(1.15 if k%4==0 else .85),.35 if k%2 else -.35,.22)
    for k in range(int(d/.5)):
        t=t0+k*.5; r=hz(n[0]); r=r/2 if r>70 else r
        if t>=4 and not (calm(t) and k%2): put(bass(r*(2 if k%4==3 else 1),.40),t+(.25 if k%2 else 0),.17 if calm(t) else .29,0,.02)
    if t0>=4 and not calm(t0): put(stab(n[1:],.6,4200),t0,.40,0,.3)
kicks=np.concatenate([np.arange(2.5,4,.5),np.arange(4,END-.01,.5)]); kicks=kicks[~((kicks>=TALK[0])&(kicks<TALK[1]))]
for t in kicks: put(kick(),t,.44 if t>=4 else .26)
for t in np.arange(4.5,END,1):
  if not calm(t): put(snap(),t,.40,.12,.28); put(clap(),t,.22,0,.2)
for k,t in enumerate(np.arange(4,END,.125)):
  if not calm(t): put(shake(g=1 if k%4==2 else .5),t,.13,.45 if k%2 else -.45,.05)
# the photo: the dot goes from face to face
put(whoosh(.45,2600,500,.8),.08,.16,0,.2)
for (a,b),n,p in zip([(.12,.5),(.70,1),(1.2,1.5),(1.7,2),(2.16,2.5)],['D5','E5','F#5','A5','D6'],(-.3,-.3,.1,.35,.4)): hop(a,b,n,p)
for t in (4,6,8,10,12,15,15+SG,20+SG,25+SG): grow(t)
for t in (19,23,27.5): put(whoosh(.62,300,5200,.72),t-.44,.17,0,.25)       # softer: somebody is about to speak
# one name each
for k,t in enumerate((4,6,8,10)): put(whoosh(.4,400,2200,.4),t,.16,.3,.2); put(bloop(300,1.4,.1),t+.2,.18,-.3,.12); put(marimba(hz(['D5','F#5','G5','A5'][k]),.8),t+.5,.44,-.1,.35); put(tap(),t+.5,.40,-.1,.1); put(bell(hz(['D6','F#6','G6','A6'][k]),1.3),t+.5,.05,-.1,.6)
for i in range(4): put(bloop([330,390,440,520][i],1.5),12.06+i*.125,.34,(i-1.5)*.35,.15)            # all four pop up
put(marimba(hz('D6'),.8),13,.40,.4,.35); put(tap(),13,.35,.4,.1); logo(14,.5)
# on the stage in Singapore: the words, the dot under the last one, and the people who clap (that is the real room)
def wav(n): import subprocess; return np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f'{HERE}/voices/{n}.wav','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,'<f4').astype(float)
put(marimba(hz('F#5'),.7),17,.26,0,.3); put(tap(),17,.30,0,.1); put(marimba(hz('A5'),.7),18.45,.34,.2,.3)
for t,n in ((22.39,'F#5'),(26.78,'A5'),(32.52,'D5'),(33.12,'D6')): put(marimba(hz(n),.7),t,.20,.2,.35)
cl=wav('applause'); cl=cl/np.sqrt((cl**2).mean())*.12; w=np.stack([cl,np.roll(cl,int(.011*SR))],1); w*=np.minimum(1,np.arange(len(w))/(SR*.03))[:,None]*np.minimum(1,(len(w)-np.arange(len(w)))/(SR*.75))[:,None]; put(w,33.68,1,0,.12)
OFF=float(SG) # from here on the times are the ones of the film without Singapore
# the shirt: cloth in the air
put(whoosh(.8,300,1500,.55),15.0,.34,.3,.2); put(flt(rng.standard_normal(int(SR*.35)),200,1400)*np.exp(-T(.35)*9),15.55,.22,.3,.15); put(marimba(hz('B5'),.7),16,.36,-.2,.3); put(whoosh(.85,350,2600,.55),17.1,.36,.3,.2); hop(17.36,17.75,'D6',-.2)
# the stickers: one on every beat
for k,(t,g) in enumerate([(.25,1),(.5,1),(.75,1),(1,1),(1.25,1),(1.5,1),(1.75,1),(2,1),(2.25,1),(2.5,1),(2.75,1),(3,1),(3.125,.6),(3.25,.6),(3.375,.6),(3.5,.8)]):
    p=[0,-.5,.5,-.7,.7,-.4,0,.5,-.8,-.4,.8,.2,-.2,.2,.5,-.8][k]; put(tap(),20+t,.42*g,p,.12); put(flt(rng.standard_normal(int(SR*.05)),1800,8000)*np.exp(-T(.05)*70),20+t,.22*g,p,.1); put(marimba(hz(['D5','E5','F#5','A5'][k%4]),.4),20+t,.13*g,p,.25)
put(marimba(hz('A5'),.7),20.5,.30,0,.3); hop(22.66,23,'F#5',.2)
# come and say hi, then the logo
put(marimba(hz('A5'),.7),25.5,.36,.2,.3); put(tap(),25.5,.35,.2,.1)
for k,g in enumerate((.10,.14,.18,.24)): put(clap(),26.5+k*.125,g*.8,0,.2)
put(whoosh(.55,900,5200,.85),26.95,.16,0,.3); put(kick(),27.5,.6); put(boom(),27.5,.5,0,.15); logo(27.5,1.1); put(stab(CH['D'][1:],1.4,4600),27.5,.5,0,.45); put(pad(CH['D'][:5],4.3,2000,.05,2.8),27.5,.5,0,.35)
for q in range(9): put(tick(3300+q*90,.05),27.1+q*.06,.045,np.sin(q*1.5)*.6,.5)
for i,n in enumerate(['A4','D5','E5','F#5','A5']): put(marimba(hz(n),.7),28.92+i*.11,.20,(i-2)*.2,.35)
for k in range(6): m=CH['D'][arp[k%8]]; put(marimba(hz(m)*(2 if m[-1]<'4' else 1),.5),29.5+k*.25,.10,.35 if k%2 else -.35,.3)
put(tick(2100,.03),30.83,.10,0,.2); put(tick(2700,.03),30.93,.08,0,.2); logo(31,.8)
tail=src[src.index('# rooms, breathing'):]; a="kt=np.concatenate([np.arange(8.5,21,.5),np.arange(23.5,28.5,.5),[32.5,34]])"; assert a in tail; exec(tail.replace(a,"OFF=0.0; kt=np.concatenate([kicks,[27.5+SG]])"))
