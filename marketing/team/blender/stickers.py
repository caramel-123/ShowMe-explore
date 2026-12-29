# The stickers land on a dark table, one on every beat. blender -b --python stickers.py -- <work> <still|render> <wide|tall> [times | first last]
import bpy, math, sys, os, json, random
from mathutils import Vector
A=sys.argv[sys.argv.index('--')+1:]; WORK,JOB,FMT=A[:3]; HERE=os.path.dirname(os.path.abspath(__file__)); ART=os.path.join(HERE,'..','art','stickers'); SZ=json.load(open(os.path.join(ART,'sizes.json')))
FPS=60; SEC=5.0; TALL=FMT=='tall'; Z=1/1000 # a thousand sheet pixels are one unit
# name, x, y, turn in degrees, size, when it lands
WIDE=[('name-yellow',-.10,1.02,3,1.25,.25),('ring-black',-2.05,.98,-8,1.12,.50),('show-me-how',1.95,1.02,6,1.10,.75),('steps',-3.35,.10,5,1.0,1.00),('qr',3.50,.42,-6,1.0,1.25),('tap-here',-1.72,-.36,9,1.1,1.50),('unstuck',.05,-.18,-4,1.12,1.75),('q-wifi',2.02,-.36,-3,.86,2.00),('ring-yellow',-3.75,-1.36,-10,.92,2.25),('q-letters',-1.75,-1.42,-4,.92,2.50),('tile-yellow',3.62,-1.30,8,.95,2.75),('q-call',.72,-1.20,4,.90,3.00),('n1',-1.02,.52,0,.8,3.125),('n-ring',1.02,.42,0,.8,3.25),('n2',2.42,-1.10,0,.8,3.375),('ask-me',-3.72,1.46,-12,.82,3.50)]
TALLS=[('name-yellow',-.28,2.62,-4,1.10,.25),('ring-black',1.02,2.30,9,1.0,.50),('show-me-how',-.55,1.48,5,1.02,.75),('tap-here',1.00,1.22,-8,.98,1.00),('steps',.28,.18,-3,1.0,1.25),('q-wifi',-.22,-.92,3,.84,1.50),('qr',-.86,-2.02,-6,.92,1.75),('unstuck',.62,-1.62,5,.98,2.00),('ring-yellow',-1.18,.30,-12,.80,2.25),('q-letters',.42,-2.42,-3,.74,2.50),('tile-yellow',1.14,-.72,10,.62,2.75),('n3',1.36,-2.28,0,.7,3.00),('n1',-1.42,-.42,0,.7,3.125),('n2',.18,.98,0,.7,3.25),('n-ring',1.42,.52,0,.7,3.375),('ask-me',-1.12,2.02,8,.66,3.50)]
LAY=TALLS if TALL else WIDE; clamp=lambda x:max(0,min(1,x))
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.render.fps=FPS
def mat(n): m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; return m,t,t.nodes['Principled BSDF']
def sticker(k,row):
    n,x,y,turn,size,at=row; w,h=[v*Z*size for v in SZ[n]]; nx=max(6,min(40,int(w/.05))); ny=max(6,min(30,int(h/.05))); me=bpy.data.meshes.new(n); P=[(w*(i/nx-.5),h*(j/ny-.5),0) for j in range(ny+1) for i in range(nx+1)]
    me.from_pydata(P,[],[(j*(nx+1)+i,j*(nx+1)+i+1,(j+1)*(nx+1)+i+1,(j+1)*(nx+1)+i) for j in range(ny) for i in range(nx)]); me.shade_smooth(); u=me.uv_layers.new()
    for l in me.loops: q=me.vertices[l.vertex_index].co; u.data[l.index].uv=(q.x/w+.5,q.y/h+.5)
    o=bpy.data.objects.new(n,me); sc.collection.objects.link(o); m,t,p=mat(n); i=t.nodes.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(os.path.join(ART,n+'.png')); i.extension='CLIP'; t.links.new(i.outputs['Color'],p.inputs['Base Color']); t.links.new(i.outputs['Alpha'],p.inputs['Alpha']); p.inputs['Roughness'].default_value=.34; p.inputs['Specular IOR Level'].default_value=.42; p.inputs['Coat Weight'].default_value=.12; p.inputs['Coat Roughness'].default_value=.12; m.surface_render_method='DITHERED'; me.materials.append(m)
    # curl: the sticker is bent like fresh vinyl while it flies, and flattens as it lands
    o.shape_key_add(name='flat'); b=o.shape_key_add(name='curl'); d=Vector((math.cos(k*2.4),math.sin(k*2.4)*.6+.3)).normalized(); R=max(w,h)*.62
    for v in b.data: s=v.co.x*d.x+v.co.y*d.y; a=s/R; v.co.x+=d.x*(R*math.sin(a)-s); v.co.y+=d.y*(R*math.sin(a)-s); v.co.z+=R*(1-math.cos(a))
    random.seed(k+3); fx=x*1.0+random.uniform(-1.2,1.2); fy=y-random.uniform(1.0,2.2); spin=random.choice((-1,1))*random.uniform(.8,1.5); rest=.012+.006*k; T0=at-.42
    for f in range(0,int(SEC*FPS)+1):
        t=f/FPS; q=clamp((t-T0)/.42); e=q*q*(1.6-.6*q) if q<1 else 1; g=t-at; ring=math.exp(-13*g)*math.cos(38*g) if g>0 else 0
        o.location=(fx+(x-fx)*(1-(1-q)**2),fy+(y-fy)*(1-(1-q)**2),rest+(1-e)*5.2); o.rotation_euler=((1-e)*.95*math.cos(k),(1-e)*.8*math.sin(k*1.7),math.radians(turn)+(1-q)**1.5*spin); b.value=.85*(1-q)**.6+(.10*ring if g>0 else 0) if q<1 else max(-.0,.10*ring); s=1 if t>=T0 else 0; o.scale=(s*(1+.045*ring),)*2+(s,)
        o.keyframe_insert('location',frame=f); o.keyframe_insert('rotation_euler',frame=f); o.keyframe_insert('scale',frame=f); b.keyframe_insert('value',frame=f)
    return o
for k,row in enumerate(LAY): sticker(k,row)
# the table
me=bpy.data.meshes.new('table'); me.from_pydata([(-20,-20,0),(20,-20,0),(20,20,0),(-20,20,0)],[],[(0,1,2,3)]); tb=bpy.data.objects.new('table',me); sc.collection.objects.link(tb); m,t,p=mat('table'); p.inputs['Base Color'].default_value=(.016,.016,.019,1); p.inputs['Roughness'].default_value=.75; p.inputs['Specular IOR Level'].default_value=.15; n=t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=140; bu=t.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.06; t.links.new(n.outputs['Fac'],bu.inputs['Height']); t.links.new(bu.outputs['Normal'],p.inputs['Normal']); me.materials.append(m)
def light(loc,aim,size,power,col): d=bpy.data.lights.new('l','AREA'); d.shape='RECTANGLE'; d.size,d.size_y=size; d.energy=power; d.color=col; o=bpy.data.objects.new('l',d); o.location=loc; o.rotation_euler=(Vector(aim)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o)
light((-6.5,3.0,6.0),(0,0,0),(5,5),430,(1,.97,.93)); light((5,-3,5),(0,0,0),(4,4),260,(1,.86,.62)); light((0,7,3),(0,1,0),(8,1.2),300,(1,.80,.45))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.8,.85,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=.18
cam=bpy.data.cameras.new('c'); cam.lens=36 if TALL else 50; cam.sensor_fit='VERTICAL' if TALL else 'HORIZONTAL'; c=bpy.data.objects.new('c',cam); sc.collection.objects.link(c); sc.camera=c
for f in range(0,int(SEC*FPS)+1): # a slow move over the table, a little shake with every landing
    t=f/FPS; q=t/SEC; e=1-(1-q)**2; D=(11.9-.7*e) if TALL else (13.9-.9*e); ay=-.50 if TALL else -.42; tilt=.42-.16*e; knock=sum(math.exp(-20*(t-r[5]))*math.sin(60*(t-r[5]))*.012 for r in LAY if t>r[5]); c.location=((.35-.7*e)*(.5 if TALL else 1),ay-math.sin(tilt)*D,math.cos(tilt)*D+knock); c.rotation_euler=(tilt,0,(.03-.06*e)); c.keyframe_insert('location',frame=f); c.keyframe_insert('rotation_euler',frame=f)
r=sc.render; r.engine='BLENDER_EEVEE'; r.resolution_x,r.resolution_y=(1080,1920) if TALL else (1920,1080); r.image_settings.file_format='JPEG'; r.image_settings.quality=95; sc.eevee.taa_render_samples=16; sc.eevee.use_shadows=True; sc.eevee.use_raytracing=False; r.use_motion_blur=True; r.motion_blur_shutter=.5; sc.view_settings.view_transform='Standard'; sc.view_settings.exposure=.22; r.use_persistent_data=True
if JOB=='still':
    r.resolution_percentage=40
    for q in A[3].split(','): sc.frame_set(int(float(q)*FPS)); r.filepath=os.path.join(WORK,f'st-{FMT}-{float(q):.2f}.jpg'); bpy.ops.render.render(write_still=True)
else: # every frame while stickers land, every second one after that (the film blends between them)
    for f in range(int(A[3]),int(A[4])+1):
        p=os.path.join(WORK,f'stickers-{FMT}-{f:04d}.jpg')
        if (f%2 and f>236) or os.path.exists(p): continue
        sc.frame_set(f); r.filepath=p; bpy.ops.render.render(write_still=True)
