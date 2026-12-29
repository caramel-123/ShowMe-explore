# The story in 3D. blender -b --factory-startup --python story.py -- <out folder> <shot> [every nth frame] [size in %]
import sys,os,json; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from people3d import *
from times import *
import random
arg=sys.argv[sys.argv.index('--')+1:]; OUT,SH=arg[0],arg[1]; NTH=int(arg[2]) if len(arg)>2 else 1; PCT=int(arg[3]) if len(arg)>3 else 100
LIPS=json.load(open(OUT+'/lips.json'))['lips']; lip=lambda who,t:(lambda q:q[min(len(q)-1,max(0,int(t*FPS)))])(LIPS[who])
S=lambda x:0 if x<=0 else 1 if x>=1 else x*x*(3-2*x)
mix=lambda a,b,k:a+(b-a)*k
def mv(a,b,k): return tuple(mix(x,y,k) for x,y in zip(a,b))
def beat(t,hits,up=.08,hold=.10,down=.17):                 # fast up on the hit, slower down
    p=0
    for h in hits: d=t-h+.03; p=max(p,S(d/up)*(1-S((d-up-hold)/down)))
    return p
def since(t,hits): h=[x for x in hits if x<=t+.001]; return t-h[-1] if h else 9
def wob(t,s=1,a=1): return V((math.sin(t*2.1+s)+.5*math.sin(t*3.7+2*s),0,math.sin(t*1.7+3*s)+.5*math.sin(t*4.3+s)))*.03*a
def jolt(t,hits,a=.12): d=since(t,hits); return V((math.sin(d*95)*a,0,math.cos(d*80)*a))*math.exp(-d*13)
def blink(t,at): return max([S((.09-abs(t-q))/.05) for q in at]+[0])
def halo(at,r,col=O,parts=((1,1),(1.75,.35),(2.6,.16)),parent=None):  # the Showme dot: one bright, two soft
    e=empty('dot',parent,at); L=[]
    for i,(k,a) in enumerate(parts):
        m=bpy.data.materials.new('halo'); m.use_nodes=True; n=m.node_tree; n.nodes.clear(); o=n.nodes.new('ShaderNodeOutputMaterial'); em=n.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value=lin(col); tr=n.nodes.new('ShaderNodeBsdfTransparent'); x=n.nodes.new('ShaderNodeMixShader'); x.inputs[0].default_value=a; n.links.new(tr.outputs[0],x.inputs[1]); n.links.new(em.outputs[0],x.inputs[2]); n.links.new(x.outputs[0],o.inputs[0]); m.surface_render_method='BLENDED'
        d=tube(r*k,.004,m,e,(0,.03*i,0),(rad(90),0,0),n=72); d.visible_shadow=False; L.append((d,x,a))
    return e,L
def drops(n=9):
    m=mat('#FFFFFF',.5,1.0); L=[ball(.05,m,None,(0,0,-9),n=14) for _ in range(n)]; [setattr(o,'visible_shadow',False) for o in L]; return L
def fly(D,t,hits,at,seed=0):
    d=since(t,hits); k=len([x for x in hits if x<=t+.001])
    for i,o in enumerate(D):
        q=random.Random(i*7+k*31+seed); a=q.uniform(-.9,.9); v=q.uniform(2.6,4.6); o.location=(at[0]+math.sin(a)*(.8+v*d),at[1]-q.uniform(0,1)*d*2-.4,at[2]+math.cos(a)*v*d-7*d*d) if d<.42 else (0,0,-9)
def gym(glow=1.0,floor=True):
    s,cam=start(1080,1920,'#FFD9A8',.16*glow+.02,24)
    if floor: box((60,60,.2),mat('#1B1A1D',.55),None,(0,0,-.1),0)
    w=backdrop('#0E0E11','#17120E',13,60,40,14)
    light('AREA',(-1.6,-8,6.2),(0,0,3.2),800*glow,3.2,'#FFF1DA'); light('AREA',(5.5,3.5,5.5),(0,0,3),900*glow,2,O); light('AREA',(-5.5,3.5,5.0),(0,0,3),900*glow,2,'#FFC21A'); return s,cam
def trainer(at=(0,0,0),turn=0): m=Person('mother',Y,LIGHT,GREY,K,O,at,turn); m.band.hide_render=False; return m
def barbell():
    e=empty('bar'); t=tube(.075,3.1,mat('#C9C6BF',.25),e,(0,0,0),(0,rad(90),0)); p=[phone(e,(x*1.64,-.02,0),.95,1.76,glow=.95) for x in (-1,1)]; return e
# ---------------------------------------------------------------- the shots: each gives back what to do for a time
def curls(cams,hits):
    s,cam=gym(); sun,_=halo((0,6,3.6),3.3,O,((1,1),(1.32,.28),(1.68,.12))); m=trainer(); b=barbell(); D=drops()
    def go(t):
        p=beat(t,hits); z=mix(.45,1.42,p); y=mix(-.86,-1.0,p)+(-.18*math.sin(p*math.pi)); m.reach(0,(-.80,y,z),(-.3,.8,-1)); m.reach(1,(.80,y,z),(.3,.8,-1)); b.parent=m.body; b.location=(0,y-.10,z+.02); b.rotation_euler.x=rad(-12*p)
        m.body.rotation_euler.x=rad(mix(4,-7,p)); m.body.location.z=1.45-.05*p; m.neck.rotation_euler=(rad(mix(4,2,p)),0,rad(2.5*math.sin(t*40)*p)); m.face(open=.12+1.1*lip('mother',t),wide=.95,brow=17,squint=.35*p,red=.12*p); fly(D,t,hits,(0,-.5,4.6)); m.bun.location.z=1.86+.06*math.sin(t*38)*p
        k=len([x for x in hits if x<=t+.02])-1; at,to,l,r=cams[max(0,min(len(cams)-1,k))]; d=since(t,hits); q=1-.035*math.exp(-d*9); aim(cam,V(to)+(V(at)-V(to))*q+jolt(t,hits,.07),V(to)+jolt(t,hits,.05),l,r)
    return s,go
def cold(): return curls([((0,-10.8,1.9),(0,0,3.05),44,0),((.9,-6.3,2.6),(.05,0,3.75),44,-5)],COLD)
def a(): return curls([((-4.6,-8.6,1.5),(0,0,3.1),42,4),((0,-5.4,3.2),(0,0,4.05),42,0)],HARD[:2])
def crowd():
    P=[]
    for who,top,sk,hair,legs,x,y,to,sp,sz in [('short',K,MID,DARK,O,-5.6,4.4,1,1.0,1),('grandpa',W,DEEP,GREY,K,5.6,3.4,-1,.8,1),('long',O,LIGHT,DARK,K,-3.3,6.6,1,1.2,1),('kid',Y,MID,DARK,K,3.6,5.6,-1,1.3,.72),('short',W,LIGHT,'#7A4B2A',K,7.8,6.4,-1,1.1,1),('long',K,DEEP,DARK,Y,-8.2,5.4,1,1.15,1)]:
        p=Person(who,top,sk,hair,legs,W if legs==K else K,(x,y,0),to*78,sz); p.reach(0,(-.36,-.95,1.05)); p.reach(1,(.36,-.95,1.05)); f=phone(p.body,(0,-1.12,1.28),.78,1.45); f.rotation_euler=(rad(-20),0,0); p.neck.rotation_euler.x=rad(9); p.face(open=.85,wide=1.05); P.append((p,x,to*sp,random.Random(x).random()))
    return P
def town():
    s,cam=start(1080,1920,'#FFE3B0',.62,24); box((90,90,.2),mat('#38363A',.85),None,(0,0,-.1),0); box((90,30,.36),mat('#F3E4BF',.8),None,(0,23.4,.0),.05); backdrop('#FFB305','#FFD60A',60,220,120,25)
    halo((6.6,55,27.5),6.2,'#FFF3D1',((1,1),(1.4,.35),(1.9,.18)))
    for i in range(5): box((1.0,3.0,.02),mat(W,.8),None,(-4+i*2,-1.4,.01),.004)
    rn=random.Random(5); x=-15
    for i,(w,h,c) in enumerate([(5,9,C),(4.4,12.5,O),(5.2,8,W),(4.2,11,'#FFC83A'),(5,14,C),(4.6,9.5,O),(5,12,W)]):
        x+=w/2; y=11+rn.uniform(0,1.6); box((w-.25,5,h),mat(c,.75),None,(x,y,h/2),.35)
        for r in range(int((h-2.6)/1.75)):
            for q in range(3): box((.72,.1,.98),mat(K if (i+r+q)%4 else '#FFF3D1',.35),None,(x+(q-1)*1.25,y-2.5,3.3+r*1.75),.12,seg=3)
        box((1.2,.12,1.9),mat(K,.5),None,(x,y-2.5,.95),.2); x+=w/2
    for tx in (-6.4,6.9): tube(.16,2.4,mat(DARK,.8),None,(tx,8.0,1.2)); ball(1.35,mat(A,.8),None,(tx,8.0,3.3)); ball(.95,mat(Y,.8),None,(tx+.8,7.8,2.8))
    l=light('SUN',(-6,-9,12),(0,0,0),3.1,1,'#FFF6E3'); l.data.angle=rad(5); light('AREA',(5,-8,5),(0,0,3),240,6,'#FFE1B8')
    P=crowd(); m=Person('mother',Y,LIGHT,GREY,K,O); ph=phone(m.body,(0,-1.02,1.05),.84,1.55); return s,cam,P,m,ph
def walkers(P,t):
    for p,x,v,o in P: p.root.location.x=x+v*(t-1)*1.25; p.walk(o+t*1.25*abs(v)/.95); p.body.rotation_euler.z=rad(4*math.sin((o+t*1.25)*math.tau))
def town1():
    s,cam,P,m,ph=town()
    def go(t):
        walkers(P,t); k=t-.96; ph.location=(0,-1.02,.86); m.reach(0,(-.40,-.90,.74)); m.reach(1,(.40,-.90,.74)); ph.rotation_euler=(rad(-14),rad(180),0); m.neck.rotation_euler=(rad(1),0,rad(1.2*math.sin(t*1.3))); m.face(open=.10+.75*lip('mother',t),wide=.75,blink=blink(t,(1.45,3.2)),lift=0,brow=-3)
        aim(cam,V((0,mix(-13.6,-10.4,S(k/3.6)*.4+k/3.1*.6),2.0))+wob(t),V((0,0,3.35))+wob(t,2,.5),44)
    return s,go
def me():
    s,cam,P,m,ph=town()
    def go(t):
        walkers(P,t); k=t-4.06; u=S((k-.62)/.25); m.reach(0,(-.44-.2*u,-.98,.80)); m.reach(1,(.44+.2*u,-.98,.80)); ph.location=(0,-1.12,.92+.12*u); ph.rotation_euler=(rad(-10),rad(180+90*u),0); m.neck.rotation_euler=(rad(3),rad(-7*S((k-.60)/.25)),0); m.face(open=.10+.75*lip('mother',t),wide=.72,blink=blink(t,(4.86,)),brow=-6,lift=.2*u)
        aim(cam,V((0,mix(-6.4,-5.7,k/1.1),3.75))+wob(t,1,.6),V((0,0,3.78))+wob(t,2,.3),44)
    return s,go
def home(w=1080,h=960):
    s,cam=start(w,h,'#FFF3D1',.78,24); box((40,40,.2),mat('#E9C27A',.7),None,(0,0,-.1),0); box((40,.3,30),mat('#FFE9B0',.85,name='wall'),None,(0,5.2,10),0)
    box((3.6,1.5,3.6),mat('#FFB305',.8),None,(0,2.9,2.1),.55); [box((1.0,2.4,2.3),mat(O,.8),None,(x,2.4,1.25),.42) for x in (-2.1,2.1)]
    tube(.10,3.6,mat(K,.4),None,(3.55,3.4,2.0)); tube(1.05,1.15,mat('#FFF3D1',.6,1.0),None,(3.55,3.4,4.35),r2=.66); light('POINT',(3.3,2.6,4.2),(0,0,0),130,1,'#FFD58A')
    box((1.7,.12,2.1),mat(K,.5),None,(-3.2,5.0,5.0),.14); box((1.42,.14,1.82),mat(W,.6),None,(-3.2,4.96,5.0),.08); tube(.46,.05,mat(O,.6),None,(-3.2,4.86,5.0),(rad(90),0,0))
    light('AREA',(-4.5,-6.5,8),(0,0,3.2),640,4,'#FFF6E3'); light('AREA',(5,-6,4),(0,0,3),130,5,'#FFE1B8'); m=Person('mother',Y,LIGHT,GREY,K,O); p=phone(m.body,(0,0,0)); return s,cam,m,p
def ear(m,p,i=1): x=1 if i else -1; m.reach(i,(x*1.06,-.42,2.18),(x,.25,-.7)); p.location=(x*.98,-.22,2.42); p.rotation_euler=(rad(8),rad(x*7),rad(x*84))
def callm():
    s,cam,m,p=home(); tb=phone(m.body,(0,0,0),1.25,1.62); SON=SONS
    def go(t):
        ear(m,p); u=S((t-6.92)/.30); h=since(t,SON); sh=math.exp(-h*7)*math.sin(h*45) if h<1 else 0; m.reach(0,(-.80,-1.02,.62+.1*sh)); tb.location=(-.46,-1.18,.86+.12*sh); tb.rotation_euler=(rad(-14),rad(180*u+9*sh),rad(-6)); L=lip('mother',t)
        loud=.35+.65*S((t-8.4)/.9); m.neck.rotation_euler=(rad(5-3*L-6*loud*L),rad(-6+4*math.sin(t*2.3)),rad(-6+5*math.sin(t*1.7))); m.face(open=.16+(.85+.7*loud)*L,wide=.95,blink=blink(t,(5.70,6.95,8.50)),brow=-13,lift=.5,look=(-.4*(1-loud),-.5*(1-loud))); m.body.rotation_euler=(rad(2*L),0,rad(2*math.sin(t*1.9)))
        z=mix(0,.6,S((t-5.2)/5)); st=len([q for q in SON if q<=t+.01])*.55; aim(cam,V((0,-9.2+z+st,3.9))+wob(t,1,.6),V((0,0,3.72)),62)
    return s,go
def daily():                                                # so I call my son. Every (morning). Single (afternoon). DAY (night).
    s,cam,m,p=home(1080,1920); wall=bpy.data.materials['wall'].node_tree.nodes['Principled BSDF'].inputs['Base Color']; bg=s.world.node_tree.nodes['Background']; LT=[(l,l.energy) for l in bpy.data.lights]
    tube(.92,.16,mat(K,.5),None,(-1.75,4.96,6.75),(rad(90),0,0)); tube(.80,.18,mat(W,.6,.92),None,(-1.75,4.94,6.75),(rad(90),0,0)); hands=[]
    for L,w,c in ((.42,.13,K),(.62,.09,O)): e=empty('hand',None,(-1.75,4.80,6.75)); box((w,.05,L),mat(c,.5),e,(0,0,L*.42),.03); hands.append(e)
    LOOK=[('#FFE9B0',.78,1,1),('#FFD60A',.80,1.05,1),('#FF9A2E',.62,.85,1.2),('#3A3430',.26,.62,3.0)]; CAM=[((0,-7.9,3.8),(0,0,3.80),44,0),((-1.5,-6.6,3.5),(.05,0,3.80),44,6),((1.6,-6.0,4.2),(0,0,3.80),44,-7),((0,-4.9,3.3),(0,0,3.75),44,4)]
    def go(t):
        n=len([q for q in DAYS if q<=t+.01]); L=lip('mother',t); c,amb,k,lamp=LOOK[n]; wall.default_value=lin(c); bg.inputs[1].default_value=amb
        for l,e in LT: l.energy=e*(lamp if l.type=='POINT' else k)
        side=0 if n==2 else 1; x=1 if side else -1; ear(m,p,side); u=S((t-22.0)/.30) if n==0 else 1; h=mv((.55,-1.15,.75),(x*1.06,-.42,2.18),u); m.reach(side,h,(x,.25,-.7)); p.location=mv((.55,-1.28,1.05),tuple(p.location),u); m.reach(1-side,(-x*.86,-.95,.70+.10*math.sin(t*9)))
        d=since(t,DAYS); z=math.exp(-d*9)*math.sin(d*50)*.05 if d<1 else 0; m.band.hide_render=n!=2; m.neck.rotation_euler=(rad(4-(5+3*n)*L),rad(-6*x+3*math.sin(t*5)),rad(-7*x+z*60)); m.face(open=.14+(.85+.28*n)*L,wide=.95,brow=(-10,8,14,24)[n],lift=.4 if n==0 else 0,blink=blink(t,(22.55,)))
        for e,v in zip(hands,(9,34)): e.rotation_euler.y=(t-22)*v
        a,b,l,r=CAM[n]; q=(t-(22.0,)[0]) if n==0 else d; aim(cam,V(a)+V((0,.55*q,0))+wob(t,1,.6)+jolt(t,DAYS,.10),V(b)+jolt(t,DAYS,.05),l,r)
    return s,go
def office(w=1080,h=960):
    s,cam=start(w,h,'#6A5A44',.22,24); box((40,40,.2),mat('#2A2830',.7),None,(0,0,-.1),0); box((40,.3,30),mat('#3A3634',.85),None,(0,4.6,10),0)
    box((9,2.3,.28),mat('#C98A45',.6),None,(0,-1.95,1.78),.10); [box((.3,1.8,1.7),mat(K,.6),None,(x,-1.9,.85),.08) for x in (-4,4)]
    lap=empty('laptop',None,(-.55,-2.05,1.94)); box((2.0,1.3,.10),mat('#E9E5DC',.4),lap,(0,0,.03),.04); sc=empty('lid',lap,(0,-.62,.08)); sc.rotation_euler.x=rad(14); box((2.0,.09,1.32),mat('#E9E5DC',.4),sc,(0,0,.66),.04); tube(.17,.03,mat(O,.5,.9),sc,(0,-.055,.70),(rad(90),0,0))
    tube(.36,.9,mat(O,.5),None,(2.55,-2.0,2.37)); [tube(.045,.9,mat([Y,W,A][i],.5),None,(2.45+i*.13,-2.0+.08*i,2.95),(rad(6*i-6),rad(9*i-9),0)) for i in range(3)]
    for i in range(3): box((1.5,.12,1.1),mat([Y,'#FFF3D1',O][i],.7),None,(-3.4+i*.35,4.38,5.6-i*1.35),.1)
    light('AREA',(-.5,-2.2,2.9),(0,.2,4.2),75,1.2,'#FFE9C4'); light('AREA',(-5,-6.5,7),(0,0,3.4),360,3.5,'#FFF1DA'); light('AREA',(4.6,2.6,6.5),(0,0,3.8),380,2,O); b=Person('son',O,MID,DARK,K,W); p=phone(b.body,(0,0,0)); lap['lid']=sc.name; return s,cam,b,p,lap
def calls():
    s,cam,b,p,lap=office(); SON=SONS
    def go(t):
        ear(b,p,1); ty=math.sin(t*26)*(1 if t<6.9 else 0); b.reach(0,(-.62,-1.55,.72+.05*ty)); n=len([q for q in SON if q<=t+.01]); mad=S((t-6.9)/1.5)*.45+n*.18; tw=n and math.sin(t*60)*.5+.5
        b.neck.rotation_euler=(rad(mix(8,2,S((t-6.2)/.4))+3*math.sin(t*70)*max(0,n-1)*.12),rad(-3*mad),rad(mix(-10,0,S((t-5.9)/.5)))); b.face(open=.10,wide=mix(.9,.62,mad),brow=mix(-2,24,min(1,mad)),red=mix(0,.62,max(0,mad-.35)/.65),squint=mix(0,.45,mad)+(.25*tw if n else 0),blink=blink(t,(5.55,6.6,7.75,8.25)),look=(-.5*(1-S((t-5.9)/.5)),-.8*(1-S((t-5.9)/.5))))
        b.body.location.z=1.45+.04*math.sin(t*50)*(n>=2); aim(cam,V((0,-9.4+[0,1.5,2.7,3.9][n]-.25*(t-5.2)*0,4.1))+wob(t,4,.6)+jolt(t,SON,.05),V((0,0,[3.72,3.95,4.12,4.25][n])),62)
    return s,go
def yell():
    s,cam,b,p,lap=office(1080,1920); wall=halo((0,3.9,4.2),2.5,O,((1,1),(1.7,.5),(2.7,.28)))[0]; lid=bpy.data.objects[lap['lid']]; lap.location.x=-.2; puffs=[ball(.3,mat(W,.9),None,(0,0,-9)) for _ in range(14)]; hits=(10.62,11.22)
    def go(t):
        L=lip('son',t); d=since(t,hits); up=S((t-10.56)/.10); b.reach(0,(-1.25,-1.35,1.05+.15*math.sin(t*50)*L),(-1,.2,-.3)); b.reach(1,(1.12,-1.35,1.05+.15*math.sin(t*47)*L),(1,.2,-.3)); p.location=(1.12,-1.55,1.38); p.rotation_euler=(rad(-20),0,rad(-14+6*math.sin(t*60)*L)); b.body.rotation_euler.x=rad(12*up); b.body.location.z=1.45+.25*up; k=.55+.9*L
        b.mouth.rotation_euler.y=math.pi; b.mouth.location.z=.13; b.neck.rotation_euler=(rad(-9*L),rad(5*math.sin(t*55)*L),rad(4*math.sin(t*41)*L)); b.face(open=min(2.2,1.45*k),wide=1.4,brow=30,red=.80,squint=.25,teeth=False); b.neck.scale=(1+.10*L,1+.10*L,1+.13*L)
        for i,o in enumerate(puffs):
            x=-1 if i%2 else 1; a=(t-10.62-(i//2)*.10); a=a if a>0 else -1; q=random.Random(i); o.location=(x*(1.05+a*3.6),-.2+q.uniform(-.3,.3),4.45+a*(1.1+q.random())) if 0<=a<.8 else (0,0,-9); o.scale=(max(.01,math.sin(min(1,a/.8)*math.pi)*1.25) if a>0 else .01,)*3
        lid.rotation_euler.x=rad(mix(14,-88,S((t-10.54)/.09))); lap.location.z=1.94+.30*abs(math.sin(min(1,d/.26)*math.pi)); lap.rotation_euler.y=rad(5*math.exp(-d*9)); wall.scale=(1+.16*L,)*3
        aim(cam,V((0,mix(-9.6,-7.7,S((t-10.56)/.16))-.3*S((t-11.6)/.5),2.9))+jolt(t,hits,.26),V((0,0,4.0))+jolt(t,hits,.10),42,2.5*math.sin(t*31)*L)
    return s,go
def shocked():
    s,cam,m,p=home(1080,1920)
    def go(t):
        k=t-12.14; m.reach(0,(-1.12,-.2,-.30)); m.reach(1,(1.32,-.85,1.75),(1,.3,-.6)); p.location=(1.32,-.98,2.08); p.rotation_euler=(rad(-6),rad(12),rad(24)); g=math.exp(-k*6)*math.sin(k*30); m.neck.rotation_euler=(rad(-7*math.exp(-k*5)),rad(-4),rad(-3)); m.bun.location=(.30+.05*g,.10,1.80+.08*g); m.glasses.rotation_euler.y=rad(9+3*g); m.face(open=.10,wide=.5,blink=blink(t,(12.40,12.70)),brow=-9,lift=.7)
        aim(cam,V((0,-7.4+.35*k,3.9))+wob(t,1,.4),V((0,0,3.70)),44)
    return s,go
def alone():
    s,cam=gym(.55); light('SPOT',(0,-.6,13),(0,0,0),5200,3,'#FFE2AE',26); m=trainer(); b=barbell(); b.location=(0,-1.3,.89)
    def go(t):
        k=(t-12.96)/1.94; u=S((t-14.10)/.5); m.reach(0,(-.86,-.35-.25*u,-.2-.12*u)); m.reach(1,(.86,-.35-.25*u,-.2-.12*u)); L=lip('mother',t); m.neck.rotation_euler=(rad(mix(20,-1,S((t-13.0)/.55))),0,0); m.face(open=.10+.7*L,wide=.72,brow=11,blink=blink(t,(13.5,)))
        aim(cam,V((0,mix(-13.4,-9.0,k),mix(1.0,1.6,k)))+wob(t,3,.6),V((0,0,mix(3.3,3.55,k))),46)
    return s,go
def boxing():
    s,cam=gym(); H=HARD[2:4]; m=trainer((-1.50,0,0),62); hang=empty('hang',None,(.55,-.62,9.2)); tube(.05,3.8,mat('#C9C6BF',.3),hang,(0,0,-1.9)); q=phone(hang,(0,0,-5.6),2.15,4.0,glow=.95); q.rotation_euler.z=rad(-55); gl=[]
    for i in (0,1): g=ball(.44,mat(O,.45),m.body,(0,0,0),(1,1.15,1)); gl.append(g)
    pop,parts=halo((0,-.23,-.55),.40,O,parent=q); D=drops()
    def go(t):
        for i in (0,1):
            p=beat(t,[H[1-i]],.07,.06,.20); x=-1 if i==0 else 1; to=mv((x*.62,-.85,1.55),(x*.10,-1.72,1.62),p); r=m.reach(i,to,(x,.2,-.8)); gl[i].location=r
        d=since(t,H); sw=math.exp(-d*3.2)*math.sin(d*11) if d<2 else 0; hang.rotation_euler=(0,rad(-13*sw),0); m.body.rotation_euler=(rad(7),0,rad(-16*beat(t,[H[0]])+16*beat(t,[H[1]]))); m.neck.rotation_euler=(rad(3),0,rad(-14)); m.body.location.z=1.45-.10+.07*abs(math.sin(t*7.5)); m.leg[0].rotation_euler.x=rad(-14); m.leg[1].rotation_euler.x=rad(14)
        m.face(open=.12+1.1*lip('mother',t),brow=20,squint=.3); fly(D,t,H,(-.2,-.6,4.3),5); k=1+.55*math.exp(-d*8) if d<2 else 1; pop.scale=(k,)*3; c=t>H[1]-.02
        at,to,l,r=((-.5,-9.8,2.2),(-.25,0,3.25),42,-3) if not c else ((-2.3,-7.6,1.7),(-.20,0,3.55),40,5); aim(cam,V(at)+jolt(t,H,.14),V(to)+jolt(t,H,.07),l,r)
    return s,go
def poke():
    s,cam=gym(); H=HARD[4:6]; m=trainer((-1.55,-.2,0),75); m.finger.hide_render=False; big=phone(None,(1.00,-.34,3.35),3.6,6.7,glow=.9,dots=False); big.rotation_euler.z=rad(-62); pop,parts=halo((0,-.40,-.10),.42,O,parent=big); D=drops(); light('AREA',(.4,-3.2,4),(-1.5,0,3.8),18,2,'#FFF3D1')
    def go(t):
        p=beat(t,H,.07,.09,.17); m.reach(1,mv((.45,-.95,1.65),(.18,-1.70,1.78),p),(1,.25,-.5)); m.reach(0,(-.95,-.25,.05)); d=since(t,H); k=1-.18*math.exp(-d*16) if d<2 else 1; pop.scale=(k,)*3
        for i,(o,x,a) in enumerate(parts):
            if i: g=S(d/.30) if d<2 else 0; o.scale=(1+.32*g*i,1+.32*g*i,1); x.inputs[0].default_value=a*(1+1.2*math.exp(-d*6)) if d<2 else a
        m.neck.rotation_euler=(rad(2+5*p),0,rad(-20)); m.body.rotation_euler=(rad(3+8*p),0,rad(9*p)); m.face(open=.12+1.1*lip('mother',t),brow=18,squint=.3); fly(D,t,H,(-1.5,-.6,4.7),9)
        c=t>H[1]-.02; at,to,l,r=((-1.6,-10.2,2.6),(-.1,0,3.45),42,3) if not c else ((-1.9,-7.4,3.2),(-.25,0,3.60),42,-4); aim(cam,V(at)+jolt(t,H,.12),V(to)+jolt(t,H,.06),l,r)
    return s,go
def dot():
    s,cam=gym(.30); m=trainer(); p=phone(m.body,(0,-1.02,.82),.92,1.70,screen='#1B1A1D',glow=.6,dots=False); e,parts=halo((0,-1.9,8),.20,O); glow=light('POINT',(0,-1.9,8),(0,0,0),0,1,O); LAND=19.05; scr=mat('#1B1A1D',.5,.6); ring2,rp=halo((0,-1.9,0),.20,O,((1,.6),))
    def go(t):
        k=S((t-17.62)/.75); q=S((t-(LAND-.30))/.30); base=V((0,-1.95,mix(7.6,4.95+.10*math.sin(t*5),k))); end=V((0,-1.24,1.45+.92)); at=base.lerp(end,q*q); e.location=at; glow.location=at+V((0,-.25,0)); glow.data.energy=mix(0,120,k)*(1+1.2*S((t-LAND)/.1)*(1-.5*S((t-LAND-.1)/.5))); m.reach(0,(-.46,-.92,.64)); m.reach(1,(.46,-.92,.64)); p.rotation_euler=(rad(-12),0,0); L=lip('mother',t)
        g=S((t-LAND-.05)/.25); up=k*(1-q); m.neck.rotation_euler=(rad(mix(3,-13,up)+7*q*(1-g*.5)),0,0); m.face(open=mix(.10+.7*L,max(.8,.5+L),g),wide=mix(.72,1.2,g),brow=-5*up-6*g,lift=.5*up+.5*g,blink=blink(t,(17.75,)),look=(0,.9*up-.8*q*(1-g)))
        on=S((t-LAND)/.12); em=scr.node_tree.nodes['Principled BSDF']; em.inputs['Emission Color'].default_value=tuple(mix(a,c,on) for a,c in zip(lin('#1B1A1D'),lin(Y))); em.inputs['Emission Strength'].default_value=mix(.6,1,on); d=t-LAND; e.scale=((1-.25*math.exp(-d*9)) if d>0 else 1+.06*math.sin(t*9),)*3; ring2.location=end+V((0,-.05,0)); u=d/.6; ring2.scale=(1+4*S(u),)*3 if 0<u<1 else (.001,)*3; rp[0][1].inputs[0].default_value=.55*(1-min(1,max(0,u)))
        aim(cam,V((0,mix(-8.6,-7.4,(t-17.5)/2.5),3.5))+wob(t,1,.5),V((0,0,3.72)),44)
    return s,go
JOB=dict(cold=(cold,'cold'),town=(town1,'town'),me=(me,'me'),daily=(daily,'daily'),callm=(callm,'call'),calls=(calls,'call'),yell=(yell,'yell'),blink=(shocked,'blink'),alone=(alone,'alone'),a=(a,'a'),b=(boxing,'b'),c=(poke,'c'),dot=(dot,'dot'))
fn,key=JOB[SH]; s,go=fn(); s.render.resolution_percentage=PCT; t0,t1=SHOT[key]; DIR=f'{OUT}/full/{SH}' if PCT==100 else f'{OUT}/{SH}'; os.makedirs(DIR,exist_ok=True)
for i in range(f(t0),f(t1),NTH):
    if PCT==100 and os.path.exists(f'{DIR}/{i:04d}.jpg'): continue                      # already drawn: carry on from there
    go(i/FPS); s.render.filepath=f'{DIR}/part.jpg'; bpy.ops.render.render(write_still=True); os.replace(f'{DIR}/part.jpg',f'{DIR}/{i:04d}.jpg')
print('DONE',SH,f(t0),f(t1))
