# The sound of the logo clip: the same instruments as the film, only the logo part. 7 seconds.
import os; src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'sound.py')).read()
exec(src[:src.index('# 1 — nobody')].replace('OFF=3.0; LEN=41.0','OFF=0.0; LEN=7.2'))
put(whoosh(.8,2400,320,.9),0,.30,0,.2); put(boom(),.75,.62,0,.14); put(kick(),.75,.5); put(whoosh(1.4,700,7000,.12),.75,.13,0,.4)
for q in range(11): put(tick(3200+q*90,.05),.79+q*.055*(1+q*.075),.055*(1-q/14),np.sin(q*1.5)*.6,.5)
put(bell(hz('F#5')),.77,.10,0,.6); put(marimba(hz('D4'),1.2),.75,.34,0,.4)
for t,f in [(2.35,1150),(2.83,1500),(3.35,1300),(4.09,1700)]: put(bloop(f*.5,1.25,.07),t,.15,0,.25)
for t in (3.11,4.80): put(tick(2100,.03),t-.05,.12,0,.2); put(tick(2700,.03),t+.05,.10,0,.2)
for i in range(6): put(marimba(hz(['D4','F#4','A4','B4','D5','F#5'][i]),.5),3.49+i*.05,.17,(i-2.5)*.16,.3)
logo(3.75,1.15); put(pad(['D3','A3','D4','F#4','A4'],2.6,1900,.25,1.6),3.70,.46,0,.4)
SAY=[('showme',3.42,1.1,0,1),('step',4.28,1.15,0,1),('doing',5.20,1,0,1)]
exec(src[src.index('# rooms, breathing'):].replace("np.concatenate([np.arange(8.5,21,.5),np.arange(23.5,28.5,.5),[32.5,34]])","[.75]").replace("range(0,int(LEN)-1,2)","range(0,6,2)"))
