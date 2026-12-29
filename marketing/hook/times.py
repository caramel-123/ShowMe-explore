# The clock of the story. Every scene has its own clock times; CUTS says in which order they play. at(t) = when a scene time is seen in the finished story.
FPS=30
f=lambda t:int(round(t*FPS))
STEP=.42                                                   # one huss to the next: 143 beats a minute
COLD=[.04,.04+STEP]                                         # two of them before the first word
HARD=[14.95+STEP*k for k in range(6)]
SHOT=dict(cold=(0,.96),town=(.96,3.56),me=(4.06,5.04),daily=(22.0,24.4),call=(5.16,10.56),yell=(10.56,12.14),blink=(12.14,12.90),alone=(12.96,14.56),
 a=(14.90,14.95+STEP*2-.05),b=(14.95+STEP*2-.05,14.95+STEP*4-.05),c=(14.95+STEP*4-.05,17.50),dot=(17.50,20.0))
CUTS=list(SHOT)                                            # the order above is the order on screen
BEGIN={}; n=0
for k in CUTS: BEGIN[k]=n; n+=f(SHOT[k][1])-f(SHOT[k][0])
FRAMES=n; END=n/FPS; LAST=25.0
def where(i): k=[k for k in CUTS if BEGIN[k]<=i][-1]; return k,i-BEGIN[k]+f(SHOT[k][0])      # finished picture i -> scene, picture number on the scene clock
def at(t): k=next(k for k in CUTS if SHOT[k][0]-1e-6<=t<SHOT[k][1]-1e-6); return BEGIN[k]/FPS+t-f(SHOT[k][0])/FPS
SONS=(8.44,8.92,9.46)                                      # Son! Son?! SOOOON!!
DAYS=(22.92,23.42,23.90)                                    # every, single, day
# name, recording, from, to, when it starts (scene clock), faster, who, words on screen: (from which moment of the recording, words, size)   *yellow*
LINES=[
 ('town','strong-story',.02,1.00,1.00,1.25,'mother',[(.02,'In this town,',128)]),
 ('everybody','strong-story',1.12,3.33,1.76,1.27,'mother',[(1.12,'*EVERYBODY*',140),(1.90,'knows how to use',98),(2.66,'their *phone!*',124)]),
 ('except','strong-story',3.38,4.44,4.08,1.13,'mother',[(3.38,'Except',130),(3.86,'Except *ME!*',150)]),
 ('icall','strong-story',4.74,5.84,22.02,1.26,'mother',[(4.74,'So I call',150),(5.32,'*my son.*',165)]),
 ('every','strong-story',6.04,6.66,22.92,1.22,'mother',[(6.04,'*EVERY.*',170)]),
 ('single','strong-story',6.84,7.42,23.42,1.22,'mother',[(6.84,'*SINGLE.*',180)]),
 ('day','strong-story',7.52,8.04,23.90,1.08,'mother',[(7.52,'*DAY!*',230)]),
 ('call1','strong-calls',.22,.76,5.20,1.18,'mother',[(.22,'*Son!*',150)]),
 ('help','strong-calls',.86,2.36,5.66,1.24,'mother',[(.86,'can you|*help me*',96),(1.50,'*with this?!*',116)]),
 ('call2','strong-calls',2.62,3.12,6.88,1.18,'mother',[(2.62,'*Son!*',150)]),
 ('adjust','strong-calls',3.18,4.58,7.30,1.24,'mother',[(3.18,'can you|*adjust*',96),(4.06,'*this?!*',130)]),
 ('son1','strong-calls',4.78,5.44,8.44,1.35,'mother',[(4.78,'*Son!*',160)]),
 ('son2','strong-calls',5.82,6.52,8.92,1.35,'mother',[(5.82,'*Son?!*',190)]),
 ('son3','strong-calls',6.86,7.92,9.46,1.0,'mother',[(6.86,'*SOOOON!!*',215)]),
 ('ma','son-b',2.95,3.63,10.62,1.0,'son',[]),
 ('again','son-b',3.73,4.62,11.22,1.0,'son',[]),
 ('sonow','strong-story',8.22,8.92,12.20,1.15,'mother',[(8.22,'So now?',150)]),
 ('train','strong-story',9.04,9.92,13.00,1.14,'mother',[(9.04,'*I TRAIN!*',190)]),
 ('alone','strong-story',10.12,10.92,13.80,1.08,'mother',[(10.12,'*ALONE!*',220)]),
 ('then','strong-story',11.20,12.62,17.80,1.26,'mother',[(11.20,'Then somebody|made…',104)]),
 ('showme','strong-story',12.64,13.46,19.04,1.0,'mother',[(12.64,'*Showme!*',190)])]
HUSS=[(1.62,2.30),(2.97,3.42),(4.24,4.70),(5.53,5.97),(6.81,7.25),(8.09,8.53),(9.36,9.82)] # the breaths in mom-huss
