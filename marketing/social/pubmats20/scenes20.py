# 20 more pubmats in the first look of the set: flat yellow, orange, black and cream, big circles, and the Showme toy people.
# blender -b --factory-startup --python scenes20.py -- <out folder> <icons folder> <bold font> <size in %> <samples> scene scene ...
# Every set comes out as a cut-out with its own soft shadow, so the colour, the circles and the words stay editable in Figma.
import sys,os,json; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[HERE+'/../../hook']
import people3d as P3, random
P3.C='#FFF3D1'; EXP=.80; _mat=P3.mat
def mat(col,rough=.5,glow=0,name=None):                     # yellow and orange shine a little by themselves, so a shadow does not make them brown
    own=col in (P3.Y,P3.O,P3.A); m=_mat(col,.8 if own else rough,glow,name)
    if own and not name and not glow and not m.get('flat'):
        b=m.node_tree.nodes['Principled BSDF']; c=P3.lin(col); m['flat']=1; b.inputs['Specular IOR Level'].default_value=.1
        b.inputs['Emission Color'].default_value=c; b.inputs['Emission Strength'].default_value=.42; b.inputs['Base Color'].default_value=tuple(v*.62 for v in c[:3])+(1,)
    return m
P3.mat=mat
from people3d import *
from bpy_extras.object_utils import world_to_camera_view
OUT,ICONS,FONT,PCT,SAMPLES=sys.argv[sys.argv.index('--')+1:][:5]; JOBS=sys.argv[sys.argv.index('--')+6:]; PT={}
def lola(top=Y,legs=K,shoes=O): return Person('mother',top,LIGHT,GREY,legs,shoes)
def son(top=O,legs=K,shoes=W): return Person('son',top,MID,DARK,legs,shoes)
def lolo(top=K,legs=K,shoes=O): return Person('grandpa',top,MID,GREY,legs,shoes)
def kid(top=O,legs=K): return Person('kid',top,MID,DARK,legs,W)
def place(p,x,y,turn=0,z=0,size=1): p.root.location=(x,y,z); p.root.rotation_euler.z=rad(turn); p.root.scale=(size,)*3; return p
def new(floor=True,w=1080,h=1350,amount=.62):
    s,cam=start(w,h,'#FFFFFF',amount,32); light('AREA',(-6,-9,11),(0,0,2.5),1180,2.4,'#FFFFFF'); light('AREA',(8,-6,6),(0,0,3),240,7,'#FFFFFF'); light('AREA',(3,8,8),(0,0,4),520,4,'#FFFFFF')
    if floor: f=box((200,200,.2),_mat('#FFFFFF',.9,name='floor'),None,(0,0,-.1),0,'floor'); f.is_shadow_catcher=True
    return s,cam
def view(H,base=1.6,x=0,up=1.6,d=26): z=H/2-base; cam=bpy.context.scene.camera; aim(cam,(x,-d,z+up),(x,0,z),36*math.hypot(d,up)/H)   # H units fit from top to bottom, the floor is `base` above the bottom edge
def disc(r,col,loc,parent=None,glow=0,depth=.08,rot=(90,0,0),bev=0):
    o=tube(r,depth,mat(col,.5,glow),parent,loc,tuple(rad(a) for a in rot),n=96)
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=5; b.limit_method='ANGLE'
    return o
def pic(name,size,loc,parent=None,rot=(90,0,0),col=None):
    bpy.ops.mesh.primitive_plane_add(size=1); o=bpy.context.object; o.scale=(size,size,1); o.parent=parent; o.location=loc; o.rotation_euler=tuple(rad(a) for a in rot); m=bpy.data.materials.new('pic '+name); m.use_nodes=True; n=m.node_tree; b=n.nodes['Principled BSDF']; t=n.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(f'{ICONS}/icon-{name}.png')
    n.links.new(t.outputs[1],b.inputs['Alpha']); b.inputs['Base Color'].default_value=lin(col or K); b.inputs['Specular IOR Level'].default_value=0; b.inputs['Emission Color'].default_value=lin(col or K); b.inputs['Emission Strength'].default_value=.6 if col else 0; o.data.materials.append(m); o.visible_shadow=False; return o
def word(txt,h,loc,col,deep=.45,bev=.09,fat=0):
    c=bpy.data.curves.new('t','FONT'); c.body=txt; c.font=bpy.data.fonts.load(FONT); c.size=h/.70; c.extrude=deep; c.bevel_depth=bev; c.bevel_resolution=5; c.offset=fat; c.resolution_u=24; c.align_x='CENTER'; c.materials.append(mat(col,.45)); o=bpy.data.objects.new('t',c); bpy.context.scene.collection.objects.link(o); o.location=loc; o.rotation_euler=(rad(90),0,0); return o
def cord(pts,r,col,parent=None,ends=True): c=bpy.data.curves.new('cord','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=8; c.use_fill_caps=True; q=c.splines.new('NURBS'); q.points.add(len(pts)-1); [setattr(a,'co',(*p,1)) for a,p in zip(q.points,pts)]; q.use_endpoint_u=True; q.order_u=4; q.resolution_u=16; c.materials.append(mat(col,.5)); o=bpy.data.objects.new('cord',c); bpy.context.scene.collection.objects.link(o); o.parent=parent; ends and [ball(r,mat(col,.5),parent,p,n=32) for p in (pts[0],pts[-1])]; return o
def arc(cx,cz,R,a,b,r,col,y=0,parent=None,n=16): return cord([(cx+R*math.cos(rad(a+(b-a)*i/n)),y,cz+R*math.sin(rad(a+(b-a)*i/n))) for i in range(n+1)],r,col,parent)
def rod(p,q,r,col,parent=None): p,q=V(p),V(q); o=tube(r,(q-p).length,mat(col,.5),parent,(p+q)/2); o.rotation_mode='QUATERNION'; o.rotation_quaternion=V((0,0,1)).rotation_difference(q-p); return o
def mark(name,at): PT[name]=V(at)
def confetti(k,seed,span,skip=lambda x,z:False,cols=(Y,O,C),r=(.09,.13,.18)):
    rn=random.Random(seed)
    for _ in range(k):
        x,z=rn.uniform(span[0],span[1]),rn.uniform(span[2],span[3]); o=None
        if not skip(x,z): o=ball(rn.choice(r),mat(rn.choice(cols),.4,.9),None,(x,rn.uniform(-1,2.5),z),n=20); o.visible_shadow=False
def cloud(x,y,z,k=1): [setattr(ball(r*k,mat(W,.9),None,(x+a*k,y,z+b*k),(1,.8,.92),n=40),'visible_shadow',False) for a,b,r in ((-1.0,0,.62),(-.25,.32,.82),(.62,.12,.70),(1.25,-.08,.48))]
def mike(at,parent=None,size=1,rot=(0,0,0)):
    e=empty('mic',parent,at); e.scale=(size,)*3; e.rotation_euler=tuple(rad(a) for a in rot); tube(.17,1.15,mat(K,.4),e,(0,0,.1),r2=.25); tube(.30,.16,mat(O,.4),e,(0,0,.72)); ball(.38,mat(C,.35),e,(0,0,1.02),(1,1,1.08)); tube(.255,.10,mat(Y,.4),e,(0,0,.38)); return e
def seated(p,a=-84,z=None):                                  # sits: legs forward, seat height z
    for l in p.leg: l.rotation_euler.x=rad(a)
    if z is not None: p.root.location.z=z-1.15*p.root.scale.x
def drops(at,parent=None,k=3):
    for i in range(k): a=rad(35+i*38); o=ball(.12,mat(W,.2,.9),parent,(at[0]+math.cos(a)*1.15,at[1],at[2]+math.sin(a)*1.0),(.8,.8,1.25),n=24); o.rotation_euler.y=rad(55-i*38); o.visible_shadow=False
# ------------------------------------------------------------------------------------------------------------ info
def plane():                                                  # 1 she flies the little plane of airplane mode
    new(False); e=empty('plane',None,(.15,0,2.55)); e.rotation_euler=(rad(-9),rad(-7),rad(42)); body=mat(W,.5)
    box((1.75,4.7,1.55),body,e,(0,.1,0),.74,'fus',10); box((7.4,1.45,.26),mat(O,.5),e,(0,-.35,-.28),.13,'wing',6); box((3.0,.95,.20),mat(O,.5),e,(0,2.25,.18),.10,'tail',6); f=box((.24,1.05,1.45),mat(O,.5),e,(0,2.20,.85),.12,'fin',6); f.rotation_euler.x=rad(-14)
    disc(.62,Y,(0,-2.20,0),e,0,.35,bev=.10); ball(.27,mat(K,.4),e,(0,-2.48,0)); [setattr(box((2.9,.10,.30),mat(K,.45),e,(0,-2.50,0),.05,'prop'),'rotation_euler',(0,rad(a),0)) for a in (28,)]
    disc(.62,K,(0,-.15,.74),e,0,.10,(0,0,0)); [disc(.20,Y,(s*.885,y,.18),e,0,.06,(0,90,0)) for s in (-1,1) for y in (-1.15,1.05)]
    m=lola(); m.root.parent=e; m.root.location=(0,-.05,-1.02); m.root.scale=(.92,)*3; m.band.hide_render=False
    for l in m.leg: [setattr(c,'hide_render',True) for c in l.children]
    m.reach(0,(-.75,-.95,.95)); m.reach(1,(1.45,-.45,2.55),(1,.1,-.1)); m.neck.rotation_euler=(rad(-4),0,rad(-20)); m.face(open=1.25,wide=1.3,look=(-.2,.1),lift=.5)
    c=mat(O,.6); [setattr(box((.34,1.15,.10),c,m.body,(x,.95+.05*i,1.52+.10*i),.05,'scarf'),'rotation_euler',(rad(a),0,rad(b))) for i,(x,a,b) in enumerate(((-.12,8,10),(.16,20,-12)))]; ring(.62,.17,c,m.body,(0,.02,1.62),(0,0,0))
    cloud(-3.4,2.5,.35,.95); cloud(3.6,3,5.9,.72); cloud(2.6,-1.0,-.75,.85); view(11.7,3.3)
def dots():                                                   # 2 the three dots that hide more things
    new(); [ball(1.28,mat(Y,.42),None,(1.85,.3,1.28+i*2.50),n=96) for i in range(3)]
    b=place(son(legs=W,shoes=O),1.85,.2,-16,7.35-1.15,1); seated(b,-74); b.leg[0].rotation_euler.y=rad(9); b.leg[1].rotation_euler.y=rad(-9); b.reach(0,(-1.45,-.30,2.65),(-1,.1,-.1)); b.reach(1,(.95,-.75,.20)); b.neck.rotation_euler=(rad(2),0,rad(-10)); b.face(open=1.2,wide=1.3,brow=-4,lift=.2,look=(-.3,-.1))
    m=place(lola(shoes=O),-2.35,-.6,42,0,.98); m.finger.hide_render=False; m.reach(1,(1.05,-1.35,1.85),(1,.2,-.6)); m.reach(0,(-1.1,-.3,.05)); m.neck.rotation_euler=(rad(-8),0,rad(-12)); m.face(open=.55,wide=.9,look=(.4,.35),lift=.8); view(14.9,1.7)
def wifi():                                                   # 3 the bars of the Wi-Fi come out of his head
    new(); p=place(lolo(),1.45,0,-4); [arc(1.45,3.05,R,47,133,.40,O,.9) for R in (2.75,3.95,5.15)]; p.reach(0,(-1.42,-.45,2.35),(-1,.1,-.1)); p.reach(1,(1.42,-.45,2.35),(1,.1,-.1)); p.neck.rotation_euler=(rad(-7),0,rad(3)); p.face(open=1.2,wide=1.25,lift=.7,look=(0,.5)); view(13.4,1.6)
# ------------------------------------------------------------------------------------------------------------ quizzes and games
def button():                                                 # 4 what does this button do
    new(); e=empty('b',None,(-.75,1.0,3.25)); e.rotation_euler=(rad(4),0,rad(9)); disc(3.05,K,(0,.35,0),e,0,.9,bev=.18); disc(2.55,Y,(0,-.25,0),e,0,1.0,bev=.24)
    A,B_,D=V((.92,-.86,1.0)),V((-.95,-.86,0)),V((.92,-.86,-1.0)); [disc(.43,K,q,e,0,.20,bev=.06) for q in (A,B_,D)]; [rod(B_,q,.135,K,e) for q in (A,D)]
    m=place(lola(),3.0,-1.75,-52,0,.98); m.finger.hide_render=False; m.reach(0,(-1.05,-.45,.35)); m.reach(1,(-.10,-1.62,1.75),(1,.3,-.7)); m.neck.rotation_euler=(rad(-3),0,rad(16)); m.face(open=.22,wide=.75,look=(-.35,.1),lift=.9,brow=-10); view(13.6,3.55)
def paddle(p,i,to,kind,pole): 
    h=p.reach(i,to,pole); e=empty('pad',p.body,h+V((0,-.28,.05))); e.rotation_euler=(rad(-6),rad(-9 if i==0 else 9),0); tube(.10,1.7,mat(W,.5),e,(0,0,.75)); disc(1.28,Y if kind=='yes' else O,(0,0,2.55),e,0,.24,bev=.08)
    if kind=='yes': cord([(-.58,-.20,2.55),(-.36,-.20,2.32),(-.16,-.20,2.10),(-.13,-.20,2.10),(.24,-.20,2.62),(.62,-.20,3.08)],.13,K,e)
    else: [rod((-s*.46,-.20,2.09),(s*.46,-.20,3.01),.13,K,e) for s in (-1,1)]; [ball(.13,mat(K,.5),e,(s*.46,-.20,2.55+t*.46)) for s in (-1,1) for t in (-1,1)]
def truth():                                                  # 5 true or false
    new(); m=place(lola(shoes=O),-2.0,0,5); b=place(lolo(),2.0,0,-5); paddle(m,0,(-1.25,-.85,1.45),'yes',(-1,.2,-.8)); m.reach(1,(1.12,-.35,.02)); paddle(b,1,(1.25,-.85,1.45),'no',(1,.2,-.8)); b.reach(0,(-1.12,-.35,.02))
    m.neck.rotation_euler=(rad(-3),0,rad(-7)); b.neck.rotation_euler=(rad(-2),0,rad(8)); m.face(open=1.15,wide=1.3,lift=.5,look=(.4,.1)); b.face(open=.14,wide=.8,brow=11,look=(-.5,.1)); view(12.9,2.55)
def search():                                                 # 6 his eye behind the magnifying glass
    new(False); p=place(lolo(),0,0,0); h=p.reach(1,(1.02,-1.45,1.02),(1,.2,-.7)); p.reach(0,(-1.45,-.5,2.05),(-1,.1,-.1)); p.face(open=.75,wide=1.1,brow=-8,lift=.9,look=(.2,.4)); p.neck.rotation_euler=(rad(2),0,rad(-3))
    c=V((.34,-1.62,2.50)); ring(.86,.13,mat(K,.3),p.body,c); disc(.84,MID,c+V((0,.05,0)),p.body,0,.03); ball(.36,mat(K,.3),p.body,c+V((-.02,-.02,.02)),(1,.25,1),n=48); ball(.10,mat(W,.3,.9),p.body,c+V((.10,-.14,.15)),(1,.3,1)); setattr(box((.62,.06,.17),mat(GREY,.6),p.body,c+V((-.02,-.03,.58)),.08,'big brow'),'rotation_euler',(0,rad(8),0))
    rod(c+V((.45,0,-.80)),h+V((.10,-.08,-.38)),.15,O,p.body); ball(.15,mat(O,.4),p.body,h+V((.10,-.08,-.38))); view(9.6,-1.75,-1.95)
def talk():                                                   # 7 talk or type
    new(); m=place(lola(),-2.45,.1,10); h=m.reach(0,(-.40,-1.20,1.42),(-.8,.3,-1)); mike(h+V((0,-.10,-.02)),m.body,.74,(-14,14,0)); m.reach(1,(1.42,-.45,2.35),(1,.1,-.1)); m.neck.rotation_euler=(rad(-6),0,rad(4)); m.face(open=1.35,wide=1.2,lift=.6,look=(.1,.3),squint=.1)
    b=place(son(),2.45,.75,-6); box((3.5,1.5,1.0),mat(C,.6),None,(2.45,-.95,.45),.2,'table',6); k=empty('keys',None,(2.45,-1.05,0)); k.rotation_euler=(rad(24),0,rad(-4)); box((4.1,2.1,.42),mat(K,.45),k,(0,.05,1.02),.2,'board',6)
    for r in range(3):
        n=(6,5,4)[r]
        for i in range(n): box((.53,.53,.34),mat(O if (r,i)==(1,2) else C,.55),k,(-1.62+(r*.32)+i*.65,.68-r*.63,1.32),.11,'key',4)
    b.reach(0,(-.72,-1.62,.45),(-1,.2,-.2)); b.reach(1,(.72,-1.55,.72),(1,.2,-.2)); b.neck.rotation_euler=(rad(13),0,rad(4)); b.face(open=.5,wide=1.0,look=(0,-.6),brow=8); view(12.3,3.0)
# ------------------------------------------------------------------------------------------------------------ trivia
def santa(p): p.bun.hide_render=True; h=p.neck; ring(.78,.22,mat(W,.9),h,(0,.02,1.50),(0,0,0)); tube(.80,.95,mat(O,.75),h,(.02,.02,1.92),r2=.44); t=tube(.45,.85,mat(O,.75),h,(.24,.02,2.58),r2=.16); t.rotation_euler.y=rad(38); ball(.26,mat(W,.9),h,(.66,.02,2.82))
def xmas():                                                   # 8 the first text message
    new(False); o=ball(14,mat(W,.9),None,(-1.5,2.2,-13.75),(1,1,1),n=256); m=place(lola(shoes=O),1.75,-.6,-12,-.50); santa(m); m.reach(0,(-.95,-1.15,1.85),(-1,.1,-.5)); q=phone(m.body,(-1.0,-1.42,2.10),1.0,1.86,'#FFFFFF',.95,False); q.rotation_euler=(rad(-8),rad(-6),rad(12)); disc(.20,O,(0,-.115,.05),q,.9,.02); m.reach(1,(1.45,-.40,2.45),(1,.1,-.1)); m.neck.rotation_euler=(rad(-3),0,rad(-8)); m.face(open=1.2,wide=1.35,look=(-.45,0),lift=.5)
    confetti(75,5,(-6,6,1.2,13),lambda x,z:abs(x-1.6)<1.9 and z<6.6,(W,),(.06,.09,.13)); view(12.4,2.5)
def brick(parent,loc,rot,k=1,col=C):
    e=empty('brick',parent,loc); e.rotation_euler=tuple(rad(a) for a in rot); e.scale=(k,)*3; box((1.75,1.15,4.6),mat(col,.55),e,(0,0,0),.26,'brick',6); tube(.17,1.7,mat(K,.45),e,(-.55,.15,2.95),r2=.13); ball(.17,mat(K,.45),e,(-.55,.15,3.80)); box((1.2,.08,.62),mat(K,.3),e,(0,-.58,1.20),.05); [box((.13,.06,.40),mat(K,.6),e,(x,-.57,1.88),.03) for x in (-.4,-.2,0,.2,.4)]
    [box((.34,.16,.27),mat(O if (r,c)==(3,2) else K,.5),e,((c-1)*.46,-.60,.48-r*.42),.07) for r in range(4) for c in range(3)]; [box((.10,.06,.10),mat(K,.6),e,(x,-.57,-1.72),.03) for x in (-.3,-.1,.1,.3)]; return e
def heavy():                                                  # 9 the first cellphone was a brick
    new(); p=place(lolo(),0,0,-6); p.leg[0].rotation_euler=(rad(-6),rad(15),0); p.leg[1].rotation_euler=(rad(-6),rad(-15),0); p.body.location.z=1.40; p.body.rotation_euler.x=rad(4); p.reach(0,(-1.25,-.30,2.95),(-1,-.1,.1)); p.reach(1,(1.25,-.30,2.95),(1,-.1,.1)); p.neck.location.z=1.60; p.neck.rotation_euler=(rad(10),0,rad(3)); p.face(open=.34,wide=1.35,brow=20,squint=.55,red=.20,teeth=True)
    brick(None,(-.20,-.15,5.15),(0,96,0),1.18); drops((0,-.7,3.7),None,0); [setattr(ball(.15,mat(W,.2,.9),None,(x,-1.0,z),(.78,.78,1.3),n=24),'visible_shadow',False) for x,z in ((1.85,3.6),(2.35,2.9),(-1.95,3.3),(-2.45,2.6))]; view(12.2,1.5)
def king():                                                   # 10 the king the little blue sign is named after
    new(); T=mat(C,.6); box((3.5,.7,6.6),T,None,(0,1.35,3.3),.34,'back',8); [ball(.34,mat(Y,.4),None,(x,1.35,6.75)) for x in (-1.45,1.45)]; ball(.46,mat(Y,.4),None,(0,1.35,6.85)); box((3.5,2.5,1.5),T,None,(0,.2,.95),.26,'seat',8); [box((.62,2.5,1.25),T,None,(x,.05,2.2),.24,'arm',8) for x in (-1.72,1.72)]; [ball(.33,mat(Y,.4),None,(x,-1.15,2.70)) for x in (-1.72,1.72)]
    p=place(lolo(),0,.15,0); seated(p,-82,1.78); h=p.neck; g=mat(Y,.35); tube(.80,.42,g,h,(0,.02,1.62),r2=.90)
    for i in range(8): a=rad(i*45+22.5); x,y=.86*math.cos(a),.86*math.sin(a); o=tube(.29,.60,g,h,(x,y+.02,2.08),r2=.03,n=24); ball(.12,mat(O,.4),h,(x,y+.02,2.42))
    arc(0,.80,1.02,8,172,.10,K,.05,h); [disc(.46,K,(s*.93,.05,.72),h,0,.34,(0,90,0),.08) for s in (-1,1)]; [disc(.24,O,(s*1.11,.05,.72),h,0,.06,(0,90,0)) for s in (-1,1)]
    k=mat(Y,.7); box((2.3,.30,2.3),k,p.body,(0,.62,.75),.14,'cape'); [box((.52,.55,1.0),k,p.body,(s*.62,-.30,1.42),.18,'lapel') for s in (-1,1)]; ring(.70,.20,mat(W,.9),p.body,(0,0,1.70),(0,0,0))
    q=p.reach(1,(1.30,-1.25,1.35),(1,.2,-.6)); rod(q+V((.05,-.2,-1.5)),q+V((.05,-.2,1.75)),.10,K,p.body); ball(.34,mat(O,.4),p.body,q+V((.05,-.2,1.95))); p.reach(0,(-1.20,-1.15,.72),(-1,.2,-.4)); p.neck.rotation_euler=(rad(-2),0,rad(5)); p.face(open=1.0,wide=1.15,lift=.5,squint=.12); view(12.9,1.6)
# ------------------------------------------------------------------------------------------------------------ events
def lesson():                                                 # 11 a class for lolos and lolas
    new(False); box((7.7,.40,4.35),mat(K,.6),None,(.95,3.2,5.30),.36,'board',8); [box((.30,.30,4.0),mat(C,.6),None,(x,3.35,1.6),.1) for x in (-1.9,3.8)]; mark('tl',(-2.9,3.0,7.47)); mark('br',(4.8,3.0,3.13)); mark('floor',(0,3.4,0))
    b=place(son(shoes=W),-3.55,1.15,24,0,.95); b.finger.hide_render=False; b.reach(1,(1.45,-.55,2.35),(1,.1,-.4)); b.reach(0,(-1.12,-.35,-.05)); b.neck.rotation_euler=(rad(-3),0,rad(-14)); b.face(open=1.0,wide=1.25,brow=-4,lift=.3)
    for i,(p,x,t,a) in enumerate(((lola(),-1.75,172,None),(lolo(),.85,184,None),(Person('long',O,LIGHT,GREY,K,W),3.35,190,(-1.42,-.4,2.60)))): place(p,x,-2.9,t,-2.75,1.05); p.neck.rotation_euler=(rad(-10),0,rad((-8,6,10)[i])); a and p.reach(0,a,(-1,.1,-.1))
    view(12.6,1.1,.1)
def number(n):                                                # 12 days to go
    def f():
        new(); word(n,6.3,(-1.35,.7,.24),Y,.75,.14,.13); m=place(lola(shoes=O),2.75,-.7,-20); m.reach(0,(-1.45,-.30,2.05),(-1,.1,-.1)); m.reach(1,(1.45,-.35,2.62),(1,.1,-.1)); m.neck.rotation_euler=(rad(-6),0,rad(5)); m.face(open=1.4,wide=1.35,lift=.5,squint=.1); m.leg[0].rotation_euler.y=rad(7); m.leg[1].rotation_euler.y=rad(-7)
        confetti(60,int(n)+6,(-6,6,.8,12.5),lambda x,z:(abs(x+1.25)<2.6 and z<7.4) or (abs(x-2.8)<1.8 and z<6.4) or (z>7.9 and x<3.4),(O,C,O)); view(12.8,2.45)
    return f
def line():                                                   # 13 photos on a string
    new(False); cord([(-6.4,.35,8.55),(-3.2,.35,7.85),(0,.35,7.62),(3.2,.35,7.85),(6.4,.35,8.55)],.055,K)
    for i,(x,z,a,k) in enumerate(((-2.55,5.42,-5,1.32),(2.05,5.62,4,1.20))):
        e=empty('card',None,(x,0,z)); e.rotation_euler.y=rad(a); e.scale=(k,)*3; box((3.15,.09,3.75),mat(W,.8),e,(0,0,0),.10,'card',5); [box((.20,.30,.66),mat(Y,.5),e,(q,-.02,1.92),.07) for q in ((0,))]; mark(f'c{i}',(x,-.05,z)); mark(f't{i}',e.matrix_basis@V((-1.36,-.05,1.66))); mark(f'b{i}',e.matrix_basis@V((1.36,-.05,-1.06)))
    m=place(lola(),2.05,-1.0,-6,-3.35,1.12); m.reach(1,(1.42,-.35,2.62),(1,.1,-.1)); m.reach(0,(-1.30,-.55,2.35),(-1,.1,-.2)); m.neck.rotation_euler=(rad(-9),0,rad(8)); m.face(open=1.2,wide=1.3,look=(.1,.4),lift=.6)
    b=place(kid(top=C),-1.35,-.6,10,-2.75,.92); b.reach(1,(1.40,-.35,2.60),(1,.1,-.1)); b.reach(0,(-1.12,-.4,.1)); b.neck.rotation_euler=(rad(-14),0,rad(8)); b.face(open=1.0,wide=1.2,look=(.2,.5),lift=.3); view(13.0,2.2)
# ------------------------------------------------------------------------------------------------------------ wins
def medal():                                                  # 14 she did it
    new(); tube(2.35,.95,mat(Y,.6),None,(0,0,.475),n=96); tube(2.55,.30,mat(W,.6),None,(0,0,.95),n=96); m=place(lola(top=O,shoes=W),0,-.1,0,1.10); m.reach(0,(-1.45,-.35,2.62),(-1,.1,-.1)); m.reach(1,(1.45,-.35,2.62),(1,.1,-.1)); m.neck.rotation_euler=(rad(-6),0,rad(4)); m.face(open=1.45,wide=1.4,lift=.5,squint=.15)
    [rod((s*.52,-.52,1.55),(0,-.80,.62),.13,K,m.body) for s in (-1,1)]; e=empty('medal',m.body,(0,-.92,.30)); e.rotation_euler.x=rad(-4); disc(.74,Y,(0,0,0),e,0,.22,bev=.07); disc(.50,W,(0,-.115,0),e,0,.04); disc(.24,O,(.07,-.145,.07),e,.9,.04)
    confetti(70,11,(-6,6,.6,12.2),lambda x,z:abs(x)<2.5 and z<8 or z>8.6 and x<3.2 or z<1.6,(Y,O,K)); view(12.3,2.0)
def juggle():                                                 # 15 six things to learn
    new(); m=place(lola(),0,0,0); m.reach(0,(-1.40,-.75,1.25),(-1,.1,-.6)); m.reach(1,(1.40,-.75,1.25),(1,.1,-.6)); m.neck.rotation_euler=(rad(-13),0,rad(-4)); m.face(open=.95,wide=1.2,look=(0,.7),lift=.8); m.leg[0].rotation_euler.y=rad(6); m.leg[1].rotation_euler.y=rad(-6)
    for i,(n,c) in enumerate(zip(('photo','video','wifi','letters','volume','clock'),(O,K,W,O,K,W))):
        a=rad(172-i*32.8); e=empty('coin',None,(3.6*math.cos(a),-.55,3.35+3.35*math.sin(a))); e.rotation_euler=(0,rad((i-2.5)*9),rad((i-2.5)*-7)); disc(.98,c,(0,0,0),e,0,.30,bev=.09); pic(n,1.75,(0,-.166,0),e,col=Y if c==K else K)
    view(12.9,4.35)
# ------------------------------------------------------------------------------------------------------------ little problems
def tilt():                                                   # 16 the screen turned sideways (made wide, turned later)
    new(True,1350,1080); f=phone(None,(-3.05,.4,3.0),2.75,5.2,'#FFFFFF',.92,False); f.rotation_euler=(0,rad(90),0); f.location=(-2.5,.5,1.55); arc(-2.5,1.55,.78,-50,235,.12,O,.02); o=tube(.36,.55,mat(O,.5),None,(-2.5+.78*math.cos(rad(-62)),.02,1.55+.78*math.sin(rad(-62)))); o.rotation_euler=(0,rad(-62+0),0); o.scale=(1,.4,1); o.data.materials[0]=mat(O,.5); bpy.data.objects.remove(o)
    t=bmesh.new(); vs=[t.verts.new(p) for p in ((-.34,0,.02),(.34,0,.02),(0,0,-.52))]; t.faces.new(vs); a=obj('tip',t,mat(O,.5),None,(-2.5+.78*math.cos(rad(-50)),.0,1.55+.78*math.sin(rad(-50))),False); a.rotation_euler.y=rad(50+0); a.modifiers.new('s','SOLIDIFY').thickness=.2
    m=place(lola(),2.6,-.3,-26); m.reach(1,(.92,-.55,3.05),(1,.1,-.3)); m.reach(0,(-1.05,-.95,.75),(-1,.1,-.4)); m.neck.rotation_euler=(0,rad(-24),rad(-6)); m.face(open=.18,wide=.8,look=(-.5,-.1),lift=.9,brow=-14); view(8.9,.95,.15)
def heap():                                                   # 17 the phone is full
    s,cam=new(); m=place(son(),0,.1,-4,1.0,1.05); m.reach(0,(-1.42,-.50,2.55),(-1,.1,-.1)); m.reach(1,(1.30,-.55,2.50),(1,.1,-.1)); m.neck.rotation_euler=(rad(-4),0,rad(7)); m.face(open=.75,wide=1.15,brow=-17,lift=.7,look=(0,.2)); q=phone(m.body,(1.34,-.78,3.05),.95,1.75,'#FFFFFF',.95,False); q.rotation_euler=(rad(-6),rad(8),rad(-6)); disc(.24,O,(0,-.105,0),q,.9,.02)
    rn=random.Random(7); R0,R1,H=4.9,1.35,3.05; tube(R0,H,mat(A,.8),None,(0,.3,H/2),r2=R1,n=64); slope=math.degrees(math.atan2(H,R0-R1))
    for i in range(330):                                        # a hill, covered from the bottom to the top
        t=(i/330)**.80; a=rn.uniform(-172,-8) if i%6 else rn.uniform(-200,20); d=R0+(R1-R0)*t; z=H*t+rn.uniform(.05,.30); at=(d*math.cos(rad(a)),.3+d*math.sin(rad(a)),z); k=rn.random(); c=rn.choice((Y,Y,O,K,W,C)); e=empty('it',None,at); e.rotation_euler=(rad(-(90-slope)*.55+rn.uniform(-22,22)),rad(rn.uniform(-34,34)),rad(a+90)*.8)
        if k<.64: o=box((1.12,.13,1.12),mat(W,.7),e,(0,0,0),.05,'photo',3); box((.94,.02,.94),mat(rn.choice((Y,C,O)),.7),o,(0,-.062,0),.01,'in',2); pic('photo' if rn.random()<.55 else 'play',1.15,(0,-.075,0),o,col=K)
        elif k<.86: q=rn.uniform(.55,.90); box((q,q,q),mat(c,.6),e,(0,0,0),.13,'box',4)
        else: ball(rn.uniform(.30,.46),mat(c,.5),e,(0,0,0),n=36)
    view(12.2,1.35)
def bell(loc,k,rot,col=Y): e=empty('bell',None,loc); e.scale=(k,)*3; e.rotation_euler=(rad(-8),rad(rot),0); g=mat(col,.4); ball(.56,g,e,(0,0,.34),n=48); tube(.80,.95,g,e,(0,0,-.12),r2=.555,n=64); ring(.80,.12,g,e,(0,0,-.60),(0,0,0)); ball(.22,mat(O if col!=O else K,.4),e,(0,0,-.80)); ring(.15,.06,g,e,(0,0,1.0)); [arc(0,.05,R,a-22,a+22,.055,W,-.05,e,8) for R,a in ((1.25,8),(1.25,172))]; return e
def bells():                                                  # 18 too many pings
    new(); p=place(lolo(top=C,shoes=O,legs=O),0,0,0); p.reach(0,(-1.02,-.18,2.42),(-1,-.1,-.5)); p.reach(1,(1.02,-.18,2.42),(1,-.1,-.5)); p.neck.rotation_euler=(rad(7),0,0); p.face(open=.42,wide=1.5,brow=22,squint=.80,teeth=True); [setattr(bell(q,k,r),'name','bell') for q,k,r in (((-3.05,.2,5.55),1.02,-24),((3.0,.0,5.85),1.12,22),((0,1.0,7.15),.92,-6),((-3.55,-.4,2.55),.92,-14),((3.55,-.3,2.75),.86,16))]
    for o in bpy.data.objects:
        if o.parent and o.parent.name.startswith('bell'): o.visible_shadow=False
    view(12.4,1.6)
# ------------------------------------------------------------------------------------------------------------ and more
def oldies():                                                 # 19 my first cellphone was a ...
    new(); brick(None,(-2.95,.6,2.55),(-4,0,14),.98); e=empty('bar',None,(.35,.2,2.05)); e.rotation_euler=(rad(-5),0,rad(-4)); box((1.75,.72,4.05),mat(K,.45),e,(0,0,0),.36,'bar',8); box((1.30,.06,1.05),mat(Y,.4,.9),e,(0,-.36,.95),.10); [disc(.10,K,(-.35+.35*i,-.40,.95),e,0,.04) for i in range(3)]; box((.62,.10,.22),mat(O,.5),e,(0,-.37,.12),.09); [box((.36,.12,.22),mat(C,.5),e,((c-1)*.46,-.37,-.32-r*.36),.09) for r in range(4) for c in range(3)]
    f=empty('flip',None,(3.15,-.1,1.30)); f.rotation_euler=(rad(-6),0,rad(-18)); box((1.72,.46,2.25),mat(O,.5),f,(0,0,0),.20,'low',6); u=empty('up',f,(0,0,1.15)); u.rotation_euler.x=rad(12); box((1.72,.36,2.15),mat(O,.5),u,(0,0,1.06),.18,'top',6); box((1.22,.05,1.20),mat(W,.4,.92),u,(0,-.18,1.10),.08); tube(.20,1.45,mat(K,.4),f,(0,-.02,1.12),(0,rad(90),0)); [box((.36,.10,.24),mat(W,.5),f,((c-1)*.46,-.24,.42-r*.38),.08) for r in range(4) for c in range(3)]; tube(.10,.75,mat(K,.4),u,(.66,.05,2.35)); [disc(.09,K,(-.25+.25*i,-.215,1.10),u,0,.03) for i in range(3)]
    k=place(kid(top=W),.35,1.9,0,2.62,.86); k.reach(0,(-.95,-1.05,1.55),(-1,.2,-.5)); k.reach(1,(.95,-1.05,1.55),(1,.2,-.5)); k.neck.rotation_euler=(rad(12),0,rad(7)); k.face(open=.28,wide=.75,look=(-.4,-.6),lift=1.0,brow=-10); view(12.4,2.9,.1)
def get():                                                    # 20 come and get it
    new(); f=phone(None,(0,.55,3.95),4.15,7.75,'#FFFFFF',.93,False); [disc(r,c,(x,-.42-.03*i,4.55+z),f and None,g,.05) for i,(r,c,g,x,z) in enumerate(((1.28,O,.95,0,0),(.76,W,.95,0,0),(.33,O,.95,.13,.13)))]; [setattr(o,'visible_shadow',False) for o in list(bpy.data.objects)[-3:]]
    m=place(lola(),-2.35,-1.35,12); m.reach(0,(-1.45,-.35,2.62),(-1,.1,-.1)); m.reach(1,(1.15,-.35,.02)); m.neck.rotation_euler=(rad(-3),0,rad(4)); m.face(open=1.25,wide=1.3,lift=.5); b=place(kid(top=C),2.35,-1.55,-12,0,.80); b.reach(1,(1.45,-.35,2.62),(1,.1,-.1)); b.reach(0,(-1.12,-.35,-.02)); b.neck.rotation_euler=(rad(-6),0,rad(-4)); b.face(open=1.2,wide=1.3,lift=.3)
    p=place(lolo(),0,1.35,0,5.05); p.reach(0,(-1.10,-1.25,1.42),(-1,.2,.2)); p.reach(1,(1.42,-.40,2.45),(1,.1,-.1)); p.neck.rotation_euler=(rad(5),0,rad(-4)); p.face(open=1.05,wide=1.2,lift=.5); view(14.6,2.2)
def cover():                                                  # the wide picture at the top of the Facebook page: the kid shows the step, she does it, he cheers. the steps run out of the bottom of the picture
    new(False,1640,924); w=_mat(W,.7,name='white step'); n=w.node_tree.nodes['Principled BSDF']; n.inputs['Emission Color'].default_value=lin(W); n.inputs['Emission Strength'].default_value=.24
    g=_mat('#FFA82E',.8,name='soft step'); n=g.node_tree.nodes['Principled BSDF']; q=lin('#FFA82E'); n.inputs['Specular IOR Level'].default_value=.1; n.inputs['Emission Color'].default_value=q; n.inputs['Emission Strength'].default_value=.50; n.inputs['Base Color'].default_value=tuple(v*.58 for v in q[:3])+(1,)
    for i,(x0,x1,z,c) in enumerate(((-4.62,-1.52,-.62,W),(-1.50,1.55,0,K),(1.57,6.4,.62,A))): box((x1-x0,3.0,9),w if c==W else g if c==A else mat(c,.6),None,((x0+x1)/2,.35,z-4.5),.20,'step',8); mark(f'n{i}',((-3.07,.02,3.12)[i],-1.15,z)); mark(f'e{i}',(x1,-1.15,z))
    b=place(Person('kid',C,MID,DARK,K,O),-3.02,-.25,20,-.62,.86); b.finger.hide_render=False; b.reach(1,(1.36,-.85,2.40),(1,.3,-.9)); b.reach(0,(-1.12,-.35,-.02)); b.neck.rotation_euler=(rad(-10),0,rad(8)); b.face(open=1.0,wide=1.2,lift=.4,look=(.5,.35))
    m=place(lola(shoes=O),.06,-.15,-4); m.reach(0,(-1.02,-1.02,.45),(-1,.1,-.6)); q=phone(m.body,(-.44,-1.14,.84),1.08,1.96,'#FFFFFF',.95,False); q.rotation_euler=(rad(-10),rad(-6),rad(6)); [disc(r,c,(x,-.125-.012*i,z),q,.9,.02) for i,(r,c,x,z) in enumerate(((.34,O,0,.05),(.20,W,0,.05),(.09,O,.04,.09)))]
    m.finger.hide_render=False; m.reach(1,(.26,-1.52,.82),(1,-.1,-.45)); m.neck.rotation_euler=(rad(4),0,rad(-9)); m.face(open=1.15,wide=1.3,look=(-.35,-.45),lift=.6)
    p=place(lolo(shoes=O),3.12,-.1,-8,.62); p.reach(0,(-1.42,-.40,2.45),(-1,.1,-.1)); p.reach(1,(1.42,-.40,2.55),(1,.1,-.1)); p.neck.rotation_euler=(rad(-4),0,rad(-9)); p.face(open=1.25,wide=1.3,lift=.6,look=(-.4,-.1)); p.leg[0].rotation_euler.y=rad(6); p.leg[1].rotation_euler.y=rad(-6)
    H=924/79; z=(612-462)/79; d,up=30,2.2; cam=bpy.context.scene.camera; aim(cam,(0,-d,z+up),(0,0,z),36*math.hypot(d,up)/H); cam.data.shift_x=-364/924
ALL=dict(plane=plane,dots=dots,wifi=wifi,button=button,truth=truth,search=search,talk=talk,xmas=xmas,heavy=heavy,king=king,lesson=lesson,three=number('3'),two=number('2'),one=number('1'),line=line,medal=medal,juggle=juggle,tilt=tilt,heap=heap,bells=bells,oldies=oldies,get=get,cover=cover)
for j in JOBS or list(ALL):
    PT.clear(); ALL[j](); s=bpy.context.scene; cam=s.camera; r=s.render; r.resolution_percentage=int(PCT); bpy.context.view_layer.update(); r.engine='CYCLES'; c=s.cycles; c.samples=int(SAMPLES); c.use_denoising=True; c.max_bounces=6; c.use_adaptive_sampling=True
    try: q=bpy.context.preferences.addons['cycles'].preferences; q.compute_device_type='METAL'; q.get_devices(); [setattr(d,'use',d.type=='METAL') for d in q.devices]; c.device='GPU'
    except Exception as x: print('no graphics chip:',x)
    for m in bpy.data.materials:                                # what shines by itself keeps its full brightness
        b=m.node_tree and m.node_tree.nodes.get('Principled BSDF')
        if b and not m.get('kept') and not b.inputs['Emission Strength'].is_linked: b.inputs['Emission Strength'].default_value/=EXP; m['kept']=1
    r.film_transparent=True; s.view_settings.exposure=math.log2(EXP); r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'; r.filepath=f'{OUT}/{j}.png'; bpy.ops.render.render(write_still=True)
    w,h=r.resolution_x,r.resolution_y; json.dump({k:[round(p[0]*w,1),round((1-p[1])*h,1)] for k,p in ((k,world_to_camera_view(s,cam,v)) for k,v in PT.items())},open(f'{OUT}/{j}.json','w')); print('DONE',j,flush=True)
