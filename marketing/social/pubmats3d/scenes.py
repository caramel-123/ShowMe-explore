# The 3D sets of the pubmats, in the two colours of the logo. The yellow is the logo's #FFD60A, the orange is #FFA804, a softer point on the logo's own gradient; other colours are small touches (clothes, props).
# The soft mix: white and yellow lead, orange is only a dot, a shoe or a button, and the other colours are pastel.
# blender -b --factory-startup --python scenes.py -- <out folder> <icons folder> <bold font> <size in %> <draft|final> scene scene ...
# Most sets come out as a cut-out with its own soft shadow, so the colour, the big dots and the words behind it stay editable in Figma.
import sys,os,json; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[HERE,HERE+'/../../hook']
import people3d as P3, random
B,SKY,PINK,GREEN,PALE,ICE='#8DB5FF','#D6E7FF','#FFA6C6','#7FD8B0','#DDE1EA','#BFD9FF'
P3.O='#FFA804'; P3.A=B; P3.C=P3.W; P3.LIGHT,P3.MID,P3.DEEP='#F8C0AC','#C98771','#855445'       # no amber, no cream, and skin that does not read as orange
_mat=P3.mat; SWAP={'#D8D2C6':'#D3D7E0','#E9E3D6':PALE,'#C9C6BF':'#C9CDD8','#D9D6D0':'#D5D8E0'}
def mat(col,rough=.5,glow=0,name=None):                     # yellow and orange shine a little by themselves, so shade does not turn them into another orange
    own=col in (P3.Y,P3.O); m=_mat(SWAP.get(col,col),1.0 if own else rough,1.0 if own and glow else glow,name)
    if own and not name and not m.get('flat'):
        b=m.node_tree.nodes['Principled BSDF']; c=P3.lin(col); b.inputs['Specular IOR Level'].default_value=0; m['flat']=1
        if not glow: b.inputs['Emission Color'].default_value=c; b.inputs['Emission Strength'].default_value=.66; b.inputs['Base Color'].default_value=tuple(v*.36 for v in c[:3])+(1,)
    return m
P3.mat=mat
from people3d import *
from bpy_extras.object_utils import world_to_camera_view
OUT,ICONS,FONT,PCT,MODE=sys.argv[sys.argv.index('--')+1:][:5]; JOBS=sys.argv[sys.argv.index('--')+6:]; PT={}; EXP=.76   # EXP: a little less light, so that the yellow stays the yellow of the logo
def hero(top=Y): return Person('mother',top,LIGHT,GREY,K,O)
def son(top=ICE): return Person('son',top,MID,DARK,B,W)
def lolo(top=B): p=Person('grandpa',top,MID,GREY,K if top!=K else O,W); return p
def place(p,x,y,turn=0,z=0,size=1): p.root.location=(x,y,z); p.root.rotation_euler.z=rad(turn); p.root.scale=(size,)*3; return p
def new(world='#FFFFFF',amount=.66,catch=True,w=1080,h=1350):
    s,cam=start(w,h,world,amount,32); s['cut']=True
    if catch: f=box((200,200,.2),mat('#FFFFFF',.9,name='floor'),None,(0,0,-.1),0,'floor'); f.is_shadow_catcher=True
    return s,cam
def studio(k=1): light('AREA',(-6,-9,11),(0,0,2.5),1130*k,2.4,'#FFFFFF'); light('AREA',(8,-6,6),(0,0,3),230*k,7,'#FFFFFF'); light('AREA',(3,8,8),(0,0,4),500*k,4,'#FFFFFF')
def disc(r,col,loc,parent=None,glow=0,depth=.08,rot=(90,0,0)): return tube(r,depth,mat(col,.5,glow),parent,loc,tuple(rad(a) for a in rot),n=96)
def pic(name,size,loc,parent=None,rot=(90,0,0)):             # one of our icons, printed on something
    bpy.ops.mesh.primitive_plane_add(size=1); o=bpy.context.object; o.scale=(size,size,1); o.parent=parent; o.location=loc; o.rotation_euler=tuple(rad(a) for a in rot); m=bpy.data.materials.new('pic '+name); m.use_nodes=True; n=m.node_tree; b=n.nodes['Principled BSDF']; t=n.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(f'{ICONS}/{name}.png'); n.links.new(t.outputs[0],b.inputs['Base Color']); n.links.new(t.outputs[1],b.inputs['Alpha']); n.links.new(t.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=1/EXP; n.links.remove(b.inputs['Base Color'].links[0]); b.inputs['Base Color'].default_value=(0,0,0,1); b.inputs['Specular IOR Level'].default_value=0; o.data.materials.append(m); o.visible_shadow=False; return o
def tile(col,loc,size=2.1,icon=None,turn=0,depth=.75,k=.72): e=empty('tile',None,loc); e.rotation_euler.z=rad(turn); box((size,depth,size),mat(col,.55),e,(0,0,size/2),size*.21,'tile',8); icon and pic(icon,size*k,(0,-depth/2-.012,size/2),e); return e
def word(txt,h,loc,col,deep=.35):
    c=bpy.data.curves.new('t','FONT'); c.body=txt; c.font=bpy.data.fonts.load(FONT); c.size=h/.70; c.extrude=deep; c.bevel_depth=.07; c.bevel_resolution=4; c.resolution_u=24; c.align_x='CENTER'; c.materials.append(mat(col,.45)); o=bpy.data.objects.new('t',c); bpy.context.scene.collection.objects.link(o); o.location=loc; o.rotation_euler=(rad(90),0,0); return o
def cord(pts,r,col): c=bpy.data.curves.new('cord','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=5; q=c.splines.new('NURBS'); q.points.add(len(pts)-1); [setattr(a,'co',(*p,1)) for a,p in zip(q.points,pts)]; q.use_endpoint_u=True; q.order_u=4; c.materials.append(mat(col,.5)); o=bpy.data.objects.new('cord',c); bpy.context.scene.collection.objects.link(o); return o
def slab(w,h,loc,turn=0,screen=W,glow=.9,dots=False): p=phone(None,loc,w,h,screen,glow,dots); p.rotation_euler.z=rad(turn); return p
def shines(at,parent=None,r=.36,col=O): [disc(r*k,c,(at[0],at[1]-.012*i,at[2]),parent,g,.02) for i,(k,c,g) in enumerate(((1.75,Y,.95),(1,col,.95)))]
def mark(name,at): PT[name]=V(at)
# ------------------------------------------------------------------------------------------------------------ the sets
def push():                                                   # 1 the volume button is as big as she is
    s,cam=new(); studio(); f=slab(3.7,6.6,(1.75,0,3.32),14,'#FFFFFF',.92); S=lambda z,l,c,y:box((.34,.05,l),mat(c,.5,.6),f,(0,y,z),.02)
    box((.42,.04,3.6),mat('#E9E3D6',.6,.92),f,(0,-.36,-.35),.018); box((.42,.05,2.3),mat(Y,.6,.97),f,(0,-.37,-1.0),.02); disc(.46,O,(0,-.40,.15),f,.95,.06); pic('volume',1.25,(0,-.37,2.15),f)
    b=box((.62,.46,1.15),mat(O,.4),f,(-2.02,0,-.42),.16); box((.46,.42,1.15),mat('#2A2A30',.45),f,(-1.94,0,-1.80),.14)
    m=place(hero(),-1.92,-.72,68); m.body.rotation_euler.x=rad(17); m.reach(0,(-.30,-1.52,1.40)); m.reach(1,(.30,-1.52,1.62)); m.leg[0].rotation_euler.x=rad(-24); m.leg[1].rotation_euler.x=rad(26); m.body.location.z=1.40; m.neck.rotation_euler=(rad(-14),0,rad(-34)); m.face(open=.62,wide=1.05,brow=16,squint=.30)
    aim(cam,(-.3,-19,4.4),(.02,0,4.55),53.1); cam.data.shift_y=.061
def quiz():                                                   # 2 three buttons, one question
    s,cam=new(); studio(); [tile(Y,(x,-.4,0),2.35,i,t) for x,i,t in ((-2.65,'video',7),(0,'camera',0),(2.65,'photo',-7))]
    p=place(lolo(),0,1.35,0,.0); p.reach(0,(-.30,-.98,1.30)); p.reach(1,(.36,-.62,1.98),(1,.2,-.6)); p.neck.rotation_euler=(rad(9),0,rad(9)); p.face(open=.10,wide=.7,look=(-.35,-.55),brow=-9,lift=.8)
    [mark(f'n{i+1}',(x,-.9,-.02)) for i,x in enumerate((-2.65,0,2.65))]; aim(cam,(0,-19,4.2),(0,0,4.05),63)
def room():                                                   # 3 "I think I deleted the internet"
    s,cam=new('#FFFFFF',.7); studio(.95); mark('wall',(0,4.2,0)); mark('skirt',(0,4.2,.55)); q=box((1.25,.5,1.2),mat(B,.8),None,(1.05,1.05,2.05),.24,'cushion',8); q.rotation_euler=(rad(-12),rad(14),rad(-6))
    box((5.0,1.6,3.1),mat(C,.85),None,(-.2,2.3,1.95),.55,'sofa',8); box((4.2,2.2,1.3),mat(C,.85),None,(-.2,1.2,.85),.4,'seat',8); [box((1.0,2.6,2.1),mat(C,.85),None,(x,1.3,1.1),.42,'arm',8) for x in (-2.75,2.35)]
    m=place(hero(),-.55,.65,-6,.02); m.body.location.z=1.62; m.root.location.z=.12
    for l,a in zip(m.leg,(-82,-80)): l.rotation_euler.x=rad(a); l.location.z=1.62
    m.reach(0,(-.62,-1.18,.62)); m.reach(1,(.98,-1.10,1.72),(1,.2,-.5)); m.neck.rotation_euler=(rad(4),rad(-5),rad(-10)); m.face(open=.13,wide=1.25,look=(.45,.0),brow=-17,lift=.9)
    ph=phone(m.body,(-.55,-1.40,.80),.85,1.58,'#1B1A1D',.4,False); ph.rotation_euler=(rad(-22),0,rad(8)); bpy.context.view_layer.update(); h=m.body.matrix_world@V((.98,-1.32,1.98))
    box((.40,.30,.46),mat(K,.4),None,h,.09); [box((.07,.07,.26),mat('#D9D6D0',.25),None,h+V((x,0,.34)),.015) for x in (-.09,.09)]
    r=V((2.75,-1.15,0)); box((1.75,1.1,.42),mat(K,.4),None,r+V((0,0,.25)),.12); [tube(.055,1.5,mat(K,.5),None,r+V((x,.35,1.05)),(0,rad(t),0)) for x,t in ((-.62,-9),(.62,9))]; [disc(.07,GREEN,(r.x-.45+.3*i,r.y-.56,.27),None,.9) for i in range(4)]
    cord([h+V((0,0,-.2)),h+V((.05,-.1,-.9)),h+V((.35,-.4,-2.6)),(1.15,-2.0,.07),(.35,-2.5,.07),(1.3,-2.75,.07),(2.2,-2.2,.07),(2.9,-1.9,.10),(2.75,-1.6,.22)],.06,K)
    tube(.09,4.6,mat(K,.4),None,(3.35,3.2,2.3)); tube(1.02,1.15,mat('#FFFFFF',.6,1.3),None,(3.35,3.2,5.0),r2=.64)
    mark('mouth',m.body.matrix_world@V((-.2,-.7,2.3))); aim(cam,(.25,-17.5,4.4),(.25,0,4.15),60)
def year():                                                   # 4 the zero of the new year is the dot
    s,cam=new('#FFFFFF',.35); studio(1.1); [word(t,4.7,(x,.6,.10),Y) for t,x in (('2',-5.35),('2',2.35),('7',5.35))]
    ball(2.02,mat(Y,.38),None,(-1.5,.4,2.02),n=96); disc(1.12,W,(-1.5,-1.44,2.02),None,.9,.5); disc(.50,O,(-1.5,-1.72,2.02),None,.95,.06); m=place(hero(),-1.5,.4,-8,3.98); m.reach(0,(-1.45,-.35,2.62),(-1,.1,0)); m.reach(1,(1.45,-.35,2.62),(1,.1,0)); m.leg[0].rotation_euler.y=rad(9); m.leg[1].rotation_euler.y=rad(-9); m.neck.rotation_euler=(rad(-7),0,rad(5)); m.face(open=1.35,wide=1.4,lift=.5,squint=.15)
    b=place(son(),2.5,.55,-14,2.98); [setattr(l.rotation_euler,'x',rad(a)) for l,a in zip(b.leg,(-78,-70))]; b.reach(0,(-1.05,.05,.12)); b.reach(1,(1.30,-.60,2.50),(1,.1,-.1)); b.neck.rotation_euler=(rad(-6),0,rad(-12)); b.face(open=1.1,wide=1.3,brow=-4); rn=random.Random(8)
    for i in range(46):
        x,z=rn.uniform(-8,8),rn.uniform(5.4,15.5)
        if abs(x+1.5)<2.3 and z<10.6 or abs(x-2.6)<2 and z<9.6 or x<2.2 and z>9.9: continue
        o=ball(rn.choice((.10,.14,.20)),mat(rn.choice((Y,Y,Y,O,PINK,ICE)),.4,1),None,(x,rn.uniform(-1,3),z),n=20); o.visible_shadow=False
    aim(cam,(0,-34,7.2),(0,0,7.7),66)
def booth():                                                  # 5 find the orange dot
    s,cam=new(); studio(); box((7.6,.35,6.4),mat(W,.7),None,(0,2.2,3.2),.17,'wall',6); disc(1.78,Y,(0,1.98,4.25),None,.92,.1); ring(1.30,.0,mat(C,.5),None,(0,1.9,4.25)).hide_render=True
    [box((1.02,2.3,.34),mat([Y,W][i%2],.7),None,(-3.36+i*1.12,1.05,6.62),.15) for i in range(7)]; [tube(.51,.34,mat([Y,W][i%2],.7),None,(-3.36+i*1.12,-.10,6.62),n=48) for i in range(7)]
    box((7.0,1.5,2.15),mat(Y,.6),None,(0,-.9,1.08),.24,'desk',6); box((7.3,1.75,.24),mat(W,.5),None,(0,-.9,2.25),.11); [disc(.27,O if i==3 else W,(-2.7+i*.9,-1.67,1.15),None,0,.06) for i in range(7)]
    m=place(hero(),-1.75,.55,10,.42); m.reach(0,(-1.30,-.65,2.42),(-1,.1,-.1)); m.reach(1,(.40,-1.34,1.12)); m.neck.rotation_euler=(0,0,rad(-6)); m.face(open=.9,wide=1.25,lift=.4); p=phone(m.body,(.42,-1.52,1.45),.80,1.48,glow=.8); p.rotation_euler=(rad(-10),0,rad(-8))
    b=place(son(),1.75,.55,-10,.42); b.reach(0,(-.45,-1.25,.95)); b.reach(1,(1.30,-.60,2.45),(1,.1,-.1)); b.neck.rotation_euler=(0,0,rad(8)); b.face(open=1.0,wide=1.25,brow=-4)
    [tube(.12,4.4,mat(W,.5),None,(x,-.35,4.4)) for x in (-3.32,3.32)]
    aim(cam,(0,-21,4.7),(0,0,4.75),56); cam.data.shift_y=-.015
def thanks():                                                 # 6 everybody looks up
    s,cam=new('#FFFFFF',.85); light('AREA',(-5,-4,17),(0,0,1),2500,2.2,'#FFFFFF'); light('AREA',(8,2,9),(0,0,2),500,7,'#FFFFFF')
    G=[(hero(),-1.45,-2.6,6,1),(son(),1.55,-2.9,-8,1),(lolo(),0,.3,0,1),(Person('long',GREEN,LIGHT,DARK,K,W),-3.7,-.1,14,1),(Person('kid',Y,MID,DARK,K,W),3.5,-1.2,-14,.74),(Person('short',PINK,DEEP,DARK,K,W),3.3,1.5,-10,1),(Person('long',Y,DEEP,DARK,B,W),-2.7,3.1,8,1),(Person('short',W,MID,DARK,K,W),.6,3.6,-4,1)]
    H=[((-1.35,-.55,2.55),(1.35,-.5,2.5)),((-1.05,-.2,-.2),(1.35,-.5,2.55)),((-1.3,-.5,2.5),(1.05,-.2,-.2)),((-1.3,-.5,2.5),(1.3,-.6,2.4)),((-1.3,-.5,2.6),(1.3,-.5,2.6)),((-1.05,-.2,-.2),(1.35,-.4,2.5)),((-1.3,-.4,2.5),(1.05,-.2,-.2)),((-1.3,-.5,2.5),(1.3,-.5,2.55))]
    for i,((p,x,y,t,z),(l,r)) in enumerate(zip(G,H)): place(p,x,y,t,0,z); p.reach(0,l,(-1,.1,-.1)); p.reach(1,r,(1,.1,-.1)); p.neck.rotation_euler=(rad(-40),0,rad((i*37)%13-6)); p.body.rotation_euler.x=rad(-7); p.face(open=1.0+.12*(i%3),wide=1.2,lift=.3)
    aim(cam,(0,-15.5,20),(-.05,1.95,1.6),56)
def icons():                                                  # 7 what the little pictures mean
    s,cam=new(catch=False); studio(.9)
    for i,n in enumerate(('wifi','bell','lock','settings','mic','battery')): x,z=(-3.62,.98)[i%2],6.95-(i//2)*2.35; t=tile(Y,(x,0,z),1.75,n,0,.6,.74); [setattr(c,'visible_shadow',False) for c in t.children]; mark(f'i{i+1}',(x+1.05,-.3,z+.875))
    b=place(son(),3.35,-.4,-24,-2.55,.92); b.reach(1,(1.18,-.35,-.1)); b.reach(0,(-.95,-1.02,1.90),(-1,.1,-.4)); b.neck.rotation_euler=(rad(-9),0,rad(-14)); b.face(open=.85,wide=1.2,look=(-.4,.5),lift=.3); aim(cam,(0,-24,5.35),(0,0,5.35),69)
def steps():                                                  # 8 ask, see the dot, tap
    s,cam=new(); studio(); Z=(1.15,2.55,3.95); X=(-3.0,0,3.0)
    for i,(x,z) in enumerate(zip(X,Z)): box((2.92,2.9,z),mat((C,W,C)[i],.7),None,(x,.4,z/2),.20,'step',6); mark(f's{i+1}',(x,-1.05,z-.60))
    a=place(hero(),X[0],.35,16,Z[0],.78); p=phone(a.body,(0,0,0),.80,1.5,glow=.8); a.reach(1,(.52,-1.10,1.35)); p.location=(.44,-1.36,1.58); p.rotation_euler=(rad(-8),0,rad(-16)); a.reach(0,(-.62,-.75,1.62),(-1,.1,-.6)); a.neck.rotation_euler=(rad(5),0,rad(6)); a.face(open=.9,wide=.85,look=(.35,-.2),lift=.4)
    b=place(hero(),X[1],.45,0,Z[1],.78); b.reach(0,(-.52,-1.12,.92)); b.reach(1,(.52,-1.12,.92)); q=phone(b.body,(0,-1.34,1.10),1.15,2.0,'#FFFFFF',.95,False); q.rotation_euler=(rad(-6),0,0); shines((.12,-.115,.22),q,.19); b.neck.rotation_euler=(rad(13),0,0); b.face(open=.55,wide=.8,look=(0,-.8),lift=1.0)
    c=place(hero(),X[2],.35,-14,Z[2],.78); c.reach(0,(-1.38,-.4,2.55),(-1,.1,-.1)); c.reach(1,(1.10,-.62,2.55),(1,.1,-.1)); r=phone(c.body,(1.16,-.80,3.05),.80,1.5,glow=.8); r.rotation_euler=(rad(-6),rad(9),rad(10)); c.neck.rotation_euler=(rad(-5),0,rad(-4)); c.face(open=1.35,wide=1.35,lift=.4,squint=.12); aim(cam,(0,-23,5.4),(0,0,5.75),62)
def street():                                                 # 9 something big is coming to town
    s,cam=new('#FFFFFF',.8,False); box((120,120,.2),mat('#C9D0DC',.9),None,(0,0,-.1),0); [box((8.4,60,.34),mat(W,.8),None,(x,24,.02),.06) for x in (-8.9,8.9)]; [box((.34,2.4,.02),mat(C,.8),None,(0,-4+i*5,.01),.004) for i in (1,2)]; rn=random.Random(4)
    for side in (-1,1):
        y=3.5
        for i,(d,h,c) in enumerate([(5.6,8.5,(W,ICE)),(5.2,12,(ICE,W)),(6,9.5,(W,W)),(5.4,14,(W,ICE))]):
            col=c[0 if side<0 else 1]; box((5,d-.3,h),mat(col,.75),None,(side*9.0,y+d/2,h/2),.35)
            for r in range(int((h-2.6)/1.8)):
                for q in range(3): box((.12,.95,1.05),mat((B if col!=W else ICE) if (i+r+q)%3 else Y,.4,0 if (i+r+q)%3 else .9),None,(side*6.48,y+d/2+(q-1)*1.5,3.4+r*1.8),.05,seg=3)
            y+=d
    f=slab(6.6,12.4,(0,15.5,6.3),0,'#141418',.35); R=[(2.15,Y,.95),(1.35,O,.95)]; [disc(r*.95,c,(0,-.62-.02*i,1.9),f,g,.03) for i,(r,c,g) in enumerate(R)]
    m=place(hero(),-2.35,-1.2,156,0,.80); m.reach(0,(-.95,-.3,-.1)); m.reach(1,(1.25,-.75,2.2),(1,.1,-.2)); m.neck.rotation_euler=(rad(-12),0,0); b=place(son(),1.75,-.9,200,0,.80); b.reach(1,(1.0,-.2,-.2)); b.reach(0,(-.95,-.35,1.95),(-1,.1,-.4)); b.neck.rotation_euler=(rad(-12),0,rad(4))
    k=place(Person('kid',PINK,MID,DARK,K,W),3.55,.2,192,0,.58); k.reach(0,(-1.3,-.3,2.6),(-1,0,0)); k.reach(1,(1.3,-.3,2.6),(1,0,0)); k.neck.rotation_euler.x=rad(-16); l=light('SUN',(-8,-16,15),(0,0,0),2.3,1,'#FFFFFF'); l.data.angle=rad(6); light('AREA',(-6,-12,9),(0,2,3),500,7,'#FFFFFF'); aim(cam,(0,-15,2.1),(0,6,7.1),34)
def train():                                                  # 10 huss huss huss
    s,cam=new('#FFFFFF',.38,False); light('AREA',(-4,-9,8),(0,0,3.2),1500,3.4,'#FFFFFF'); light('AREA',(5.5,3.5,5.5),(0,0,3),650,2,W); light('AREA',(-5.5,3.5,5),(0,0,3),650,2,W)
    m=hero(); m.band.hide_render=False; m.reach(0,(-.80,-1.0,1.42),(-.3,.8,-1)); m.reach(1,(.80,-1.0,1.42),(.3,.8,-1)); e=empty('bar',m.body,(0,-1.10,1.44)); e.rotation_euler=(rad(-10),rad(-4),0); tube(.085,3.5,mat('#C9C6BF',.25),e,(0,0,0),(0,rad(90),0)); [phone(e,(x*1.82,-.02,0),1.10,2.04,glow=.9) for x in (-1,1)]
    m.body.rotation_euler.x=rad(-6); m.leg[0].rotation_euler.y=rad(10); m.leg[1].rotation_euler.y=rad(-10); m.neck.rotation_euler=(rad(2),0,rad(3)); m.face(open=1.15,wide=1.05,brow=20,squint=.32,red=.16); rn=random.Random(3)
    for i in range(13): a=rn.uniform(-1.2,1.2); o=ball(rn.uniform(.06,.11),mat(SKY,.3,.95),None,(math.sin(a)*rn.uniform(1.3,2.2),-.8,4.55+math.cos(a)*rn.uniform(.8,1.5)),n=18); o.visible_shadow=False
    aim(cam,(-.2,-13,1.9),(0,0,3.35),58,-3)
# ------------------------------------------------------------------------------------------------------------ people for the photo frames
def mike(at,parent=None,size=1,rot=(0,0,0)):
    e=empty('mic',parent,at); e.scale=(size,)*3; e.rotation_euler=tuple(rad(a) for a in rot); tube(.17,1.15,mat(K,.4),e,(0,0,.1),r2=.25); tube(.30,.16,mat(O,.4),e,(0,0,.72)); ball(.36,mat('#C9CDD8',.35),e,(0,0,1.02),(1,1,1.08)); [ring(.362,.018,mat('#9EA5B5',.4),e,(0,0,1.02+z),(0,0,0)).scale.__setitem__(slice(0,3),(k,k,1)) for z,k in ((-.15,.92),(0,1),(.15,.92))]; tube(.255,.10,mat(Y,.4),e,(0,0,.38)); return e
def pitch():                                                  # 11 she tells the room about Showme
    s,cam=new(catch=False); studio(); m=hero(); h=m.reach(0,(-.42,-1.18,1.38),(-.8,.3,-1)); mike(h+V((0,-.10,-.02)),m.body,.62,(-14,14,0)); m.reach(1,(1.42,-.45,2.45),(1,.1,-.1)); m.neck.rotation_euler=(rad(-5),0,rad(8)); m.face(open=1.05,wide=1.2,look=(.35,.35),lift=.5); aim(cam,(0,-24,3.1),(.1,0,2.72),118)
def peek():                                                   # 12 two heads over the top of the photo
    s,cam=new(catch=False); studio(); m=place(hero(),-1.75,0,6); b=place(son(),1.75,0,-6); m.reach(0,(-1.38,-.4,2.62),(-1,.1,-.1)); m.reach(1,(1.0,-.55,1.05)); b.reach(1,(1.38,-.4,2.62),(1,.1,-.1)); b.reach(0,(-1.0,-.55,1.05)); m.neck.rotation_euler=(0,0,rad(5)); b.neck.rotation_euler=(0,0,rad(-5)); m.face(open=1.1,wide=1.3,lift=.4); b.face(open=1.2,wide=1.3,brow=-4,lift=.2); aim(cam,(0,-26,3.4),(0,0,2.9),92)
def snap():                                                   # 13 grandpa takes the picture now
    s,cam=new(catch=False); studio(); p=lolo(); e=empty('cam',p.body,(0,-1.52,1.12)); e.rotation_euler=(rad(-6),rad(-4),0); box((2.15,.17,1.12),mat(K,.35),e,(0,0,0),.16); box((.62,.06,.80),mat('#2C2C36',.4),e,(-.62,-.10,0),.14); [disc(q,c,(-.62,-.14-.01*i,z),e,g,.03) for z in (-.19,.19) for i,(q,c,g) in enumerate(((.145,'#C9CDD8',0),(.10,K,0),(.045,W,.9)))]; disc(.17,O,(.42,-.10,0),e,.95,.03)
    p.reach(0,(-1.02,-1.30,1.02)); p.reach(1,(1.02,-1.30,1.02)); p.neck.rotation_euler=(rad(4),0,rad(-4)); p.face(open=.95,wide=1.25,lift=.6,squint=.12); aim(cam,(0,-24,3.1),(0,0,2.5),118)
def voice():                                                  # 14 a big microphone
    s,cam=new(catch=False); studio(); mike((0,0,2.2),None,2.6,(0,24,0)); aim(cam,(0,-24,3.4),(.35,0,3.3),92)
def win():                                                    # 15 the cup
    s,cam=new(catch=False); studio(); b=place(son(),-.95,0,5); k=place(Person('kid',PINK,MID,DARK,B,W),2.05,-.3,-10,0,.74); t=empty('cup',b.body,(0,-1.42,.42)); y=mat(Y,.3); box((.92,.62,.30),mat(K,.4),t,(0,0,.0),.06); tube(.30,.12,y,t,(0,0,.20)); tube(.10,.42,y,t,(0,0,.42)); tube(.26,.80,y,t,(0,0,1.0),r2=.62); ball(.265,y,t,(0,0,.62),(1,1,.6)); tube(.655,.10,y,t,(0,0,1.42)); [ring(.27,.06,y,t,(x*.66,0,1.08)) for x in (-1,1)]; disc(.22,O,(0,-.52,1.06),t,.95,.08)
    b.reach(0,(-.66,-1.36,.72)); b.reach(1,(.66,-1.36,.72)); b.neck.rotation_euler=(rad(-5),0,rad(4)); b.face(open=1.3,wide=1.35,brow=-4,lift=.4,squint=.1); k.reach(0,(-1.3,-.4,2.6),(-1,.1,-.1)); k.reach(1,(1.3,-.4,2.6),(1,.1,-.1)); k.neck.rotation_euler.x=rad(-6); k.face(open=1.2,wide=1.3,lift=.4); aim(cam,(0,-26,3.1),(.3,0,2.62),108)
def stop():                                                   # 16 next stop
    s,cam=new(); studio(); g=empty('pin',None,(1.75,.7,0)); o=mat(Y,.35); ball(1.62,o,g,(0,0,4.35),n=72); tube(.04,3.575,o,g,(0,0,1.94),r2=1.495,n=72); disc(.80,W,(0,-1.52,4.45),g,.95,.30); disc(.36,O,(.10,-1.70,4.55),g,.95,.06)
    m=place(hero(),-1.75,-.4,38); m.leg[0].rotation_euler.x=rad(-24); m.leg[1].rotation_euler.x=rad(24); m.reach(1,(1.20,-.75,2.35),(1,.1,-.2)); h=m.reach(0,(-1.22,.30,-.12)); c=empty('case',m.body,h+V((-.04,.05,-.80))); box((.52,1.35,1.0),mat(B,.5),c,(0,0,0),.14); [box((.55,.10,1.02),mat(W,.5),c,(0,y,0),.03) for y in (-.38,.38)]; box((.10,.42,.08),mat(K,.4),c,(0,0,.60),.03); m.neck.rotation_euler=(rad(-5),0,rad(-14)); m.face(open=1.1,wide=1.25,lift=.4); aim(cam,(0,-21,4.0),(0,0,3.1),74)
# ------------------------------------------------------------------------------------------------------------ the four of us
def picture(file,m='print',glow=.75,base=.3):                # a picture as a material; a part of it shines by itself so its colours stay right
    k=bpy.data.materials.new('pic '+m); k.use_nodes=True; n=k.node_tree; b=n.nodes['Principled BSDF']; t=n.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(file); x=n.nodes.new('ShaderNodeVectorMath'); x.operation='SCALE'; x.inputs['Scale'].default_value=base; n.links.new(t.outputs[0],x.inputs[0]); n.links.new(x.outputs[0],b.inputs['Base Color']); n.links.new(t.outputs[0],b.inputs['Emission Color']); n.links.new(t.outputs[1],b.inputs['Alpha']); b.inputs['Emission Strength'].default_value=glow/EXP; b.inputs['Roughness'].default_value=.9; b.inputs['Specular IOR Level'].default_value=0; return k
def plate(file,w,h,loc,parent=None,wave=0,phase=0,n=48,**k):  # a picture on a sheet that can wave like cloth; the left edge stays still
    bm=bmesh.new(); uv=bm.loops.layers.uv.new(); R=12; at=lambda i,j:(w*i/n,wave*(i/n)**.7*math.sin(phase+i/n*7.5+j/R*.7),h*j/R-wave*.55*(i/n)*math.sin(i/n*4.2+phase)); v=[[bm.verts.new(at(i,j)) for j in range(R+1)] for i in range(n+1)]
    for i in range(n):
        for j in range(R):
            f=bm.faces.new((v[i][j],v[i+1][j],v[i+1][j+1],v[i][j+1]))
            for l,(a,b) in zip(f.loops,((i,j),(i+1,j),(i+1,j+1),(i,j+1))): l[uv].uv=(a/n,b/R)
    return obj('plate',bm,picture(file,**k),parent,loc)
def flag(x,y,z,w=2.3,top=.32,phase=0): h=w*2/3; tube(.055,z+h+top,mat('#C9CDD8',.3),None,(x,y,(z+h+top)/2)); ball(.11,mat(W,.35),None,(x,y,z+h+top)); return plate(HERE+'/parts/flag-singapore.png',w,h,(x+.05,y,z),None,.17,phase,glow=.62,base=.42)
def skyline(y=7):                                             # Singapore far behind, in white and ice blue: three towers under a long roof garden, the big wheel, the tall garden trees
    b=lambda *a,**k:setattr(box(*a,**k),'visible_shadow',False); t=lambda *a,**k:setattr(tube(*a,**k),'visible_shadow',False); w,i,d=mat(W,.7),mat(ICE,.7),mat('#A9C6F5',.7)
    for x in (-1.45,0,1.45):
        b((1.0,1.0,6.6),w,None,(x,y,3.3),.12); [b((.70,.10,.20),i,None,(x,y-.50,1.0+k*.52),.04) for k in range(11)]
    b((4.9,1.3,.42),i,None,(.12,y-.05,6.80),.20); b((4.4,1.1,.22),w,None,(.0,y-.05,7.05),.10); [setattr(ball(.20,mat(GREEN,.7),None,(x,y-.2,7.26),(1,1,.9)),'visible_shadow',False) for x in (-1.8,-1.25,-.6,.15,.75,1.4,1.85)]
    for x,h,c,q in ((-3.35,3.6,i,1.0),(3.25,4.2,i,1.05),(-5.35,2.6,w,1.1),(5.75,2.4,w,1.2)): b((q,.9,h),c,None,(x,y+.6,h/2),.12); [b((q*.66,.08,.16),w if c is i else i,None,(x,y+.13,.7+k*.5),.03) for k in range(int((h-.8)/.5))]
    e=empty('wheel',None,(4.25,y-.3,2.85)); r=1.75; o=ring(r,.07,w,e); o.visible_shadow=False; o=ring(r*.86,.035,w,e); o.visible_shadow=False
    for k in range(12): a=k*math.tau/12; t(.025,r*2,w,e,(0,0,0),(0,a/2,0)) if k%1==0 else 0; setattr(ball(.17,mat((ICE,PINK,GREEN)[k%3],.6),e,(r*1.06*math.cos(a),-.05,r*1.06*math.sin(a))),'visible_shadow',False)
    [t(.08,3.0,w,None,(4.25+q*.62,y-.35,1.46),(0,rad(-q*25),0)) for q in (-1,1)]
    for x,h,k in ((-4.45,4.1,1.0),(-3.75,2.9,.72),(-5.15,3.2,.72)):
        t(.20*k,h,mat(GREEN,.7),None,(x,y-.6,h/2),r2=.12*k); t(.13*k,.85*k,w,None,(x,y-.6,h+.30*k),r2=1.02*k); t(1.02*k,.10,mat(GREEN,.7),None,(x,y-.6,h+.76*k))
def singapore(place_too=True):                                # 17 the team photo, as toys
    import team3d as T; s,cam=new(); studio(); X=.50
    if place_too: skyline()
    tube(.98,1.12,mat(W,.6),None,(X,-.35,.56),r2=.34,n=72); tube(.80,.12,mat(W,.5),None,(X,-.35,1.16),n=72); c=empty('cube',None,(X,-.35,2.02)); c.rotation_euler.z=rad(-9); box((1.60,1.60,1.60),mat(Y,.4),c,(0,0,0),.20,'cube',8); plate(HERE+'/../../logo/showme-symbol-black.png',1.16,1.16,(-.58,-.812,-.58),c,glow=1,base=0)
    light('AREA',(1.5,-15,9),(0,0,3),420,6,'#FFFFFF'); box((5.7,2.7,.55),mat(Y,.6),None,(-1.10,2.05,.275),.14,'stage'); m=place(T.mel(),-2.92,1.35,10,.55); T.hand(m,0,(-1.18,-.85,1.55),'thumb',(-.10,0,1)); m.reach(1,(1.76,-1.12,.76),(1,.6,-.2)); m.neck.rotation_euler=(rad(2),0,rad(-4))
    l=place(T.liza(),X-.06,1.65,0,.55); [T.hand(l,i,(q*1.36,-.62,1.98),'v',(-q*.28,0,1),(1,0,0),(q,.1,-.4)) for i,q in ((0,-1),(1,1))]; l.neck.rotation_euler=(rad(2),rad(-2),0)
    e=place(T.mei(),2.78,-.45,-12); T.kneel(e,1.0); e.reach(0,(-1.45,-.55,1.52),(-1,.4,.4)); T.hand(e,1,(1.22,-.70,1.95),'v',(.16,0,1),(1,0,0),(1,.1,-.5)); e.neck.rotation_euler=(rad(2),rad(-4),rad(4))
    b=place(T.bun(),-1.58,-2.95,8); T.sit(b); [T.hand(b,i,(q*1.22,-.90,1.22),'three',(q*.10,0,1),(1,0,0),(q,.2,-.9)) for i,q in ((0,-1),(1,1))]; b.neck.rotation_euler=(rad(1),0,rad(-4))
    if place_too: flag(-4.72,3.6,5.75,2.35,phase=.4); flag(2.42,3.6,5.75,2.35,phase=1.3)
    mark('floor',(0,6.2,0)); mark('front',(0,-4.2,0)); mark('flags',(0,2.2,7.4)); aim(cam,(0,-30,8.4),(0,0,4.18),85)
def team(): singapore(False)                                  # only the four of them, for the website
def lineup():                                                 # only to check the four faces
    import team3d as T; s,cam=new(); studio()
    for f,x in ((T.mel,-3.3),(T.liza,-1.1),(T.mei,1.1),(T.bun,3.3)): f().root.location.x=x
    aim(cam,(0,-26,3.2),(0,0,2.6),82)
# ------------------------------------------------------------------------------------------------------------ grandma alone, for the soft shapes (page 7 in Figma); no floor and no shadow, the shapes hold her
def alone(lens=130,mid=2.72,x=0): s,cam=new(catch=False); studio(); aim(cam,(x,-24,3.1),(x,0,mid),lens); return hero()
def gwave(): m=alone(); m.reach(0,(-1.16,-.30,.10),(-1,.2,-.2)); m.reach(1,(1.45,-.42,2.55),(1,.1,-.1)); m.neck.rotation_euler=(rad(-4),rad(5),rad(6)); m.face(open=1.15,wide=1.3,look=(.2,.2),lift=.45)
def gphone():
    m=alone(); m.reach(0,(-.92,-1.22,.62),(-1,.1,-.5)); m.reach(1,(.92,-1.22,.62),(1,.1,-.5)); q=phone(m.body,(0,-1.36,.62),1.72,2.35,'#FFFFFF',.95,False); m.neck.rotation_euler=(rad(4),rad(-3),0); m.face(open=.95,wide=1.2,look=(0,-.35),lift=.7)
    bpy.context.view_layer.update(); M=q.matrix_world; [mark(k,M@V((x,-.2,z))) for k,x,z in (('tl',-.77,1.07),('br',.77,-1.07))]
def gthink(): m=alone(); m.reach(1,(.40,-1.02,1.86),(1,.2,-.6)); m.reach(0,(-.62,-1.10,.98),(-1,.1,-.6)); q=phone(m.body,(-.62,-1.38,1.28),.86,1.6,glow=.85); q.rotation_euler=(rad(-10),0,rad(12)); m.neck.rotation_euler=(rad(-2),rad(7),rad(-8)); m.face(open=.12,wide=.75,look=(-.5,.55),brow=-15,lift=.9)
def gpoint(): m=alone(112,2.72,.75); m.finger.hide_render=False; m.reach(1,(2.95,-.75,1.95),(.2,.3,-1)); m.reach(0,(-1.16,-.30,.10),(-1,.2,-.2)); m.neck.rotation_euler=(rad(-2),rad(3),rad(20)); m.face(open=1.0,wide=1.2,look=(.55,.1),lift=.45)
def gmic(): m=alone(); h=m.reach(0,(-.42,-1.18,1.38),(-.8,.3,-1)); mike(h+V((0,-.10,-.02)),m.body,.62,(-14,14,0)); m.reach(1,(1.45,-.45,2.30),(1,.1,-.1)); m.neck.rotation_euler=(rad(-5),0,rad(8)); m.face(open=1.05,wide=1.2,look=(.35,.35),lift=.5)
def gcheer():
    m=alone(100,2.95); m.root.location.z=.45; m.root.rotation_euler=(0,rad(-5),0); m.reach(0,(-1.45,-.40,2.75),(-1,.1,-.1)); m.reach(1,(1.45,-.40,2.75),(1,.1,-.1)); m.leg[0].rotation_euler=(rad(-34),rad(12),0); m.leg[1].rotation_euler=(rad(30),rad(-14),0)
    m.neck.rotation_euler=(rad(-9),rad(-4),0); m.face(open=1.5,wide=1.4,lift=.5,squint=.15)
GRAN=dict(gwave=gwave,gphone=gphone,gthink=gthink,gpoint=gpoint,gmic=gmic,gcheer=gcheer)
ALL=dict(**GRAN,singapore=singapore,team=team,lineup=lineup,push=push,quiz=quiz,room=room,year=year,booth=booth,thanks=thanks,icons=icons,steps=steps,street=street,train=train,pitch=pitch,peek=peek,snap=snap,voice=voice,win=win,stop=stop)
for j in JOBS or [k for k in ALL if k not in ('lineup','team',*GRAN)]:
    PT.clear(); ALL[j](); s=bpy.context.scene; cam=s.camera; r=s.render; r.resolution_percentage=int(PCT); cut=bool(s['cut']); bpy.context.view_layer.update()
    if MODE=='final' or cut:
        r.engine='CYCLES'; c=s.cycles; c.samples=20 if MODE=='draft' else 72; c.use_denoising=True; c.max_bounces=6; c.use_adaptive_sampling=True
        try: q=bpy.context.preferences.addons['cycles'].preferences; q.compute_device_type='METAL'; q.get_devices(); [setattr(d,'use',d.type=='METAL') for d in q.devices]; c.device='GPU'
        except Exception as x: print('no graphics chip:',x)
    if cut and j!='year':                                       # what shines by itself keeps its full brightness
        for m in bpy.data.materials:
            b=m.node_tree and m.node_tree.nodes.get('Principled BSDF')
            if b and not m.name.startswith('pic ') and not m.get('kept') and not b.inputs['Emission Strength'].is_linked: b.inputs['Emission Strength'].default_value/=EXP; m['kept']=1
    for m in bpy.data.materials:
        if m.name.startswith('cheek'): paint(m,lin('#FF8F94'))
    r.film_transparent=cut; s.view_settings.exposure=math.log2(EXP) if cut and j!='year' else 0; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA' if cut else 'RGB'; r.filepath=f'{OUT}/{j}.png'; bpy.ops.render.render(write_still=True)
    fl=bpy.data.objects.get('floor')
    if fl: fl.hide_render=True; s.cycles.samples=16 if MODE=='draft' else 72; s.cycles.max_bounces=0; s.cycles.use_adaptive_sampling=False; s.cycles.use_denoising=False; r.filepath=f'{OUT}/{j}-cut.png'; bpy.ops.render.render(write_still=True)   # the same picture without its shadow
    json.dump({k:[round(p[0]*1080,1),round((1-p[1])*1350,1)] for k,p in ((k,world_to_camera_view(s,cam,v)) for k,v in PT.items())},open(f'{OUT}/{j}.json','w')); print('DONE',j)
