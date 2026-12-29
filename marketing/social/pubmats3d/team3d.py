# The four of us as toys: Mel, Liza, Mei and Bun, with the hair, glasses, clothes and hand signs of the team photo taken in Singapore. Same body as Mom and her son.
import people3d as P3, random
from people3d import *
HAIR='#262022'
def turned(o,x=0,y=0,z=0): o.rotation_euler=(rad(x),rad(y),rad(z)); return o
def cloth(pts,m,parent,y,d=.05,r=.018):                        # a flat piece of cloth, drawn from the front: (x,z) points
    bm=bmesh.new(); f=[bm.verts.new((x,-d/2,z)) for x,z in pts]; g=[bm.verts.new((x,d/2,z)) for x,z in pts]; n=len(pts); bm.faces.new(f); bm.faces.new(g[::-1])
    for i in range(n): j=(i+1)%n; bm.faces.new((f[j],f[i],g[i],g[j]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    if r: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=r,segments=3,profile=.5,affect='EDGES')
    o=obj('cloth',bm,m,parent,(0,y,0)); w=o.modifiers.new('n','WEIGHTED_NORMAL'); w.keep_sharp=False; return o
def line(pts,q,m,parent,closed=False,loc=(0,0,0)):             # a round wire through points
    c=bpy.data.curves.new('wire','CURVE'); c.dimensions='3D'; c.bevel_depth=q; c.bevel_resolution=4; s=c.splines.new('POLY'); s.points.add(len(pts)-1); [setattr(a,'co',(*p,1)) for a,p in zip(s.points,pts)]; s.use_cyclic_u=closed; c.materials.append(m); o=bpy.data.objects.new('wire',c); bpy.context.scene.collection.objects.link(o); o.parent=parent; o.location=loc; return o
def rounded(w,h,r,n=7): return [(sx*(w/2-r)+r*math.cos(rad(a0+90*i/n)),0,sz*(h/2-r)+r*math.sin(rad(a0+90*i/n))) for sx,sz,a0 in ((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)) for i in range(n+1)]
def specs(p,w,h,r,q,col,half=False):                           # glasses; half: a frame on top only
    g=p.glasses=empty('glasses',p.neck,(0,-.75,.73)); m=mat(col,.3); X=w/2+.055
    for x in (-1,1):
        pts=rounded(w,h,r); line([a for a in pts if a[2]>-.02][:: -1] if half else pts,q,m,g,not half,(x*X,0,0)); box((.80-X-w/2,.05,q*1.9),m,g,(x*(X+w/2+(.80-X-w/2)/2),0,h*.22),.01); box((q*1.8,.76,q*1.9),m,g,(x*.79,.38,h*.22),.01)
    box((.13,.05,q*2),m,g,(0,-.01,h*.20),.01); return g
def grin(p,w=.36,d=.10,at=.40,tilt=0): p.mouth.hide_render=True; return turned(line([(w/2*t,-.02*(1-t*t),-d*(1-t*t)) for t in [i/8-1 for i in range(17)]],.030,mat('#5A2A2C',.6),p.neck,False,(0,-.70,at)),0,tilt)
def lock(h,H,x,y,z,rx,ry,rz,a=0,b=0,c=0): return turned(ball(1,H,h,(x,y,z),(rx,ry,rz),'lock',24),a,b,c)
def mate(who,skin,coat,legs,shoes,sleeve=None,cuff=None,hair=HAIR):
    p=Person(who,coat,P3.LIGHT,hair,legs,shoes); p.skin=lin(skin); paint(p.skinm,p.skin); p.H=mat(hair,.55); p.cloth=(legs,shoes)
    if sleeve:
        for u,f in p.arm: box((.53,.55,.84),mat(sleeve,.62),f,(0,0,-.26),.18); cuff and box((.50,.52,.18),mat(cuff,.6),f,(0,0,-.68),.08)
    return p
def strap(p,col,card=None):                                    # the ribbon of the summit badge
    m=mat(col,.6); [cloth([(x*.40,1.74),(x*.27,1.74),(x*-.03,.66),(x*.07,.60)],m,p.body,-.535,.03,.008) for x in (-1,1)]
    if card: box((.46,.04,.60),mat(card,.5),p.body,(.02,-.55,.32),.04); box((.34,.02,.10),mat(P3.O,.5),p.body,(.02,-.575,.38),.01); box((.34,.02,.07),mat(W,.5),p.body,(.02,-.575,.22),.01)
def jacket(p,shirt,edge,w=.36,low=.08,collar=None):            # an open blazer
    cloth([(-w,1.74),(w,1.74),(w*.92,low),(-w*.92,low)],mat(shirt,.7),p.body,-.462,.05); e=mat(edge,.62)
    for x in (-1,1):
        cloth([(x*(w-.10),1.74),(x*(w+.10),1.74),(x*(w+.30),1.22),(x*(w+.13),1.16),(x*(w+.16),1.04),(x*(w-.03),.42)],e,p.body,-.50,.05)
        if collar: cloth([(x*.05,1.74),(x*.42,1.76),(x*.40,1.44),(x*.17,1.36)],mat(collar,.6),p.body,-.54,.05)
def hand(p,i,to,kind,up=(0,0,1),side=(1,0,0),pole=None):       # a hand sign; up: where the fingers point, side: from the first finger to the last
    T=p.reach(i,to,pole); u=V(up).normalized(); x=V(side); x=(x-u*x.dot(u)).normalized(); e=empty('hand',p.body,T); e.rotation_euler=Matrix((x,u.cross(x),u)).transposed().to_euler(); m=p.skinm; q=-1 if i==0 else 1
    f=lambda at,a,l,w=.175:turned(box((w,.19,l),m,e,(at[0]+math.sin(rad(a))*l/2,at[1],at[2]+math.cos(rad(a))*l/2),.08),0,a)
    box((.52,.40,.50),m,e,(0,0,0),.16)
    if kind=='v': f((-.12,0,.12),-15,.72); f((.12,0,.12),15,.72); box((.34,.20,.20),m,e,(q*.06,-.20,.10),.08)
    if kind=='three': f((-q*.02,0,.12),-q*8,.72); f((q*.16,0,.10),q*17,.66); f((-q*.14,0,-.02),-q*62,.58,.18)
    if kind=='thumb': f((-q*.02,-.02,.12),-q*4,.56,.21); [box((.50,.20,.135),m,e,(q*.02,-.17,.13-.135*k),.06) for k in range(3)]
    return T
def limb(a,b,w,d,m,parent,r=.15): a,b=V(a),V(b); q=b-a; o=box((w,d,q.length+w*.55),m,parent,(a+b)/2,r); o.rotation_mode='QUATERNION'; o.rotation_quaternion=V((0,0,1)).rotation_difference(q); return o
def nolegs(p):
    for l in p.leg: [setattr(o,'hide_render',True) for o in l.children]
    return mat(p.cloth[0],.7),mat(p.cloth[1],.5)
def kneel(p,z=.92):                                             # on both knees, the shoes behind
    m,s=nolegs(p); p.body.location.z=z
    for x in (-1,1): limb((x*.37,.02,z+.05),(x*.40,-.22,.34),.66,.72,m,p.root); limb((x*.40,-.16,.32),(x*.42,.95,.30),.62,.60,m,p.root); box((.60,.95,.36),s,p.root,(x*.42,1.45,.24),.15)
def sit(p,z=.42):                                               # on the floor with the legs crossed
    m,s=nolegs(p); p.body.location.z=z
    for x in (-1,1): limb((x*.42,-.10,.40),(x*1.12,-.80,.42),.62,.56,m,p.root); limb((x*1.10,-.86,.36),(x*.10,-1.18-.10*x,.30),.54,.50,m,p.root); turned(box((.84,.46,.42),s,p.root,(-x*.56,-1.50-.05*x,.23),.16),0,0,x*-14)
# ------------------------------------------------------------------------------------------------------------ who is who
def mel():                                                     # black blazer, black shirt, thin square glasses, hair up and to the side
    p=mate('mel','#D49C82','#2B2D38','#24252E',K,'#2B2D38'); h,H=p.neck,p.H; jacket(p,'#101014','#3A3D4B',.34,.05,'#1C1D24'); strap(p,'#6F9DF5')
    box((1.58,1.36,.50),H,h,(0,.12,1.32),.25,'hair',8); box((1.57,.86,.92),H,h,(0,.36,1.00),.30,'back',8); [box((.13,.34,.44),H,h,(x*.745,-.20,1.02),.05) for x in (-1,1)]
    for a in ((-.50,-.42,1.40,.36,.30,.24,0,-34),(-.18,-.52,1.52,.40,.28,.22,0,-22),(.20,-.54,1.52,.44,.27,.22,0,16),(.52,-.44,1.38,.36,.28,.23,0,36),(-.32,-.05,1.60,.46,.44,.24,0,-14),(.22,-.10,1.66,.52,.46,.24,0,8),(0,.35,1.58,.60,.40,.26)): lock(h,H,*a)
    specs(p,.52,.37,.09,.021,'#4A4E5E'); p.face(look=(.1,0),brow=-3,lift=.1); grin(p,.34,.07,.40,3); return p
def liza():                                                    # navy blazer, white top, long hair parted in the middle, very thin glasses
    p=mate('liza','#EAB7A0','#2F3A63','#2F3A63',W,'#2F3A63'); h,H=p.neck,p.H; jacket(p,W,'#3F4C7C',.34,.05); strap(p,'#6F9DF5')
    box((1.60,1.34,.60),H,h,(0,.12,1.20),.29,'hair',8); [lock(h,H,x*.36,-.02,1.42,.50,.70,.30,0,x*14) for x in (-1,1)]; box((1.62,.74,2.40),H,h,(0,.42,.08),.32,'long',8)
    for x in (-1,1): box((.30,.50,2.10),H,h,(x*.76,-.24,.02),.14,'side',6); lock(h,H,x*.42,-.60,1.36,.50,.20,.24,0,x*33); lock(h,H,x*.66,-.60,1.08,.20,.16,.40,0,x*-8)
    specs(p,.50,.34,.13,.017,'#6B5A52',True); p.face(lift=.2,brow=-3,squint=.1); grin(p,.42,.12,.42); ball(.045,mat(Y,.3),p.body,(0,-.56,1.42)); return p
def mei():                                                     # white shirt with short sleeves, grey vest, long hair behind one ear, watch
    p=mate('mei','#F4C6B1',W,'#2A2C36',W); h,H=p.neck,p.H; v=mat('#7E8598',.7); box((1.67,.98,1.42),v,p.body,(0,0,.70),.20,'vest'); cloth([(-.40,1.74),(.40,1.74),(.02,.98),(-.02,.98)],mat(W,.6),p.body,-.495,.05); strap(p,'#6F9DF5','#6F9DF5')
    [cloth([(x*.04,1.70),(x*.44,1.78),(x*.50,1.44),(x*.24,1.30)],mat(W,.55),p.body,-.565,.06) for x in (-1,1)]; [ball(.045,mat(K,.4),p.body,(0,-.50,z)) for z in (.10,-.02)]
    box((1.60,1.34,.60),H,h,(0,.12,1.20),.29,'hair',8); [lock(h,H,x*.36,-.02,1.42,.50,.70,.30,0,x*14) for x in (-1,1)]; box((1.64,.78,2.55),H,h,(.02,.44,-.02),.34,'long',8); box((.30,.50,1.95),H,h,(-.76,-.24,.12),.14,'side',6)
    lock(h,H,-.48,-.58,1.33,.46,.20,.26,0,-38); lock(h,H,-.70,-.56,1.02,.18,.17,.40,0,6); lock(h,H,.28,-.58,1.42,.56,.20,.23,0,20); lock(h,H,.70,-.34,1.24,.17,.34,.30,0,-10); ball(.06,mat(Y,.3),h,(.80,-.10,.47))
    w=mat('#D9C27A',.3); f=p.arm[1][1]; box((.50,.52,.10),w,f,(0,0,-.60),.04); p.face(lift=.45,brow=-3); grin(p,.42,.13,.42,-4); return p
def bun():                                                     # navy blazer, white shirt with long sleeves, curls over the forehead, big black glasses
    p=mate('bun','#EAB69E','#343B52','#2A2D38',W,'#343B52',W); h,H=p.neck,p.H; jacket(p,W,'#454D68',.44,.02); rn=random.Random(5)
    box((1.52,1.30,.60),H,h,(0,.12,1.26),.28,'hair',8); box((1.56,.80,.95),H,h,(0,.36,.92),.30,'back',8)
    for i in range(46): a=rad(i*137.5); k=(i+.5)/46; r=math.sqrt(k); x,y=.76*r*math.cos(a),.06+.70*r*math.sin(a); z=1.32+.42*math.sqrt(max(0,1-k*.96)); lock(h,H,x,y,z,*(rn.uniform(.17,.25),)*2,rn.uniform(.15,.21))
    for x,z,q in ((-.66,1.16,.19),(-.46,1.24,.19),(-.27,1.13,.16),(-.08,1.23,.18),(.12,1.14,.15),(.32,1.24,.19),(.52,1.14,.17),(.68,1.20,.19)): lock(h,H,x,-.62,z,q,.17,q*.95)
    for x in (-1,1): lock(h,H,x*.76,-.30,1.10,.17,.24,.24); lock(h,H,x*.76,.10,1.02,.18,.26,.28)
    [lock(h,H,x,-.54,1.38,.21,.18,.20) for x in (-.56,-.30,-.04,.22,.46)]
    specs(p,.58,.47,.14,.040,K); p.face(lift=-.35,brow=0,look=(0,-.05)); grin(p,.30,.045,.39); return p
