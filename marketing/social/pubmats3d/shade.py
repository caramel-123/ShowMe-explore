# Turns the soft grey shadow of a set into one flat, pale grey shape. python3.11 shade.py <folder> scene scene ...
import sys,os,json,numpy as np; from PIL import Image,ImageFilter
def soft(v,n):                                              # a quick blur: three running averages, both ways
    for _ in range(3):
        for ax in (0,1): q=np.cumsum(np.pad(v,[(n+1,n) if i==ax else (0,0) for i in (0,1)],'edge'),ax); L=v.shape[ax]; v=(np.take(q,range(2*n+1,2*n+1+L),ax)-np.take(q,range(0,L),ax))/(2*n+1)
    return v
D=sys.argv[1]; GREY=np.array((214,220,232))/255; DOT=dict(push=(700,900,560),booth=(540,800,520),thanks=(540,810,500))
for j in sys.argv[2:]:
    O=GREY; a=np.asarray(Image.open(f'{D}/{j}.png').convert('RGBA')).astype(float)/255; C=a[...,:3]*a[...,3:]; f=f'{D}/{j}-cut.png'
    if os.path.exists(f):
        m=np.asarray(Image.open(f).convert('RGBA')).astype(float)[...,3]/255; s=np.clip((a[...,3]-m)/np.maximum(1-m,.02),0,1); s[m>.98]=0; k=max(1,a.shape[1]//360); s=np.asarray(Image.fromarray((s*255).astype('uint8')).filter(ImageFilter.MedianFilter(2*k+1))).astype(float)/255
        g=lambda v:soft(v,2*k+1); s=g(s*(1-m))/np.maximum(g(1-m),.02)   # smooth edge, no gap next to the person
        t=np.clip((s-.17)/.014,0,1)*(1-m)*(j!='steps'); h,w=t.shape; k=w/1080
        if j in DOT: y,x=np.mgrid[:h,:w]; X,Y,R=DOT[j]; t=t*np.clip(R*k-np.hypot(x-X*k,y-Y*k),0,1)   # only on the white dot, never on the yellow
        A=np.clip(m+t,0,1); C=np.minimum(C,m[...,None])+O*t[...,None]; print(j,'darkest shadow',round(float(s.max()),2),'shadow area',round(float((t>.5).mean()),3))
    else: A=a[...,3]
    out=np.dstack((np.where(A[...,None]>0,C/np.maximum(A[...,None],1e-4),0),A)); Image.fromarray((np.clip(out,0,1)*255+.5).astype('uint8'),'RGBA').save(f'{D}/{j}-flat.png')
