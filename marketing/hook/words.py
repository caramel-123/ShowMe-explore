# Puts the shots together, adds the big words, and pipes everything to ffmpeg. python3.11 words.py <frames folder> <out.mp4>   or   ... --look 10,200,317 <out.jpg>
import sys,os,math,subprocess; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from times import *; from PIL import Image,ImageChops,ImageDraw,ImageFont; from functools import lru_cache
O,OUT=sys.argv[1],sys.argv[-1]; W,H=1080,1920; Y,OR,K,WH=(255,214,10),(255,138,0),(17,17,20),(255,255,255)
@lru_cache(None)
def font(size): f=ImageFont.truetype(HERE+'/../film/fonts/Quicksand.ttf',size); f.set_variation_by_axes([700]); return f
@lru_cache(None)
def words(txt,size,plate=True,hot=Y,base=WH,block=K):
    # lines split by |, *these words* in the hot colour, on a solid black block with round corners
    F=font(size); rows=[]; on=False
    for line in txt.split('|'):
        seg=[]; 
        for i,part in enumerate(line.split('*')):
            if i: on=not on
            if part: seg.append((part,on))
        rows.append(seg)
    wd=[sum(F.getlength(p) for p,_ in r) for r in rows]; lh=int(size*1.16); px,py=(int(size*(.52 if block==K else .36)),int(size*(.30 if block==K else .12))) if plate else (20,20); w,h=int(max(wd))+px*2,lh*len(rows)+py*2; S=2; im=Image.new('RGBA',(w*S,h*S),(0,0,0,0)); d=ImageDraw.Draw(im); F2=font(size*S)
    if plate: d.rounded_rectangle((0,0,w*S-1,h*S-1),radius=int(min(size*.62,h/2)*S),fill=block+(255,))
    for i,r in enumerate(rows):
        x=(w-wd[i])/2*S; b=(py+lh*i+lh*.80)*S
        for p,o in r: d.text((x,b),p,font=F2,fill=(hot if o else base)+(255,),anchor='ls'); x+=F2.getlength(p)
    return im.resize((w,h),Image.LANCZOS)
def pop(u): return 1 if u>=1 else 1+2.4*(u-1)**3+1.4*(u-1)**2                     # comes in a little too big, then settles
def put(im,w,cx,cy,k=1,turn=0):
    if k!=1 or turn: w=w.resize((max(2,int(w.width*k)),max(2,int(w.height*k))),Image.BICUBIC); w=w.rotate(turn,Image.BICUBIC,expand=True) if turn else w
    im.paste(w,(int(cx-w.width/2),int(cy-w.height/2)),w)
# words on screen: which lines together, from, to, size, height on the screen
HIGH=dict(town=1430,me=205,daily=1440,call=960,blink=1440,alone=370,dot=205); SHOW=[]
for n,_,a0,a1,t0,sp,_,parts in LINES:
    key=next(k for k in CUTS if SHOT[k][0]<=t0<SHOT[k][1])
    for w0,txt,size in parts: SHOW.append([txt,t0+(w0-a0)/sp,SHOT[key][1],size,HIGH[key],key])
for q,b in zip(SHOW,SHOW[1:]):
    if q[5]==b[5]: q[2]=b[1]                                 # every caption stays until the next one, or until the scene ends
@lru_cache(2)
def shot(n,i): return Image.open(f'{O}/full/{n}/{i:04d}.jpg').convert('RGB')
def frame(i):
    last=i; key,i=where(i)
    if key=='call':
        im=Image.new('RGB',(W,H)); im.paste(shot('callm',i),(0,0)); im.paste(shot('calls',i),(0,960))
    else: im=shot(key,i).copy()
    for txt,a,b,size,y,sh in SHOW:
        if sh!=key or not f(a)<=i<f(b): continue
        if key not in ('dot','alone'): put(im,words(txt,size),W/2,y,pop((i-f(a)+1)/5)); continue
        front=im.copy(); put(im,words(txt,size,False),W/2,y,pop((i-f(a)+1)/5)); r,g,b2=front.split()                          # the falling dot passes in front of the words
        im.paste(front,(0,0),ImageChops.lighter(ImageChops.lighter(r,g),b2).point(lambda v:max(0,min(255,(v-42)*5))))
    for txt,a,b,size,tilt in (('MA!',10.62,11.20,430,-5),('AGAIN?!',11.22,12.14,238,4)):              # the shout: no block, just huge
        if f(a)<=i<f(b): k=(i-f(a)); s=1.12-.12*min(1,k/3); put(im,words(txt,size,False,WH,WH),W/2+9*math.sin(k*2.7)*math.exp(-k/9),240 if size>300 else 262,s,tilt+1.6*math.sin(k*2.1)*math.exp(-k/9))
    for q,h in enumerate(COLD+HARD):                                                               # HUSS, one for every breath
        if f(h)<=i<f(h)+int(STEP*FPS)-1 and not(q<2 and i>=f(.96)) and not(q>=2 and i>=f(17.5)): k=i-f(h); put(im,words('HUSS',330 if q<4 else 250,q>=4,Y,(WH,K,WH,K,K,K,K,K)[q],Y),W/2,1500 if q<4 else 1540,(1.30-.30*min(1,k/3) if q<4 else 1.12-.12*min(1,k/3))+.012*k,(-7,6)[q%2])
    if last>=FRAMES-3: im=Image.blend(im,Image.new('RGB',(W,H),(0,0,0)),(last-FRAMES+4)/3*.9)                # straight into the dark start of the team film
    return im
if '--look' in sys.argv:
    L=[int(x) for x in sys.argv[sys.argv.index('--look')+1].split(',')]; ims=[frame(i).resize((270,480),Image.LANCZOS) for i in L]; c=min(7,len(L)); S=Image.new('RGB',(c*276,((len(L)+c-1)//c)*486),'#888')
    for k,(i,m) in enumerate(zip(L,ims)): S.paste(m,((k%c)*276,(k//c)*486)); ImageDraw.Draw(S).text(((k%c)*276+5,(k//c)*486+4),str(i),fill='#ff0000')
    S.save(OUT,quality=90)
else:
    p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,fps=60,format=yuv420p','-c:v','libx264','-preset','medium','-crf','17','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv',OUT],stdin=subprocess.PIPE)
    for i in range(FRAMES): p.stdin.write(frame(i).tobytes())
    p.stdin.close(); sys.exit(p.wait())
