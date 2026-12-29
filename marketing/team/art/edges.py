# Takes the stair-steps out of the edges of the enlarged cut-outs. Only the outline changes, never the person. python3 edges.py <folder with the first cut-outs>
import sys,os,numpy as np; from PIL import Image; from scipy.ndimage import gaussian_filter
H=os.path.dirname(os.path.abspath(__file__))
for n in ('mel','bun','liza','mei'):
    im=np.asarray(Image.open(f'{sys.argv[1]}/{n}-cut.png')).astype(float); a=im[...,3]/255; p=np.pad(a,24,mode='edge')
    s=gaussian_filter(p,5.0)[24:-24,24:-24]; k=np.clip((s-.40)/.34,0,1); k=k*k*(3-2*k)
    rgb=im[...,:3]; core=(a>.95).astype(float); core=(gaussian_filter(core,2)>.93).astype(float); w=gaussian_filter(core,7); fill=np.stack([gaussian_filter(rgb[...,c]*core,7) for c in range(3)],2)/np.maximum(w,1e-3)[...,None]; q=np.where(w>.02,1-np.clip(gaussian_filter(core,1.6),0,1),0)[...,None]; rgb=rgb*(1-q)+fill*q
    Image.fromarray(np.dstack([np.clip(rgb,0,255),k*255]).round().astype('u1')).save(f'{H}/{n}-cut.png'); print(n,'changed',round(float(abs(k-a).mean())*100,2),'%')
