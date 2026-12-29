# The clock of the story. Every scene has its own clock times; CUTS says in which order they play. at(t) = when a scene time is seen in the finished story.
FPS=30
f=lambda t:int(round(t*FPS))
STEP=.42                                                   # one huss to the next: 143 beats a minute
HARD=[14.95+STEP*k for k in range(6)]
SHOT=dict(shout=(30.0,31.1),street=(32.0,32.95),hit=(34.0,35.4),call=(5.16,9.98),shout2=(36.0,37.74),yell=(10.56,12.14),blink=(12.14,12.96),town=(.96,4.06),me=(4.06,5.16),
 alone=(12.96,14.90),a=(14.90,14.95+STEP*2-.05),b=(14.95+STEP*2-.05,14.95+STEP*4-.05),c=(14.95+STEP*4-.05,17.50),dot=(17.50,20.0))
CUTS=list(SHOT)                                            # the order above is the order on screen
BEGIN={}; n=0
for k in CUTS: BEGIN[k]=n; n+=f(SHOT[k][1])-f(SHOT[k][0])
FRAMES=n; END=n/FPS
def where(i):                                              # finished picture i -> scene, picture number inside the scene clock
    k=[k for k in CUTS if BEGIN[k]<=i][-1]; return k,i-BEGIN[k]+f(SHOT[k][0])
def at(t):
    k=next(k for k in CUTS if SHOT[k][0]-1e-6<=t<SHOT[k][1]-1e-6); return BEGIN[k]/FPS+t-f(SHOT[k][0])/FPS
# name, recording, from, to, when it starts (scene clock), faster, who, words on screen (*yellow*)
LINES=[
 ('diego1','diego-b',.14,1.86,30.0,1.0,'mother','DIEGO'),
 ('ma0','son-b',.70,1.50,34.62,1.0,'son','Ma…'),
 ('call1','mom-calls',.15,.78,5.26,1.12,'mother','Son,'),
 ('help','mom-calls',1.80,3.24,5.84,1.12,'mother','can you *help me*|with this?'),
 ('call2','mom-calls',4.63,5.30,7.28,1.15,'mother','Son,'),
 ('adjust','mom-calls',5.43,6.68,7.88,1.15,'mother','can you *adjust* this?'),
 ('son1','mom-calls',10.97,11.46,9.06,1.0,'mother','*Son.*'),
 ('son2','mom-calls',12.24,12.76,9.52,1.05,'mother','*Son?*'),
 ('diego2','diego-b',3.70,5.62,36.0,1.12,'mother','DIEEEGOOOO!!'),
 ('ma','son-b',2.95,3.63,10.62,1.0,'son','*MA!*'),
 ('again','son-b',3.73,4.62,11.22,1.0,'son','*AGAIN?!*'),
 ('town','mom-story',.08,1.10,1.02,1.08,'mother','In this town,'),
 ('everybody','mom-story',1.39,3.52,2.00,1.10,'mother','everybody knows how|to use their *phone*.'),
 ('except','mom-story',4.58,5.48,4.16,1.0,'mother','Except *me*.'),
 ('train','mom-story',6.46,7.50,13.05,1.05,'mother','So I train.'),
 ('alone','mom-story',8.20,9.05,14.12,1.0,'mother','*Alone.*'),
 ('then','mom-story',10.06,12.14,17.62,1.0,'mother','Then somebody|made *Showme*.')]
HUSS=[(1.62,2.30),(2.97,3.42),(4.24,4.70),(5.53,5.97),(6.81,7.25),(8.09,8.53),(9.36,9.82)] # the breaths in mom-huss
