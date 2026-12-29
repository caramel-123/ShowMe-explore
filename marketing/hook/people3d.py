# The Showme people as 3D toys: round corners, two dots for eyes, the colours of the kit. Everything is made here, nothing is loaded.
import bpy,bmesh,math
from mathutils import Vector as V, Quaternion, Matrix
rad=math.radians
Y,A,O,K,W,C='#FFD60A','#FFB305','#FF8A00','#111114','#FFFFFF','#FFF3D1'
GREY,DARK='#DAD7D2','#2B2522'; LIGHT,MID,DEEP='#F2C29B','#D99A6C','#A96E45'
def lin(h,a=1):
    f=lambda c:c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
    return tuple(f(int(h[i:i+2],16)/255) for i in (1,3,5))+(a,)
_m={}
def mat(col,rough=.5,glow=0,name=None):
    k=(col,rough,glow,name)
    if k in _m: return _m[k]
    m=bpy.data.materials.new(name or col); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; c=lin(col); b.inputs['Base Color'].default_value=c; b.inputs['Roughness'].default_value=rough
    if 'Specular IOR Level' in b.inputs: b.inputs['Specular IOR Level'].default_value=.35
    if glow: b.inputs['Emission Color'].default_value=c; b.inputs['Emission Strength'].default_value=glow; b.inputs['Base Color'].default_value=(0,0,0,1)
    _m[k]=m; return m
def paint(m,rgb): m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(*rgb[:3],1)
def obj(name,bm,m,parent=None,loc=(0,0,0),smooth=True):
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o)
    if m: me.materials.append(m)
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    o.parent=parent; o.location=loc; return o
def empty(name,parent=None,loc=(0,0,0)):
    o=bpy.data.objects.new(name,None); bpy.context.scene.collection.objects.link(o); o.parent=parent; o.location=loc; return o
def box(size,m,parent=None,loc=(0,0,0),r=.15,name='box',seg=5):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=size,verts=bm.verts); r=min(r,min(size)*.499)
    if r>0: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=r,segments=seg,profile=.5,affect='EDGES')
    o=obj(name,bm,m,parent,loc); w=o.modifiers.new('n','WEIGHTED_NORMAL'); w.keep_sharp=False; return o
def ball(r,m,parent=None,loc=(0,0,0),sc=(1,1,1),name='ball',n=28):
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=n,v_segments=n//2,radius=r); o=obj(name,bm,m,parent,loc); o.scale=sc; return o
def tube(r,h,m,parent=None,loc=(0,0,0),rot=(0,0,0),name='tube',r2=None,n=40):
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=n,radius1=r,radius2=r if r2 is None else r2,depth=h)
    o=obj(name,bm,m,parent,loc,False); o.rotation_euler=rot
    for p in o.data.polygons: p.use_smooth=len(p.vertices)==4
    return o
def ring(R,q,m,parent=None,loc=(0,0,0),rot=(rad(90),0,0),name='ring',n=44,k=12):
    bm=bmesh.new(); vs=[[bm.verts.new(((R+q*math.cos(b))*math.cos(a),(R+q*math.cos(b))*math.sin(a),q*math.sin(b))) for b in [j/k*math.tau for j in range(k)]] for a in [i/n*math.tau for i in range(n)]]
    for i in range(n):
        for j in range(k): bm.faces.new((vs[i][j],vs[(i+1)%n][j],vs[(i+1)%n][(j+1)%k],vs[i][(j+1)%k]))
    o=obj(name,bm,m,parent,loc); o.rotation_euler=rot; return o
def smile(w,h,m,parent,loc,name='mouth',d=.05,n=24):
    # flat on top, round below, like the mouths of the kit; origin at the top edge
    bm=bmesh.new(); pts=[(w*math.cos(math.pi+math.pi*i/n),h*math.sin(math.pi+math.pi*i/n)) for i in range(n+1)]
    f=[bm.verts.new((x,-d/2,z)) for x,z in pts]; g=[bm.verts.new((x,d/2,z)) for x,z in pts]; bm.faces.new(f); bm.faces.new(g[::-1])
    for i in range(n+1): j=(i+1)%(n+1); bm.faces.new((f[j],f[i],g[i],g[j]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return obj(name,bm,m,parent,loc,False)
DOWN=V((0,0,-1))
class Person:
    """who: hair style; everything is posed in the person's own space, facing -Y. The feet stand on z=0."""
    def __init__(s,who,top,skin,hair,legs=K,shoes=O,at=(0,0,0),turn=0,size=1,brow=None):
        s.root=empty(who,None,at); s.root.rotation_euler.z=rad(turn); s.root.scale=(size,)*3; s.at=V(at); s.size=size
        s.skinm=mat(skin,.5,0,f'skin {who}').copy(); s.skin=lin(skin); s.shade=lin({LIGHT:'#E2A87C',MID:'#C38454',DEEP:'#925B36'}[skin])
        T=mat(top,.62); H=mat(hair,.6); k=mat(K,.35); s.body=empty('body',s.root,(0,0,1.45))
        s.leg=[empty('hip',s.root,(x*.37,0,1.5)) for x in (-1,1)]
        for l in s.leg: box((.66,.74,1.45),mat(legs,.7),l,(0,0,-.68),.16); box((.7,1.0,.34),mat(shoes,.5),l,(0,-.12,-1.33),.15)
        box((1.62,.92,1.75),T,s.body,(0,0,.86),.24,'torso'); s.sh=[V((-1.05,0,1.42)),V((1.05,0,1.42))]
        s.arm=[]
        for i in (0,1):
            u=empty('upper',s.body,s.sh[i]); box((.52,.56,1.02),T,u,(0,0,-.36),.2); f=empty('fore',s.body); box((.46,.48,1.0),s.skinm,f,(0,0,-.40),.2); box((.50,.52,.26),s.skinm,f,(0,0,-.80),.12)
            for e in (u,f): e.rotation_mode='QUATERNION'
            s.arm.append((u,f))
        s.finger=box((.17,.17,.5),s.skinm,s.arm[1][1],(.1,0,-1.1),.08,'finger'); s.finger.hide_render=True
        s.neck=empty('neck',s.body,(0,0,1.72)); h=s.neck
        box((1.5,1.36,1.42),s.skinm,h,(0,0,.74),.36,'head',8)
        for x in (-1,1): ball(.17,s.skinm,h,(x*.77,.02,.66),(.7,1,1))
        fy=-.69
        s.eyes=[ball(.115,k,h,(x*.31,fy,.74),(1,.35,1),'eye') for x in (-1,1)]
        s.cheek=mat(O,.7,0,f'cheek {who}').copy(); b=s.cheek.node_tree.nodes['Principled BSDF']; o=lin(O); paint(s.cheek,tuple(a*.45+c*.55 for a,c in zip(o,s.skin)))
        for x in (-1,1): ball(.14,s.cheek,h,(x*.50,fy+.035,.45),(1,.22,1),'cheek')
        inside=mat('#0B0607',1.0,0,'mouth'); inside.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=0; s.mouth=smile(.21,.20,inside,h,(0,fy+.0,.42)); s.teeth=box((.30,.05,.07),mat(W,.4),h,(0,fy-.02,.385),.02,'teeth'); s.teeth.hide_render=True
        s.brow=[box((.34,.09,.10),mat(brow or hair,.6),h,(x*.31,fy-.02,1.02),.045,'brow') for x in (-1,1)]
        s.extra=[]
        if who=='mother':
            box((1.62,1.46,.80),H,h,(0,.07,1.18),.38,'hair',8); box((1.60,.80,1.1),H,h,(0,.42,.86),.34,'back',8); s.bun=ball(.44,H,h,(0,.16,1.86))
            s.glasses=empty('glasses',h,(0,fy-.06,.74))
            for x in (-1,1): ring(.285,.045,k,s.glasses,(x*.33,0,0)); box((.05,.72,.06),k,s.glasses,(x*.70,.36,.02),.02)
            box((.14,.06,.06),k,s.glasses,(0,0,.03),.02)
            for i in range(9): a=rad(200+i*17.5); ball(.075,mat(O,.4),s.body,(.50*math.cos(a),-.40-.10*abs(math.sin(a)),1.74+.36*math.sin(a)),name='bead')
            s.band=box((1.67,1.51,.26),mat(O,.7),h,(0,.05,1.13),.12,'band',6); s.band.hide_render=True
            for b in s.brow: b.location.z=1.12
        if who=='son':
            for x,y,z,q in [(-.52,-.42,1.36,.30),(-.18,-.52,1.46,.32),(.18,-.52,1.46,.32),(.52,-.42,1.36,.30),(-.66,-.05,1.36,.34),(.66,-.05,1.36,.34),(-.35,-.1,1.62,.38),(.0,-.18,1.70,.38),(.35,-.1,1.62,.38),(-.60,.38,1.30,.36),(.60,.38,1.30,.36),(-.2,.38,1.58,.40),(.2,.38,1.58,.40),(-.62,.45,.92,.30),(.62,.45,.92,.30),(0,.58,1.15,.42),(-.3,.62,.85,.34),(.3,.62,.85,.34)]: ball(q,H,h,(x,y,z))
        if who=='grandpa':
            for x in (-1,1): ball(.26,H,h,(x*.74,.2,.80),(.7,1.1,1.1))
            box((.5,.1,.14),H,h,(0,fy-.02,.47),.06)
        if who=='short': box((1.60,1.46,.62),H,h,(0,.05,1.26),.3,'hair',8); box((1.58,.9,.9),H,h,(0,.35,.95),.3)
        if who=='long': box((1.62,1.48,.62),H,h,(0,.05,1.26),.3,'hair',8); box((1.66,.72,2.0),H,h,(0,.45,.45),.3)
        if who=='kid': box((1.60,1.46,.55),H,h,(0,.05,1.30),.27,'hair',8); tube(.86,.12,mat(O,.5),h,(0,-.12,1.36)); ball(.74,mat(O,.5),h,(0,.05,1.36),(1,1,.62))
        s.reach(0,(-1.12,-.1,-.35)); s.reach(1,(1.12,-.1,-.35))
    def reach(s,i,to,pole=None):
        # bends the arm so that the hand is at `to` (body space)
        S=s.sh[i]; T=V(to); a,b=.80,.92; d=T-S; L=min(max(d.length,.35),a+b-.002); u=d.normalized(); T=S+u*L
        p=V(pole or ((-.5 if i==0 else .5),.35,-1)); p=(p-u*p.dot(u)).normalized(); x=(a*a-b*b+L*L)/(2*L); E=S+u*x+p*math.sqrt(max(0,a*a-x*x)); U,F=s.arm[i]
        U.rotation_quaternion=DOWN.rotation_difference(E-S); F.location=E; F.rotation_quaternion=DOWN.rotation_difference(T-E); return T
    def face(s,open=.12,wide=1,blink=0,look=(0,0),brow=0,lift=0,red=0,teeth=False,squint=0):
        s.mouth.scale=(wide,1,max(.10,open)); s.teeth.hide_render=not teeth; s.teeth.scale=(wide*1.05,1,1)
        for i,e in enumerate(s.eyes): e.scale=(1,.35,max(.08,(1-blink)*(1-squint))); e.location.x=(-1 if i==0 else 1)*.31+look[0]*.09; e.location.z=.74+look[1]*.08
        for i,b in enumerate(s.brow):
            q=-1 if i==0 else 1; b.rotation_euler.y=-q*rad(brow); b.location.z=(1.12 if hasattr(s,'glasses') else 1.0)+lift*.12-abs(brow)*.0035
        r=lin('#E0301E'); paint(s.skinm,tuple(a*(1-red)+c*red for a,c in zip(s.skin,r))); o=lin(O); paint(s.cheek,tuple((a*.45+c*.55)*(1-red)+d*.62*red for a,c,d in zip(o,s.skin,r)))
    def walk(s,ph,k=32):
        a=math.sin(ph*math.tau); s.leg[0].rotation_euler.x=rad(k*a); s.leg[1].rotation_euler.x=-rad(k*a); s.body.location.z=1.45+.05*abs(math.cos(ph*math.tau))
    def hide(s,h=True):
        for o in [s.root]+list(s.root.children_recursive): o.hide_render=h
def phone(parent=None,loc=(0,0,0),w=.72,h=1.36,screen=None,glow=1.0,dots=True):
    e=empty('phone',parent,loc); r=w*.16; box((w,.13*w/.72,h),mat(K,.3),e,(0,0,0),r*.45,'case',4)
    bm=bmesh.new(); W2,H2=w*.45,h*.455; q=r*.75; n=8; pts=[]
    for cx,cz,a0 in ((W2-q,H2-q,0),(-W2+q,H2-q,90),(-W2+q,-H2+q,180),(W2-q,-H2+q,270)): pts+=[(cx+q*math.cos(rad(a0+90*i/n)),cz+q*math.sin(rad(a0+90*i/n))) for i in range(n+1)]
    bm.faces.new([bm.verts.new((x,-.068*w/.72,z)) for x,z in pts]); s=obj('screen',bm,mat(screen or W,.5,glow),e,(0,0,0),False)
    if dots:
        for i in range(4): z=H2*(.62-i*.36); tube(w*.07,.012,mat([Y,O,A,K][i],.5,glow if i!=3 else 0),e,(-W2*.62,-.074*w/.72,z),(rad(90),0,0)); box((w*[.44,.34,.48,.30][i],.012,h*.03),mat('#D8D2C6',.5,glow*.8),e,(W2*.12-(w*(.48-[.44,.34,.48,.30][i])/2),-.074*w/.72,z),.004,seg=2)
    return e
def light(kind,loc,to,power,size=3,col='#FFFFFF',spot=None):
    d=bpy.data.lights.new('l',kind); d.energy=power; d.color=lin(col)[:3]; o=bpy.data.objects.new('l',d); bpy.context.scene.collection.objects.link(o); o.location=loc; o.rotation_euler=(V(to)-V(loc)).to_track_quat('-Z','Y').to_euler()
    if kind=='AREA': d.shape='DISK'; d.size=size
    if kind=='SPOT': d.spot_size=rad(spot or 40); d.spot_blend=.35; d.shadow_soft_size=size*.1
    return o
def backdrop(bottom,top,y=30,w=140,h=70,z=20,glow=1.0):
    bm=bmesh.new(); vs=[bm.verts.new(p) for p in ((-w/2,0,-h/2),(w/2,0,-h/2),(w/2,0,h/2),(-w/2,0,h/2))]; bm.faces.new(vs); m=bpy.data.materials.new('sky'); m.use_nodes=True; n=m.node_tree; n.nodes.clear()
    t=n.nodes.new('ShaderNodeTexCoord'); x=n.nodes.new('ShaderNodeSeparateXYZ'); r=n.nodes.new('ShaderNodeValToRGB'); e=n.nodes.new('ShaderNodeEmission'); o=n.nodes.new('ShaderNodeOutputMaterial')
    r.color_ramp.elements[0].color=lin(bottom); r.color_ramp.elements[1].color=lin(top); r.color_ramp.elements[0].position=.30; r.color_ramp.elements[1].position=.62
    n.links.new(t.outputs['Generated'],x.inputs[0]); n.links.new(x.outputs['Z'],r.inputs[0]); n.links.new(r.outputs[0],e.inputs[0]); e.inputs[1].default_value=glow; n.links.new(e.outputs[0],o.inputs[0]); return obj('sky',bm,m,None,(0,y,z),False)
def start(w,h,world='#FFFFFF',amount=.5,samples=24):
    bpy.ops.wm.read_factory_settings(use_empty=True); _m.clear(); s=bpy.context.scene
    s.render.engine='BLENDER_EEVEE' if 'BLENDER_EEVEE' in [e.identifier for e in type(s.render).bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE_NEXT'
    s.eevee.taa_render_samples=samples; s.render.resolution_x=w; s.render.resolution_y=h; s.render.resolution_percentage=100; s.view_settings.view_transform='Standard'; s.view_settings.look='None'
    s.render.image_settings.file_format='JPEG'; s.render.image_settings.quality=95; wd=bpy.data.worlds.new('w'); s.world=wd; wd.use_nodes=True; b=wd.node_tree.nodes.get('Background') or wd.node_tree.nodes.new('ShaderNodeBackground'); b.inputs[0].default_value=lin(world); b.inputs[1].default_value=amount
    c=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); s.collection.objects.link(c); s.camera=c; return s,c
def aim(cam,at,to,lens=45,roll=0):
    cam.location=at; q=(V(to)-V(at)).to_track_quat('-Z','Y'); cam.rotation_mode='QUATERNION'; cam.rotation_quaternion=q@Quaternion((0,0,1),rad(roll)); cam.data.lens=lens; cam.data.sensor_fit='VERTICAL'; cam.data.sensor_height=36
