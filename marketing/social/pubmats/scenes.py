# The 3D sets of the pubmats. blender -b --factory-startup --python scenes.py -- <out folder> <icons folder> <bold font> <size in %> <draft|final> scene scene ...
# Most sets come out as a cut-out with its own soft shadow, so the colour, the big dots and the words behind it stay editable in Figma.
import sys,os,json; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE+'/../../hook')
from people3d import *; import random
from bpy_extras.object_utils import world_to_camera_view
OUT,ICONS,FONT,PCT,MODE=sys.argv[sys.argv.index('--')+1:][:5]; JOBS=sys.argv[sys.argv.index('--')+6:]; PT={}; EXP=.76   # EXP: a little less light, so that the yellow stays the yellow of the logo
def hero(top=Y): return Person('mother',top,LIGHT,GREY,K,O)
def son(top=O): return Person('son',top,MID,DARK,K,W)
def lolo(top=K): p=Person('grandpa',top,MID,GREY,K if top!=K else O,W); return p
def place(p,x,y,turn=0,z=0,size=1): p.root.location=(x,y,z); p.root.rotation_euler.z=rad(turn); p.root.scale=(size,)*3; return p
def new(world='#FFF6E3',amount=.75,catch=True,w=1080,h=1350):
    s,cam=start(w,h,world,amount,32); s['cut']=catch
    if catch: f=box((200,200,.2),mat('#FFFFFF',.9,name='floor'),None,(0,0,-.1),0); f.is_shadow_catcher=True
    return s,cam
def studio(k=1): light('AREA',(-6,-9,11),(0,0,2.5),1180*k,5,'#FFF3DC'); light('AREA',(8,-6,6),(0,0,3),420*k,7,'#FFE9C8'); light('AREA',(3,8,8),(0,0,4),700*k,4,'#FFD79A')
def disc(r,col,loc,parent=None,glow=0,depth=.08,rot=(90,0,0)): return tube(r,depth,mat(col,.5,glow),parent,loc,tuple(rad(a) for a in rot),n=96)
def pic(name,size,loc,parent=None,rot=(90,0,0)):             # one of our icons, printed on something
    bpy.ops.mesh.primitive_plane_add(size=1); o=bpy.context.object; o.scale=(size,size,1); o.parent=parent; o.location=loc; o.rotation_euler=tuple(rad(a) for a in rot); m=bpy.data.materials.new('pic '+name); m.use_nodes=True; n=m.node_tree; b=n.nodes['Principled BSDF']; t=n.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(f'{ICONS}/{name}.png'); n.links.new(t.outputs[0],b.inputs['Base Color']); n.links.new(t.outputs[1],b.inputs['Alpha']); n.links.new(t.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=1/EXP; n.links.remove(b.inputs['Base Color'].links[0]); b.inputs['Base Color'].default_value=(0,0,0,1); b.inputs['Specular IOR Level'].default_value=0; o.data.materials.append(m); o.visible_shadow=False; return o
def tile(col,loc,size=2.1,icon=None,turn=0,depth=.75,k=.72): e=empty('tile',None,loc); e.rotation_euler.z=rad(turn); box((size,depth,size),mat(col,.55),e,(0,0,size/2),size*.21,'tile',8); icon and pic(icon,size*k,(0,-depth/2-.012,size/2),e); return e
def word(txt,h,loc,col,deep=.35):
    c=bpy.data.curves.new('t','FONT'); c.body=txt; c.font=bpy.data.fonts.load(FONT); c.size=h/.70; c.extrude=deep; c.bevel_depth=.07; c.bevel_resolution=4; c.resolution_u=24; c.align_x='CENTER'; c.materials.append(mat(col,.45)); o=bpy.data.objects.new('t',c); bpy.context.scene.collection.objects.link(o); o.location=loc; o.rotation_euler=(rad(90),0,0); return o
def cord(pts,r,col): c=bpy.data.curves.new('cord','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=5; q=c.splines.new('NURBS'); q.points.add(len(pts)-1); [setattr(a,'co',(*p,1)) for a,p in zip(q.points,pts)]; q.use_endpoint_u=True; q.order_u=4; c.materials.append(mat(col,.5)); o=bpy.data.objects.new('cord',c); bpy.context.scene.collection.objects.link(o); return o
def slab(w,h,loc,turn=0,screen=W,glow=.9,dots=False): p=phone(None,loc,w,h,screen,glow,dots); p.rotation_euler.z=rad(turn); return p
def shines(at,parent=None,r=.36,col=O): [disc(r*k,c,(at[0],at[1]-.012*i,at[2]),parent,g,.02) for i,(k,c,g) in enumerate(((2.2,'#FFDDB0',.55),(1.55,'#FFB663',.6),(1,col,.9)))]
def mark(name,at): PT[name]=V(at)
# ------------------------------------------------------------------------------------------------------------ the sets
def push():                                                   # 1 the volume button is as big as she is
    s,cam=new(); studio(); f=slab(3.7,6.6,(1.75,0,3.32),14,'#FFFFFF',.92); S=lambda z,l,c,y:box((.34,.05,l),mat(c,.5,.6),f,(0,y,z),.02)
    box((.42,.04,3.6),mat('#E9E3D6',.6,.92),f,(0,-.36,-.35),.018); box((.42,.05,2.3),mat(Y,.6,.97),f,(0,-.37,-1.0),.02); disc(.46,O,(0,-.40,.15),f,.95,.06); pic('volume',1.25,(0,-.37,2.15),f)
    b=box((.62,.46,1.15),mat(O,.4),f,(-2.02,0,-.42),.16); box((.46,.42,1.15),mat('#2A2A30',.45),f,(-1.94,0,-1.80),.14)
    m=place(hero(),-1.92,-.72,68); m.body.rotation_euler.x=rad(17); m.reach(0,(-.30,-1.52,1.40)); m.reach(1,(.30,-1.52,1.62)); m.leg[0].rotation_euler.x=rad(-24); m.leg[1].rotation_euler.x=rad(26); m.body.location.z=1.40; m.neck.rotation_euler=(rad(-14),0,rad(-34)); m.face(open=.62,wide=1.05,brow=16,squint=.30)
    aim(cam,(-.3,-19,4.4),(.02,0,4.55),53.1); cam.data.shift_y=.061
def quiz():                                                   # 2 three buttons, one question
    s,cam=new(); studio(); [tile(c,(x,-.4,0),2.35,i,t) for x,c,i,t in ((-2.65,W,'video',7),(0,W,'camera',0),(2.65,W,'photo',-7))]
    p=place(lolo(),0,1.35,0,.0); p.reach(0,(-.30,-.98,1.30)); p.reach(1,(.36,-.62,1.98),(1,.2,-.6)); p.neck.rotation_euler=(rad(9),0,rad(9)); p.face(open=.10,wide=.7,look=(-.35,-.55),brow=-9,lift=.8)
    [mark(f'n{i+1}',(x,-.9,-.02)) for i,x in enumerate((-2.65,0,2.65))]; aim(cam,(0,-19,4.2),(0,0,4.05),63)
def room():                                                   # 3 "I think I deleted the internet"
    s,cam=new('#FFE7C2',.55,False); box((60,60,.2),mat('#F2B25A',.7),None,(0,0,-.1),0); box((60,.3,30),mat('#FF9422',.85),None,(0,4.2,10),0); box((60,.12,.5),mat(C,.6),None,(0,4.02,.25),.05)
    box((5.0,1.6,3.1),mat(C,.85),None,(-.2,2.3,1.95),.55,'sofa',8); box((4.2,2.2,1.3),mat(C,.85),None,(-.2,1.2,.85),.4,'seat',8); [box((1.0,2.6,2.1),mat('#F7E3B4',.85),None,(x,1.3,1.1),.42,'arm',8) for x in (-2.75,2.35)]
    m=place(hero(),-.55,.65,-6,.02); m.body.location.z=1.62; m.root.location.z=.12
    for l,a in zip(m.leg,(-82,-80)): l.rotation_euler.x=rad(a); l.location.z=1.62
    m.reach(0,(-.62,-1.18,.62)); m.reach(1,(.98,-1.10,1.72),(1,.2,-.5)); m.neck.rotation_euler=(rad(4),rad(-5),rad(-10)); m.face(open=.13,wide=1.25,look=(.45,.0),brow=-17,lift=.9)
    ph=phone(m.body,(-.55,-1.40,.80),.85,1.58,'#1B1A1D',.4,False); ph.rotation_euler=(rad(-22),0,rad(8)); bpy.context.view_layer.update(); h=m.body.matrix_world@V((.98,-1.32,1.98))
    box((.40,.30,.46),mat(K,.4),None,h,.09); [box((.07,.07,.26),mat('#D9D6D0',.25),None,h+V((x,0,.34)),.015) for x in (-.09,.09)]
    r=V((2.75,-1.15,0)); box((1.75,1.1,.42),mat(K,.4),None,r+V((0,0,.25)),.12); [tube(.055,1.5,mat(K,.5),None,r+V((x,.35,1.05)),(0,rad(t),0)) for x,t in ((-.62,-9),(.62,9))]; [disc(.07,'#6E6A66',(r.x-.45+.3*i,r.y-.56,.27)) for i in range(4)]
    cord([h+V((0,0,-.2)),h+V((.05,-.1,-.9)),h+V((.35,-.4,-2.6)),(1.15,-2.0,.07),(.35,-2.5,.07),(1.3,-2.75,.07),(2.2,-2.2,.07),(2.9,-1.9,.10),(2.75,-1.6,.22)],.06,K)
    tube(.09,4.6,mat(K,.4),None,(3.35,3.2,2.3)); tube(1.02,1.15,mat('#FFF3D1',.6,1.3),None,(3.35,3.2,5.0),r2=.64); light('POINT',(3.2,2.4,4.7),(0,0,0),210,1.2,'#FFD58A'); light('AREA',(-6,-8,9),(0,0,2),1050,4,'#FFF1DA'); light('AREA',(6,-8,4),(0,0,2),200,6,'#FFE1B8')
    mark('mouth',m.body.matrix_world@V((-.2,-.7,2.3))); aim(cam,(.25,-17.5,4.4),(.25,0,4.15),60)
def year():                                                   # 4 the zero of the new year is the dot
    s,cam=new('#FFE9C8',.35); studio(1.1); word('2',4.7,(-5.35,.6,.02),C); word('2',4.7,(2.35,.6,.02),C); word('7',4.7,(5.35,.6,.02),C)
    ball(2.02,mat(O,.38),None,(-1.5,.4,2.02),n=96); m=place(hero(),-1.5,.4,-8,3.98); m.reach(0,(-1.45,-.35,2.62),(-1,.1,0)); m.reach(1,(1.45,-.35,2.62),(1,.1,0)); m.leg[0].rotation_euler.y=rad(9); m.leg[1].rotation_euler.y=rad(-9); m.neck.rotation_euler=(rad(-7),0,rad(5)); m.face(open=1.35,wide=1.4,lift=.5,squint=.15)
    b=place(son(),2.5,.55,-14,2.98); [setattr(l.rotation_euler,'x',rad(a)) for l,a in zip(b.leg,(-78,-70))]; b.reach(0,(-1.05,.05,.12)); b.reach(1,(1.30,-.60,2.50),(1,.1,-.1)); b.neck.rotation_euler=(rad(-6),0,rad(-12)); b.face(open=1.1,wide=1.3,brow=-4); rn=random.Random(8)
    for i in range(46):
        x,z=rn.uniform(-8,8),rn.uniform(5.4,15.5)
        if abs(x+1.5)<2.3 and z<10.6 or abs(x-2.6)<2 and z<9.6 or x<2.2 and z>9.9: continue
        o=ball(rn.choice((.10,.14,.20)),mat(rn.choice((Y,O,C,A)),.4,.25),None,(x,rn.uniform(-1,3),z),n=20); o.visible_shadow=False
    aim(cam,(0,-34,7.2),(0,0,7.7),66)
def booth():                                                  # 5 find the orange dot
    s,cam=new(); studio(); box((7.6,.35,6.4),mat(K,.6),None,(0,2.2,3.2),.17,'wall',6); disc(1.78,O,(0,1.98,4.25),None,.92,.1); ring(1.30,.0,mat(C,.5),None,(0,1.9,4.25)).hide_render=True
    [box((1.02,2.3,.34),mat([Y,C][i%2],.7),None,(-3.36+i*1.12,1.05,6.62),.15) for i in range(7)]; [tube(.51,.34,mat([Y,C][i%2],.7),None,(-3.36+i*1.12,-.10,6.62),n=48) for i in range(7)]
    box((7.0,1.5,2.15),mat(C,.6),None,(0,-.9,1.08),.24,'desk',6); box((7.3,1.75,.24),mat(K,.4),None,(0,-.9,2.25),.11); [disc(.27,O if i==3 else Y,(-2.7+i*.9,-1.67,1.15),None,0,.06) for i in range(7)]
    m=place(hero(),-1.75,.55,10,.42); m.reach(0,(-1.30,-.65,2.42),(-1,.1,-.1)); m.reach(1,(.40,-1.34,1.12)); m.neck.rotation_euler=(0,0,rad(-6)); m.face(open=.9,wide=1.25,lift=.4); p=phone(m.body,(.42,-1.52,1.45),.80,1.48,glow=.8); p.rotation_euler=(rad(-10),0,rad(-8))
    b=place(son(),1.75,.55,-10,.42); b.reach(0,(-.45,-1.25,.95)); b.reach(1,(1.30,-.60,2.45),(1,.1,-.1)); b.neck.rotation_euler=(0,0,rad(8)); b.face(open=1.0,wide=1.25,brow=-4)
    [tube(.12,4.4,mat(K,.4),None,(x,-.35,4.4)) for x in (-3.32,3.32)]
    aim(cam,(0,-21,4.7),(0,0,4.75),56); cam.data.shift_y=-.015
def thanks():                                                 # 6 everybody looks up
    s,cam=new('#FFF6E3',.85); light('AREA',(-7,-5,14),(0,0,1),2100,5,'#FFF3DC'); light('AREA',(8,2,9),(0,0,2),500,7,'#FFE9C8')
    G=[(hero(),-1.45,-2.6,6,1),(son(),1.55,-2.9,-8,1),(lolo(),0,.3,0,1),(Person('long',W,LIGHT,DARK,K,O),-3.7,-.1,14,1),(Person('kid',O,MID,DARK,K,W),3.5,-1.2,-14,.74),(Person('short','#FFB305',DEEP,DARK,K,W),3.3,1.5,-10,1),(Person('long','#17171B',DEEP,DARK,O,W),-2.7,3.1,8,1),(Person('short',W,MID,DARK,O,K),.6,3.6,-4,1)]
    H=[((-1.35,-.55,2.55),(1.35,-.5,2.5)),((-1.05,-.2,-.2),(1.35,-.5,2.55)),((-1.3,-.5,2.5),(1.05,-.2,-.2)),((-1.3,-.5,2.5),(1.3,-.6,2.4)),((-1.3,-.5,2.6),(1.3,-.5,2.6)),((-1.05,-.2,-.2),(1.35,-.4,2.5)),((-1.3,-.4,2.5),(1.05,-.2,-.2)),((-1.3,-.5,2.5),(1.3,-.5,2.55))]
    for i,((p,x,y,t,z),(l,r)) in enumerate(zip(G,H)): place(p,x,y,t,0,z); p.reach(0,l,(-1,.1,-.1)); p.reach(1,r,(1,.1,-.1)); p.neck.rotation_euler=(rad(-40),0,rad((i*37)%13-6)); p.body.rotation_euler.x=rad(-7); p.face(open=1.0+.12*(i%3),wide=1.2,lift=.3)
    aim(cam,(0,-15.5,20),(0,1.95,1.6),60)
def icons():                                                  # 7 what the little pictures mean
    s,cam=new(); studio(.9)
    for i,n in enumerate(('wifi','bell','lock','settings','mic','battery')): x,z=(-3.62,.98)[i%2],6.95-(i//2)*2.35; t=tile(W,(x,0,z),1.75,n,0,.6,.74); [setattr(c,'visible_shadow',False) for c in t.children]; mark(f'i{i+1}',(x+1.05,-.3,z+.875))
    b=place(son(),3.35,-.4,-24,-2.55,.92); b.reach(1,(1.18,-.35,-.1)); b.reach(0,(-.95,-1.02,1.90),(-1,.1,-.4)); b.neck.rotation_euler=(rad(-9),0,rad(-14)); b.face(open=.85,wide=1.2,look=(-.4,.5),lift=.3); aim(cam,(0,-24,5.35),(0,0,5.35),69)
def steps():                                                  # 8 ask, see the dot, tap
    s,cam=new(); studio(); Z=(1.15,2.55,3.95); X=(-3.0,0,3.0)
    for i,(x,z) in enumerate(zip(X,Z)): box((2.92,2.9,z),mat((C,W,C)[i],.7),None,(x,.4,z/2),.20,'step',6); mark(f's{i+1}',(x,-1.05,z-.60))
    a=place(hero(),X[0],.35,16,Z[0],.78); p=phone(a.body,(0,0,0),.80,1.5,glow=.8); a.reach(1,(.52,-1.10,1.35)); p.location=(.44,-1.36,1.58); p.rotation_euler=(rad(-8),0,rad(-16)); a.reach(0,(-.62,-.75,1.62),(-1,.1,-.6)); a.neck.rotation_euler=(rad(5),0,rad(6)); a.face(open=.9,wide=.85,look=(.35,-.2),lift=.4)
    b=place(hero(),X[1],.45,0,Z[1],.78); b.reach(0,(-.52,-1.12,.92)); b.reach(1,(.52,-1.12,.92)); q=phone(b.body,(0,-1.34,1.10),1.15,2.0,'#FFFFFF',.7,False); q.rotation_euler=(rad(-6),0,0); shines((.12,-.115,.22),q,.19); b.neck.rotation_euler=(rad(13),0,0); b.face(open=.55,wide=.8,look=(0,-.8),lift=1.0)
    c=place(hero(),X[2],.35,-14,Z[2],.78); c.reach(0,(-1.38,-.4,2.55),(-1,.1,-.1)); c.reach(1,(1.10,-.62,2.55),(1,.1,-.1)); r=phone(c.body,(1.16,-.80,3.05),.80,1.5,glow=.8); r.rotation_euler=(rad(-6),rad(9),rad(10)); c.neck.rotation_euler=(rad(-5),0,rad(-4)); c.face(open=1.35,wide=1.35,lift=.4,squint=.12); aim(cam,(0,-23,5.4),(0,0,5.75),62)
def street():                                                 # 9 something big is coming to town
    s,cam=new('#FFE3B0',.55,False); box((120,120,.2),mat('#3A3634',.85),None,(0,0,-.1),0); backdrop('#FF8A00','#FFD60A',70,260,130,22); [box((8.4,60,.34),mat('#F3E4BF',.8),None,(x,24,.02),.06) for x in (-8.9,8.9)]; [box((.34,2.4,.02),mat(C,.8),None,(0,-4+i*5,.01),.004) for i in (1,2)]; rn=random.Random(4)
    for side in (-1,1):
        y=3.5
        for i,(d,h,c) in enumerate([(5.6,8.5,(C,O)),(5.2,12,(O,W)),(6,9.5,('#FFC83A',C)),(5.4,14,(W,'#FFC83A'))]):
            col=c[0 if side<0 else 1]; box((5,d-.3,h),mat(col,.75),None,(side*9.0,y+d/2,h/2),.35)
            for r in range(int((h-2.6)/1.8)):
                for q in range(3): box((.12,.95,1.05),mat(K if (i+r+q)%3 else '#FFF3D1',.4,0 if (i+r+q)%3 else .8),None,(side*6.48,y+d/2+(q-1)*1.5,3.4+r*1.8),.05,seg=3)
            y+=d
    f=slab(6.6,12.4,(0,15.5,6.3),0,'#141418',.35); R=[(3.0,'#3A2A17',.5),(2.05,'#8A4E10',.75),(1.22,O,1.15)]; [disc(r*.95,c,(0,-.62-.02*i,1.9),f,g,.03) for i,(r,c,g) in enumerate(R)]
    m=place(hero(),-2.35,-1.2,156,0,.80); m.reach(0,(-.95,-.3,-.1)); m.reach(1,(1.25,-.75,2.2),(1,.1,-.2)); m.neck.rotation_euler=(rad(-12),0,0); b=place(son(),1.75,-.9,200,0,.80); b.reach(1,(1.0,-.2,-.2)); b.reach(0,(-.95,-.35,1.95),(-1,.1,-.4)); b.neck.rotation_euler=(rad(-12),0,rad(4))
    k=place(Person('kid',Y,MID,DARK,K,W),3.55,.2,192,0,.58); k.reach(0,(-1.3,-.3,2.6),(-1,0,0)); k.reach(1,(1.3,-.3,2.6),(1,0,0)); k.neck.rotation_euler.x=rad(-16); l=light('SUN',(9,18,14),(0,0,0),2.6,1,'#FFDFA6'); l.data.angle=rad(6); light('AREA',(-6,-12,9),(0,2,3),900,7,'#FFE9C8'); light('AREA',(0,11,7),(0,0,2),500,5,O); aim(cam,(0,-15,2.1),(0,6,7.1),34)
def train():                                                  # 10 huss huss huss
    s,cam=new('#FFD9A8',.22); light('AREA',(-4,-9,8),(0,0,3.2),1500,3.4,'#FFF1DA'); light('AREA',(5.5,3.5,5.5),(0,0,3),1200,2,O); light('AREA',(-5.5,3.5,5),(0,0,3),1200,2,'#FFC21A')
    m=hero(); m.band.hide_render=False; m.reach(0,(-.80,-1.0,1.42),(-.3,.8,-1)); m.reach(1,(.80,-1.0,1.42),(.3,.8,-1)); e=empty('bar',m.body,(0,-1.10,1.44)); e.rotation_euler=(rad(-10),rad(-4),0); tube(.085,3.5,mat('#C9C6BF',.25),e,(0,0,0),(0,rad(90),0)); [phone(e,(x*1.82,-.02,0),1.10,2.04,glow=.9) for x in (-1,1)]
    m.body.rotation_euler.x=rad(-6); m.leg[0].rotation_euler.y=rad(10); m.leg[1].rotation_euler.y=rad(-10); m.neck.rotation_euler=(rad(2),0,rad(3)); m.face(open=1.15,wide=1.05,brow=20,squint=.32,red=.16); rn=random.Random(3)
    for i in range(13): a=rn.uniform(-1.2,1.2); o=ball(rn.uniform(.06,.11),mat(W,.3,.5),None,(math.sin(a)*rn.uniform(1.3,2.2),-.8,4.55+math.cos(a)*rn.uniform(.8,1.5)),n=18); o.visible_shadow=False
    aim(cam,(-.2,-13,1.9),(0,0,3.35),58,-3)
ALL=dict(push=push,quiz=quiz,room=room,year=year,booth=booth,thanks=thanks,icons=icons,steps=steps,street=street,train=train)
for j in JOBS or ALL:
    PT.clear(); ALL[j](); s=bpy.context.scene; cam=s.camera; r=s.render; r.resolution_percentage=int(PCT); cut=bool(s['cut']); bpy.context.view_layer.update()
    if MODE=='final' or cut:
        r.engine='CYCLES'; c=s.cycles; c.samples=20 if MODE=='draft' else 72; c.use_denoising=True; c.max_bounces=6; c.use_adaptive_sampling=True
        try: q=bpy.context.preferences.addons['cycles'].preferences; q.compute_device_type='METAL'; q.get_devices(); [setattr(d,'use',d.type=='METAL') for d in q.devices]; c.device='GPU'
        except Exception as x: print('no graphics chip:',x)
    if cut and j!='year':                                       # what shines by itself keeps its full brightness
        for m in bpy.data.materials:
            b=m.node_tree and m.node_tree.nodes.get('Principled BSDF')
            if b and not m.name.startswith('pic ') and not m.get('kept') and not b.inputs['Emission Strength'].is_linked: b.inputs['Emission Strength'].default_value/=EXP; m['kept']=1
    r.film_transparent=cut; s.view_settings.exposure=math.log2(EXP) if cut and j!='year' else 0; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA' if cut else 'RGB'; r.filepath=f'{OUT}/{j}.png'; bpy.ops.render.render(write_still=True)
    json.dump({k:[round(p[0]*1080,1),round((1-p[1])*1350,1)] for k,p in ((k,world_to_camera_view(s,cam,v)) for k,v in PT.items())},open(f'{OUT}/{j}.json','w')); print('DONE',j)
