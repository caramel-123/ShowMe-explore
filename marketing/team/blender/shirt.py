# The Showme shirt as real cloth. blender -b --python shirt.py -- <work folder> <sim|still|render> [first last]
import bpy, bmesh, math, sys, os, random
from mathutils import Vector, geometry, noise
A=sys.argv[sys.argv.index('--')+1:]; WORK,JOB=A[0],A[1]; HERE=os.path.dirname(os.path.abspath(__file__)); ART=os.path.join(HERE,'..','art')
FPS=60; N=300; U=1/304          # one Canva pixel of the flat shirt, in Blender units (the shirt is about 0.86 high)
clamp=lambda x:max(0,min(1,x)); io=lambda x:4*x**3 if x<.5 else 1-(-2*x+2)**3/2; out=lambda x:1-(1-x)**4
def spin(t): # seconds -> turn: hangs, shows the front, whips round to the back, and home again
    k=clamp((t-.05)/.85); a=-1.9*(1-out(k)); a+=math.sin(max(0,t-.6)*1.7)*.10*clamp((t-.6)/.5)*(1-clamp((t-2.05)/.25)); a+=math.pi*io(clamp((t-2.15)/.75)); a+=math.sin(max(0,t-3.0)*1.7)*.09*clamp((t-3.0)/.6); return a
def drop(t): k=clamp(t/.75); return 1.5*(1-out(k))
def outline(front): # half of the flat pattern, going down the right side; y goes down in Canva, up here
    nd=25 if front else 7; right=[]
    def curve(p,n):
        r=[]
        for i in range(n):
            q=i/n
            if len(p)==3: r.append(((1-q)**2*p[0][0]+2*q*(1-q)*p[1][0]+q*q*p[2][0],(1-q)**2*p[0][1]+2*q*(1-q)*p[1][1]+q*q*p[2][1]))
            else: r.append((p[0][0]+(p[1][0]-p[0][0])*q,p[0][1]+(p[1][1]-p[0][1])*q))
        return r
    neck=curve([(0,nd),(20 if front else 17,nd),(29,0)],8); seam=curve([(29,0),(78,18)],14)+curve([(78,18),(94,30),(128,93)],24); cuff=curve([(128,93),(96,124)],13); under=curve([(96,124),(80,103)],8)+curve([(80,103),(75,170),(77,260)],44); hem=curve([(77,260),(0,261)],21)+[(0,261)]
    return [('neck',neck),('seam',seam),('cuff',cuff),('under',under),('hem',hem)]
def panel(front):
    P=[];K=[]
    for kind,pts in outline(front):
        for p in pts: P.append(p); K.append(kind)
    n=len(P); L=[(-x,y) for x,y in P[1:-1]][::-1]; P2=P+L; K2=K+K[1:-1][::-1]; pts=[Vector((x,y)) for x,y in P2]; m=len(pts); edges=[(i,(i+1)%m) for i in range(m)]
    poly=[tuple(p) for p in pts]
    def inside(x,y):
        c=False; j=m-1
        for i in range(m):
            xi,yi=poly[i]; xj,yj=poly[j]
            if (yi>y)!=(yj>y) and x<(xj-xi)*(y-yi)/(yj-yi)+xi: c=not c
            j=i
        return c
    def far(x,y): return min((x-a)**2+(y-b)**2 for a,b in poly)>2.2**2
    random.seed(4); s=3.7; r=0; y=0
    while y<262:
        x=-130+(s/2 if r%2 else 0)
        while x<130:
            q=(x+random.uniform(-.5,.5),y+random.uniform(-.5,.5))
            if inside(*q) and far(*q): pts.append(Vector(q))
            x+=s
        y+=s*.866; r+=1
    v,_,f,*_=geometry.delaunay_2d_cdt(pts,edges,[list(range(m))],1,1e-4); return [tuple(p) for p in v],[tuple(q) for q in f],K2
def build():
    bpy.ops.wm.read_factory_settings(use_empty=True); bm=bmesh.new(); uv=bm.loops.layers.uv.new('flat'); seams={}; neck=[]
    for front in (True,False):
        v,f,K=panel(front); vs=[]
        for i,(x,y) in enumerate(v):
            kind=K[i] if i<len(K) else 'in'; key=(round(x,3),round(y,3)); corner=kind in('seam','under') or (kind=='cuff' and key in((128,93),(-128,93))) or (kind=='neck' and False)
            if corner and key in seams: vs.append(seams[key]); continue
            d=(0 if corner else 1.6 if kind!='in' else 5)*(1 if front else -1); w=bm.verts.new((x*U,-d*U,(130-y)*U)); vs.append(w)
            if corner: seams[key]=w
        ring=[i for i in range(len(K)) if K[i]=='neck' or (K[i]=='seam' and abs(abs(v[i][0])-29)<.01 and abs(v[i][1])<.01)]; ring.sort(key=lambda i:v[i][0],reverse=not front); neck+=[vs[i] for i in (ring if front else ring[1:-1])]
        for q in f:
            tri=[vs[i] for i in q]
            if len(set(tri))<3: continue
            a,b,c=[v[i] for i in q]; ccw=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>0   # y points down, so turning is mirrored
            if ccw==front: tri=tri[::-1]
            try: face=bm.faces.new(tri)
            except ValueError: continue
            face.material_index=0 if front else 1; face.smooth=True; look={id(vs[i]):v[i] for i in q}
            for l in face.loops: x,y=look[id(l.vert)]; l[uv].uv=(((x if front else -x)+152)/304,1-(y+22)/304)
    bm.verts.index_update(); loop=[w.index for w in neck]; me=bpy.data.meshes.new('shirt'); [me.materials.append(bpy.data.materials.new(q)) for q in 'fb']; bm.to_mesh(me); ob=bpy.data.objects.new('shirt',me); ob['neck']=loop; bpy.context.scene.collection.objects.link(ob); return ob
def cloth(ob,**k):
    m=ob.modifiers.new('cloth','CLOTH'); s=m.settings; s.quality=10; s.mass=.18; s.tension_stiffness=22; s.compression_stiffness=16; s.shear_stiffness=6; s.bending_stiffness=.35; s.tension_damping=6; s.compression_damping=6; s.shear_damping=6; s.bending_damping=.6; s.air_damping=1.4
    for a,b in k.items(): setattr(s,a,b)
    m.collision_settings.use_collision=False; return m
def freeze(ob,m):
    d=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(ob.evaluated_get(d),depsgraph=d); ob.modifiers.remove(m); ob.data=me
def pc2(path,frames):
    import struct
    with open(path,'wb') as f: f.write(struct.pack('<12siiffi',b'POINTCACHE2\0',1,len(frames[0])//3,0.,1.,len(frames))); [f.write(a.tobytes()) for a in frames]
ROWS=5
def collar(a,loop): # a ribbed band that follows the neck of the moving shirt
    import array; P=[Vector(a[i*3:i*3+3]) for i in loop]; n=len(P); c=sum(P,Vector())/n; top=max(p.z for p in P); o=array.array('f')
    for _ in range(3): P=[(P[i-1]+P[i]*2+P[(i+1)%n])/4 for i in range(n)]
    for k in range(ROWS):
        q=k/(ROWS-1)
        for p in P:
            d=Vector((-p.x*.62,0,17*U)); d.normalize(); w=p+d*(q*7.2-1.4)*U; w.y=p.y+(c.y-p.y)*.16*q; bulge=math.sin(q*math.pi)*.7*U; w.y+=bulge*(1 if p.y>c.y else -1); o.extend(w)
    return o
def calm(ob,frames): # the cloth's movement, mixed with the clean shape: soft folds, but tidy cuffs and no hard creases
    import numpy as np; R=np.array([v.co[:] for v in ob.data.vertices],'f'); ax=np.abs(R[:,0])/U; z=R[:,2]/U; e=np.array([q.vertices[:] for q in ob.data.edges]); n=np.bincount(e.ravel(),minlength=len(R))[:,None]
    # how far every point has moved from the flat pattern is made smooth, so the print stays true and the seams run straight
    me=ob.data; flat=np.zeros_like(R); uv=me.uv_layers['flat'].data
    for p in me.polygons:
        for l,v in zip(p.loop_indices,p.vertices): a=uv[l].uv; flat[v]=((a[0]*304-152)*(1 if p.material_index==0 else -1)*U,0,(130-((1-a[1])*304-22))*U)
    R0=R.copy(); D=R-flat
    for _ in range(16): m=np.zeros_like(D); np.add.at(m,e[:,0],D[e[:,1]]); np.add.at(m,e[:,1],D[e[:,0]]); D=D*.4+m/n*.6
    R=flat+D
    two={}; back=np.zeros(len(R),bool)
    for p in me.polygons:
        for k in p.edge_keys: two.setdefault(k,[]).append(p.material_index)
        if p.material_index: back[list(p.vertices)]=True
    F=np.array([k for k,m in two.items() if len(m)==1 or m[0]!=m[1]]); on=np.zeros(len(R),bool); on[F.ravel()]=True; edge=np.zeros(len(R),bool); edge[np.array([k for k,m in two.items() if len(m)==1]).ravel()]=True; seam=np.zeros(len(R),bool); seam[np.array([k for k,m in two.items() if len(m)>1 and m[0]!=m[1]]).ravel()]=True; corner=(edge&seam)[:,None]; on=on[:,None]; fn=np.maximum(np.bincount(F.ravel(),minlength=len(R)),1)[:,None]
    fx=flat[:,0]/U; fy=130-flat[:,2]/U; box=lambda x0,x1,y0,y1:np.maximum(np.maximum(x0-fx,fx-x1),np.maximum(y0-fy,fy-y1)); away=np.clip(np.where(back,box(-56,56,28,48),box(8,62,46,74))/14,0,1)[:,None]; W3=np.hstack([away,np.ones_like(away),away]) # under the print only the depth may change
    for _ in range(36): m=np.zeros_like(R); np.add.at(m,F[:,0],R[F[:,1]]); np.add.at(m,F[:,1],R[F[:,0]]); R=np.where(on&~corner,R*.5+m/fn*.5,R)
    for _ in range(12): m=np.zeros_like(R); np.add.at(m,e[:,0],R[e[:,1]]); np.add.at(m,e[:,1],R[e[:,0]]); R=np.where(on,R,R+(m/n-R)*.5*W3)
    arm=np.clip((ax-62)/22,0,1); line=np.exp(-((z-22)/26)**2)*.35; keep=(.55*(1-line)*(1-arm)+.10*arm)[:,None]; out=[]
    for a in frames:
        d=(np.frombuffer(a,'f').reshape(-1,3)-R0)
        for _ in range(14): m=np.zeros_like(d); np.add.at(m,e[:,0],d[e[:,1]]); np.add.at(m,e[:,1],d[e[:,0]]); d=d*.4+m/n*.6   # only the movement is smoothed, not the shirt
        out.append((R+d*keep).astype('f'))
    import array; return [array.array('f',o.tobytes()) for o in out]
def sim(only_shape=False):
    ob=build(); sc=bpy.context.scene; sc.render.fps=FPS; print('points',len(ob.data.vertices))
    m=cloth(ob,use_pressure=True,uniform_pressure_force=1.7,shrink_min=0,bending_stiffness=6,mass=.25); m.settings.effector_weights.gravity=0; sc.frame_start=1; sc.frame_end=60
    for f in range(1,61): sc.frame_set(f)
    freeze(ob,m); V=ob.data.vertices; mx=sum(v.co.x for v in V)/len(V); my=sum(v.co.y for v in V)/len(V); mz=max(v.co.z for v in V)-124*U
    for v in V: v.co-=Vector((mx,my,mz)); v.co.y*=.70; v.co.x*=1.09   # a body is wider than it is deep
    print('size after filling',[round(max(v.co[i] for v in V)-min(v.co[i] for v in V),3) for i in range(3)])
    if only_shape: import array; a=array.array('f',[c for v in ob.data.vertices for c in v.co]); pc2(os.path.join(WORK,'shirt.pc2'),[a]*2); pc2(os.path.join(WORK,'collar.pc2'),[collar(a,list(ob['neck']))]*2); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(WORK,'shirt.blend')); return
    g=ob.vertex_groups.new(name='hold')
    for v in ob.data.vertices: # the shoulders carry the shirt, the rest follows
        z=v.co.z/U; arm=clamp((abs(v.co.x)/U-70)/14); w=max(.012+.55*arm,clamp((z-25)/92)**2.4); g.add([v.index],w,'REPLACE')
    # an unseen shop mannequin fills the shirt, so it hangs the way it does on a person
    bm=ob.data.copy(); NV=[(v.co.copy(),v.normal.copy()) for v in bm.vertices]; c0=sum((a for a,_ in NV),Vector())/len(NV); out=sum(1 if n.dot(Vector((a.x-c0.x,a.y-c0.y,0)))>0 else -1 for a,n in NV); out=1 if out>0 else -1
    for v,(a,n) in zip(bm.vertices,NV): v.co=a-n*out*6.5*U; v.co.x*=.985
    body=bpy.data.objects.new('body',bm); sc.collection.objects.link(body); z=body.modifiers.new('round','SMOOTH'); z.factor=.5; z.iterations=12; z=body.modifiers.new('few','DECIMATE'); z.ratio=.2; body.modifiers.new('hit','COLLISION'); body.collision.thickness_outer=.004; body.collision.cloth_friction=6; body.hide_render=True
    for f in range(1,N+61):
        t=(f-61)/FPS
        for o in (ob,body): o.rotation_euler=(0,0,spin(max(t,0))); o.location=(0,0,drop(max(t,0))); o.keyframe_insert('rotation_euler',frame=f); o.keyframe_insert('location',frame=f)
    m=cloth(ob,use_pressure=True,uniform_pressure_force=.12,vertex_group_mass='hold',pin_stiffness=1.0,bending_stiffness=.9,mass=.25,quality=8); m.settings.effector_weights.gravity=.8; k=m.collision_settings; k.use_collision=True; k.collision_quality=2; k.distance_min=.004; m.point_cache.frame_start=1; m.point_cache.frame_end=N+60; sc.frame_end=N+60
    import array; frames=[]
    for f in range(1,N+61):
        sc.frame_set(f)
        if f>60: d=bpy.context.evaluated_depsgraph_get(); e=ob.evaluated_get(d).to_mesh(); a=array.array('f',[0])*(len(e.vertices)*3); e.vertices.foreach_get('co',a); frames.append(a)
    ob.modifiers.remove(m); pc2(os.path.join(WORK,'shirt-sim.pc2'),frames); frames=calm(ob,frames); pc2(os.path.join(WORK,'shirt.pc2'),frames); pc2(os.path.join(WORK,'collar.pc2'),[collar(a,list(ob['neck'])) for a in frames]); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(WORK,'shirt.blend'))
    print('size now',[round(x,2) for x in ob.dimensions])
def nodes(name): m=bpy.data.materials.new(name); m.use_nodes=True; t=m.node_tree; return m,t,t.nodes['Principled BSDF'],lambda k,**v:(lambda n:[setattr(n,a,b) for a,b in v.items()] and n or n)(t.nodes.new(k))
def fabric(name,img):
    m,t,p,new=nodes(name); L=t.links.new; uv=new('ShaderNodeTexCoord'); p.inputs['Roughness'].default_value=1; p.inputs['Sheen Weight'].default_value=.10; p.inputs['Sheen Roughness'].default_value=.6; p.inputs['Specular IOR Level'].default_value=.12
    base=(.0095,.0095,.0115,1)
    if img: i=new('ShaderNodeTexImage'); i.image=bpy.data.images.load(img); i.interpolation='Cubic'; L(uv.outputs['UV'],i.inputs['Vector']); g=new('ShaderNodeNewGeometry'); x=new('ShaderNodeMix',data_type='RGBA'); L(g.outputs['Backfacing'],x.inputs['Factor']); L(i.outputs['Color'],x.inputs[6]); x.inputs[7].default_value=base; L(x.outputs[2],p.inputs['Base Color'])
    else: p.inputs['Base Color'].default_value=base
    n=new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=520 if img else 90; n.inputs['Detail'].default_value=2; L(uv.outputs['UV'],n.inputs['Vector']); b=new('ShaderNodeBump'); b.inputs['Strength'].default_value=.28; b.inputs['Distance'].default_value=.002; h=n.outputs['Fac']
    if not img: w=new('ShaderNodeTexWave',wave_type='BANDS',bands_direction='X'); w.inputs['Scale'].default_value=34; L(uv.outputs['UV'],w.inputs['Vector']); h=w.outputs['Fac']; b.inputs['Strength'].default_value=.35
    L(h,b.inputs['Height']); L(b.outputs['Normal'],p.inputs['Normal']); return m
def light(n,loc,aim,size,power,col=(1,1,1)): d=bpy.data.lights.new(n,'AREA'); d.shape='RECTANGLE'; d.size,d.size_y=size; d.energy=power; d.color=col; o=bpy.data.objects.new(n,d); o.location=loc; o.rotation_euler=(Vector(aim)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.collection.objects.link(o)
def stage():
    bpy.ops.wm.open_mainfile(filepath=os.path.join(WORK,'shirt.blend')); sc=bpy.context.scene; ob=bpy.data.objects['shirt']; side=[p.material_index for p in ob.data.polygons]; ob.data.materials.clear(); [ob.data.materials.append(fabric('cloth '+n,os.path.join(ART,f'shirt-{n}.png'))) for n in ('front','back')]; ob.data.polygons.foreach_set('material_index',side)
    loop=list(ob['neck']); n=len(loop); me=bpy.data.meshes.new('collar'); a=[c for v in ob.data.vertices for c in v.co]; co=collar(a,loop); me.from_pydata([tuple(co[i*3:i*3+3]) for i in range(n*ROWS)],[],[(k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i) for k in range(ROWS-1) for i in range(n)]); me.shade_smooth()
    u=me.uv_layers.new(name='flat'); [setattr(u.data[l],'uv',((f.index%n+(q in(1,2)))/n*3,(f.index//n+(q>1))/ROWS)) for f in me.polygons for q,l in enumerate(f.loop_indices)]
    col=bpy.data.objects.new('collar',me); sc.collection.objects.link(col); me.materials.append(fabric('rib',None))
    for o,f in ((ob,'shirt'),(col,'collar')):
        c=o.modifiers.new('moves','MESH_CACHE'); c.cache_format='PC2'; c.filepath=os.path.join(WORK,f+'.pc2'); c.interpolation='LINEAR'; c.time_mode='FRAME'; c.play_mode='SCENE'; c.frame_start=61
        z=o.modifiers.new('soft','SUBSURF'); z.levels=z.render_levels=1 if f=='collar' else 0; 
        if f=='collar': z=o.modifiers.new('thick','SOLIDIFY'); z.thickness=2.2*U; z.offset=-1; z.use_rim=True
    col.rotation_euler=(0,0,0); col.parent=ob
    light('key',(-1.6,-2.4,1.5),(0,0,.03),(1.3,1.6),95,(1,.97,.92)); light('fill',(1.9,-2.2,.3),(0,0,.03),(1.6,1.6),30,(1,.93,.82)); light('rim L',(-1.7,1.3,.9),(0,0,.03),(.5,1.8),110,(1,.80,.42)); light('rim R',(1.7,1.3,.9),(0,0,.03),(.5,1.8),130,(1,.72,.32)); light('top',(0,.1,2.2),(0,0,.03),(1.4,.8),45)
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.9,.75,.55,1); w.node_tree.nodes['Background'].inputs[1].default_value=.35
    cam=bpy.data.cameras.new('cam'); cam.lens=85; co=bpy.data.objects.new('cam',cam); co.location=(0,-2.85,.10); co.rotation_euler=(Vector((0,0,-.005))-co.location).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(co); sc.camera=co
    r=sc.render; r.engine='BLENDER_EEVEE'; r.resolution_x=r.resolution_y=1200; r.film_transparent=True; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'; r.image_settings.compression=30; sc.eevee.taa_render_samples=16; sc.eevee.use_raytracing=False; sc.eevee.use_shadows=True; r.use_motion_blur=True; r.motion_blur_shutter=.5; sc.view_settings.view_transform='Standard'; r.use_persistent_data=True; return sc
if JOB in('sim','shape'): sim(JOB=='shape')
elif JOB=='calm': # again from the last simulation
    import array,struct; bpy.ops.wm.open_mainfile(filepath=os.path.join(WORK,'shirt.blend')); ob=bpy.data.objects['shirt']; d=open(os.path.join(WORK,'shirt-sim.pc2'),'rb').read(); nv=struct.unpack('<i',d[16:20])[0]*12; frames=calm(ob,[d[k:k+nv] for k in range(32,len(d),nv)]); pc2(os.path.join(WORK,'shirt.pc2'),frames); pc2(os.path.join(WORK,'collar.pc2'),[collar(a,list(ob['neck'])) for a in frames])
elif JOB=='still':
    sc=stage(); sc.render.resolution_percentage=60
    for t in A[2].split(','): sc.frame_set(61+int(float(t)*FPS)); sc.render.filepath=os.path.join(WORK,f'still-{float(t):.2f}.png'); bpy.ops.render.render(write_still=True)
elif JOB=='render':
    sc=stage()
    for f in range(int(A[2]),int(A[3])+1):
        high=f<=22; sc.render.resolution_y=1500 if high else 1200; sc.camera.data.sensor_fit='HORIZONTAL'; sc.camera.data.shift_y=.125 if high else 0 # more room above while it falls in, so it is never cut off
        sc.frame_set(61+f); sc.render.filepath=os.path.join(WORK,f'shirt-{61+f:04d}'); bpy.ops.render.render(write_still=True)
