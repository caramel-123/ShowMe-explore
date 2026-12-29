# Flat 2D cartoon posts for Showme, 1080 x 1350. Yellow and orange are only ever the logo's two shades.
# python3.11 draw.py <out folder>   writes <post>-back.svg, <post>-front.svg, <post>-preview.svg and posts.json
import sys,os,json,math,random
sys.dont_write_bytecode=True
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/..')
from pieces import I,c,r,p,ring,limb,word,GS,CM,UPM,SVGPathPen,TransformPen
Y,O='#FFD60A','#FF8A00'
K,W,B,BD,S,G,GD,PK,PD,V,VD,N,K2='#111114','#FFFFFF','#2F6BFF','#1B4FD6','#D6E7FF','#17B978','#0D8F5A','#FF6B9E','#DB3F78','#6C4DFF','#4C31CC','#17154A','#2C2C38'
g=lambda b,t,n='':f'<g{f" id={chr(34)}{n}{chr(34)}" if n else ""} transform="{t}">{b}</g>'
def spark(x,y,s,f): return p(f'M{x} {y-s}C{x+s*.14} {y-s*.24} {x+s*.24} {y-s*.14} {x+s} {y}C{x+s*.24} {y+s*.14} {x+s*.14} {y+s*.24} {x} {y+s}C{x-s*.14} {y+s*.24} {x-s*.24} {y+s*.14} {x-s} {y}C{x-s*.24} {y-s*.14} {x-s*.14} {y-s*.24} {x} {y-s}Z',f)
def cloud(x,y,k,f=W): return g(c(70,70,48,f)+c(140,46,62,f)+c(214,72,46,f)+r(30,66,226,54,27,f),f'translate({x} {y}) scale({k})')
def burst(x,y,a,b,n,w,fs,off=0): return ''.join(r(x-w/2,y-b,w,b-a,w/2,fs[i%len(fs)],f'rotate({off+i*360/n:.1f} {x} {y})') for i in range(n))
def phone(w,h,scr,inner='',body=K,side=K2,q=62): return r(-w/2+18,-h/2+16,w,h,q,side)+r(-w/2,-h/2,w,h,q,body)+r(-w/2+20,-h/2+20,w-40,h-40,q-20,scr)+inner+r(-46,-h/2+34,92,22,11,body)
def glove(sl,kind='point',cuff=W):
    s=r(140,470,140,700,0,sl)+r(152,330,116,150,30,W)+r(122,424,176,70,30,cuff if cuff!=W else S)
    if kind=='point': s+=r(120,214,184,172,64,W)+r(120,84,62,220,31,W)+''.join(r(x,y,44,h,22,S) for x,y,h in ((184,206,96),(226,214,88),(264,230,74)))+r(132,308,124,48,24,S,'rotate(-10 190 330)')
    if kind=='thumb': s+=r(114,190,186,196,60,W)+r(118,74,68,190,34,W,'rotate(-8 150 180)')+''.join(r(x,y,w,45,22.5,S) for x,y,w in ((192,194,126),(184,242,140),(186,290,134),(194,338,114)))
    return s
def glyph(n,col,on): return I[n].replace(K,'@k').replace(Y,on).replace(O,on).replace('@k',col)
def tile(n,x,y,s,f,fd,col=W,rot=0):
    q=s*.26; return g(r(-s/2,-s/2+s*.09,s,s,q,fd)+r(-s/2,-s/2,s,s,q,f)+g(glyph(n,col,f),f'translate({-s*.32} {-s*.32}) scale({s*.0064})'),f'translate({x} {y}) rotate({rot})')
def tap(x,y,q,halo=W): return c(x,y,q*1.5,halo)+c(x,y,q,O)
def note(x,y,k,f,a=0): return g(r(20,-120,14,130,7,f)+g(c(0,0,1,f),'translate(4 10) scale(32 24) rotate(-14)')+p('M20-120c30 6 62 22 60 66-8-20-32-28-60-28z',f),f'translate({x} {y}) rotate({a}) scale({k})')
def confetti(seed,n,box,cols,skip=(),drop=lambda x,y:False):
    R=random.Random(seed); s=''; done=0; kept=[]
    while done<n:
        x,y=R.uniform(box[0],box[2]),R.uniform(box[1],box[3])
        if any(a<x<q and b<y<d for a,b,q,d in skip): continue
        f=cols[done%len(cols)]; x,y=round(x),round(y)
        if done%3: q=R.choice((9,12,15)); m=(x,y); d=c(x,y,q,f)
        else: a=R.randrange(180); t=math.radians(a); m=(x+8*math.cos(t)-20*math.sin(t),y+8*math.sin(t)+20*math.cos(t)); d=r(x,y,16,40,8,f,f'rotate({a} {x} {y})')
        done+=1
        if drop(*m) or any(math.hypot(m[0]-u,m[1]-v)<40 for u,v in kept): continue
        kept.append(m); s+=d
    return s
def oncard(x,y):
    for X,Yy,a in ((320,760,-7),(760,880,6)):
        t=math.radians(-a); u=(x-X)*math.cos(t)-(y-Yy)*math.sin(t); v=(x-X)*math.sin(t)+(y-Yy)*math.cos(t)
        if -265<u<275 and -295<v<335: return True
    return False
def balloon(x,y,k,f,fd,a=0): return limb(f'M{x} {y+150*k:.0f}Q{x} {(y+150*k+960)/2+60:.0f} 540 960',7,K)+g(p('M-16 158l16-26 16 26z',fd)+p('M0-140C84-140 118-76 118-10 118 70 50 142 0 142S-118 70-118-10C-118-76-84-140 0-140Z',f)+p('M118-10C118 70 50 142 0 142C34 118 72 60 72-10C72-70 48-116 22-138C88-130 118-72 118-10Z',fd)+r(-78,-86,26,70,13,W if f!=W else S,'rotate(24 -65 -50)'),f'translate({x} {y}) rotate({a}) scale({k})')
def house(x,y,k,f,fd): return g(r(30,120,220,170,14,f)+r(170,120,80,170,14,fd)+p('M140 6a20 20 0 0 1 26 0l116 104a16 16 0 0 1-10 28h-264a16 16 0 0 1-10-28z',K)+r(60,190,56,100,18,K)+r(150,180,54,50,12,W),f'translate({x} {y}) scale({k})')
def tree(x,y,k,f=G): return g(r(-12,40,24,120,10,K)+c(0,0,62,f)+c(-40,40,44,f)+c(42,38,46,f),f'translate({x} {y}) scale({k})')

dash=lambda x,y,a,f,l=46:r(-9,-l/2,18,l,9,f,f'translate({x} {y}) rotate({a})')
posts=[]
def post(n,name,bg,logo,back,texts,front='',photos=()): posts.append(dict(n=n,name=name,bg=bg,logo=logo,back=back,front=front,texts=texts,photos=list(photos)))
T=lambda s,x,y,style,f,align='LEFT',**k:dict(s=s,x=x,y=y,style=style,f=f,align=align,**k)
# 1
wave=lambda R,w,f:limb(f'M{R*math.cos(.62):.0f} {-R*math.sin(.62):.0f}A{R} {R} 0 0 1 {R*math.cos(.62):.0f} {R*math.sin(.62):.0f}',w,f)
scr=c(0,-70,112,W)+g(glyph('play',K,W),'translate(-76 -146) scale(1.52)')+r(-140,190,280,34,17,W)+r(-140,190,206,34,17,K)+tap(66,207,30)
back=c(720,1010,520,BD)+g(wave(330,34,W)+wave(420,34,Y),'translate(690 930) rotate(8)')+g(r(-256,-256,60,140,24,O)+r(-246,-84,50,140,24,K2)+phone(440,800,Y,scr),'translate(720 960) rotate(8)')+g(glove(PK),'translate(478 742) rotate(98) scale(1.02) translate(-151 -84)')+note(330,1130,1.15,Y,-12)+note(180,1010,.85,W,10)+note(120,1220,.8,PK,-6)
post('01','Tip - louder video',B,'dark',back,[T("Can’t hear\nthe video?",64,142,'Headline',W),T('While it plays, press\nthe top button on the side.',64,406,'Words',W)])
# 2
back=c(540,1330,640,O)+word('?',930,330,330,W)+tile('video',206,830,280,B,BD,rot=-7)+tile('camera',540,770,280,PK,PD,rot=3)+tile('photo',874,830,280,G,GD,rot=8)+''.join(c(x,y,46,K) for x,y in ((206,1070),(540,1010),(874,1070)))+r(264,1180,552,104,52,K)+spark(70,620,34,W)+spark(1000,560,26,W)
post('02','Quiz - video call',Y,'yellow',back,[T('Which one\nstarts a\nvideo call?',64,142,'Headline',K)]+[T(s,x,y-30,'Field',W,'CENTER',bold=1) for s,x,y in (('1',206,1070),('2',540,1010),('3',874,1070))]+[T('Comment 1, 2 or 3',540,1202,'Words',W,'CENTER')])
# 3
bub=r(64,196,952,330,84,W)+p('M250 500L240 640Q242 652 254 644L420 510Z',W)
sock=r(790,800,190,240,44,W)+r(790,1000,190,40,20,S)+c(845,900,17,K)+c(925,900,17,K)+r(872,942,26,38,13,K)
rout=g(r(-6,-250,28,260,14,K)+r(330,-250,28,260,14,K)+c(8,-250,24,Y)+c(344,-250,24,Y),'translate(150 960)')+r(76,950,420,170,54,BD)+r(76,930,420,170,54,B)+''.join(c(x,1015,17,f) for x,f in ((150,S),(206,S),(262,S)))+r(330,998,110,34,17,BD)
wire=limb('M496 1040C620 1040 560 1230 700 1220C800 1214 760 1130 716 1120',20,K)
plug=g(r(-62,-50,124,120,34,K)+r(-36,-104,20,64,8,W)+r(16,-104,20,64,8,W)+r(-22,60,44,46,14,K),'translate(706 1040) rotate(-10)')
back=r(0,1120,1080,230,0,PD)+bub+sock+rout+wire+plug+word('z',300,760,90,W)+word('z',372,690,120,W)+dash(640,868,-38,Y)+dash(704,846,-8,Y)+dash(762,866,24,Y)
post('03','Things moms say',PK,'plain',back,[T('Things moms say',1016,58,'Field',K,'RIGHT',bold=1),T('I think I deleted\nthe internet.',116,238,'Title2',K),T('Got this call before? Tell us yours.',64,1258,'Words',W)])
# 4
fw=lambda x,y,k,fs:burst(x,y,40*k,110*k,12,14*k,fs)+burst(x,y,136*k,160*k,12,14*k,fs[::-1],15)+c(x,y,14*k,fs[0])
hat=g(p('M0-150Q8-160 16-150L92 40H-76Z',PK)+c(-14,-20,13,Y)+c(34,-50,13,W)+c(30,14,13,Y)+c(8,-158,24,Y),'translate(398 824) rotate(-15)')
back=fw(850,330,1.35,[Y,PK])+fw(930,640,.8,[S,G])+fw(640,600,.7,[O,W])+fw(110,640,.62,[PK,S])+p('M0 1190Q540 1080 1080 1190V1350H0Z',VD)+g(word('2',0,0,460,Y),'translate(164 1010) rotate(-7)')+ring(424,1006,168,100,O)+c(448,982,38,O)+hat+g(word('2',0,0,460,PK),'translate(690 1010) rotate(6)')+g(word('7',0,0,460,S),'translate(930 1000) rotate(-5)')
post('04','New Year 2027',N,'dark',back,[T('This year,\nI’ll do it',64,142,'Headline',W),T('myself.',64,388,'Headline',Y),T('Happy New Year from Showme',64,1236,'Words',W)])
# 5
R=random.Random(11); pts=[(690,830,46)]; dots=''; cols=[B,PK,G,V,Y,S,K]
for q in (74,60,46,34,24,16):
    for _ in range(2600):
        x,y=R.uniform(-20,1100),R.uniform(424,1100)
        if y-q>424 and all(math.hypot(x-a,y-b)>q+d+12 for a,b,d in pts): pts.append((x,y,q)); dots+=c(round(x),round(y),q,cols[len(pts)%7])
        if len(pts)>[0,14,30,60,100,160,240][(74,60,46,34,24,16).index(q)+1]: break
back=dots+c(690,830,46,O)+p('M0 1100H1080V1350H0Z',K)
post('05','Event - find the dot',W,'light',back,[T('Find the\norange dot.',64,142,'Headline',K)]+sum([[T(a,x,1140,'Small',W),T(b,x,1190,'Field2',Y)] for a,b,x in (('What','[Event name]',64),('When','[Day, date]',440),('Where','[Place]',760))],[]))
# 6
gift=g(r(-150,10,300,210,28,V)+r(40,10,110,210,28,VD)+r(-172,-54,344,84,26,Y)+r(-26,-54,52,274,0,W)+limb('M0-60C-120-190-170-60 0-60C120-190 170-60 0-60',26,W),'translate(540 1000)')
back=balloon(186,740,1.02,B,BD,-8)+balloon(894,740,1.02,PK,PD,8)+balloon(364,650,1.1,Y,W,-3)+balloon(716,650,1.1,G,GD,4)+balloon(540,700,1.2,W,S,0)+gift+confetti(5,30,(40,930,1040,1190),[W,Y,B,PK,V],[(330,900,750,1260)],lambda x,y:y<992 and 165<x<915)
post('06','Thank you - number',O,'plain-bottom',back,[T('0,000',540,56,'Big',K,'CENTER'),T('people did it themselves.\nThank you for learning with us.',540,1248,'x',K,'CENTER')][:1]+[T('people did it themselves.',540,366,'Words',K,'CENTER'),T('Thank you!',64,1220,'Title',K)])
# 7
its=[('wifi','Wi-Fi','Internet',B,BD),('bell','Bell','Something new',PK,PD),('lock','Lock','Safe or closed',G,GD),('settings','Gear','Settings',V,VD),('mic','Mic','Talk to it',K,K2),('battery','Battery','Power left',O,K)]
back='';tx=[T('What do these\npictures mean?',64,142,'Title2',K)]
for i,(ic,a,b,f,fd) in enumerate(its):
    x,y=150+(i%2)*500,500+(i//2)*226; back+=tile(ic,x,y,168,f,fd,K if f==O else W,rot=(-4,4,3,-3,-3,4)[i]); tx+=[T(a,x+112,y-56,'Field2',K),T(b,x+112,y+2,'Small',K)]
back+=r(0,1130,1080,220,0,Y)+p('M846 1090h140v210l-70-56-70 56z',O)+g(glyph('heart',W,O),'translate(870 1110) scale(.92)')
post('07','Little pictures',S,'light',back,tx+[T('Save this for Mom.',64,1200,'Title',K)])
# 8
st=lambda x,y,f,fd:r(x+14,y+14,304,1400,40,fd)+r(x,y,304,1400,40,f)
ask=r(98,700,230,170,60,W)+p('M150 850l-14 74q0 10 10 4l84-66z',W)+word('?',213,785,130,O)
see=g(phone(170,300,W,tap(0,14,34,Y),q=40),'translate(540 688) rotate(-6)')
got=g(glove(PK,'thumb'),'translate(884 350) rotate(6) scale(.78) translate(-210 -60)')
back=got+st(64,960,Y,O)+st(388,850,PK,PD)+st(712,740,S,B)+ask+see+dash(742,470,-62,Y)+dash(752,560,-92,W)+dash(1010,430,58,W)+dash(1024,520,86,Y)+dash(990,340,38,Y)+''.join(c(x,y,42,K) for x,y in ((216,1040),(540,930),(864,820)))
post('08','Ask, see, tap',V,'dark',back,[T('From “Son!”\nto “I got it!”',64,142,'Headline',W)]+[T(s,x,y-30,'Field',W,'CENTER',bold=1) for s,x,y in (('1',216,1040),('2',540,930),('3',864,820))]+[T('Ask',216,1100,'Field2',K,'CENTER'),T('See\nthe dot',540,990,'Field2',K,'CENTER'),T('Tap it\nyourself',864,880,'Field2',K,'CENTER')])
# 9
rays=''.join(p(f'M540 900L{540+1500*math.cos(a-.09):.0f} {900+1500*math.sin(a-.09):.0f}L{540+1500*math.cos(a+.09):.0f} {900+1500*math.sin(a+.09):.0f}Z',S) for a in [math.pi*(1+i/9) for i in range(10)])
ph=g(phone(380,700,K,ring(0,-90,104,62,O)+c(15,-105,24,O)+r(-90,60,180,30,15,W)+r(-60,112,120,24,12,S),body=B,side=BD),'translate(540 950)')
back=rays+cloud(20,560,.9)+cloud(800,640,.86)+ph+p('M-20 1130C160 980 330 1010 470 1110S860 1010 1100 1080V1360H-20Z',G)+tree(120,1010,.9,GD)+house(700,890,.66,Y,O)+tree(990,1000,.8,GD)+house(210,950,.56,PK,PD)+p('M-20 1210C260 1110 560 1180 720 1200S960 1150 1100 1170V1360H-20Z',GD)
post('09','Coming to your phone','#A9CCFF','light',back,[T('Something big\nis coming to\nyour phone.',64,142,'Headline',K),T('[Month, year]',64,1244,'Field2',W)])
# 10
wt=lambda s:g(phone(150,330,Y,''.join(r(-46,-90+i*44,(92,70,84,56)[i],18,9,K) for i in range(4))+tap(20,96,17),q=36),f'translate({s*300} 0)')+g(phone(130,250,W,r(-36,-50,72,18,9,B)+r(-36,-10,50,18,9,B)+r(-36,30,64,18,9,B),q=32),f'translate({s*408} 0)')
db=g(r(-520,-20,1040,40,20,W)+r(-520,4,1040,16,8,S)+wt(-1)+wt(1),'translate(540 716) rotate(-11)')
drop=lambda x,y,k,a:g(p('M0-40C22-8 28 6 28 18A28 28 0 0 1-28 18C-28 6-22-8 0-40Z',S),f'translate({x} {y}) rotate({a}) scale({k})')
back=c(540,716,470,GD)
front=db+g(glove(PK,'thumb').replace('rotate(-8 150 180)','rotate(-60 180 240)'),'translate(540 716) rotate(-11) scale(.86) translate(-207 -290)')+drop(300,560,1.1,-30)+drop(800,520,.9,30)+drop(770,930,1,140)+c(116,1258,44,O)+g(glyph('play',K,O),'translate(90 1228) scale(.6)')
post('10','HUSS HUSS reel cover',G,'dark-bottom',back,[T('HUSS',540,60,'Huss',W,'CENTER'),T('HUSS',540,486,'Huss',Y,'CENTER'),T('HUSS',540,866,'Huss',W,'CENTER'),T('Mom is training.',184,1228,'Words',W)],front)
# ---- with photo frames
ph_=lambda name,x,y,w,h,q=0,rot=0,kind='RECT':dict(name=name,x=x,y=y,w=w,h=h,q=q,rot=rot,kind=kind)
post('11','Photo - one big picture',B,'dark',r(96,196,936,722,70,Y,'rotate(3 564 557)'),[T('[Your headline\ngoes here]',64,962,'Title2',W),T('[One short line about the photo]',64,1200,'Words',W)],g(glove(PK),'translate(890 850) rotate(-24) scale(.72) translate(-151 -84)')+spark(110,900,44,Y)+spark(990,166,46,PK)+c(64,300,26,O),[ph_('Photo',64,160,952,730,64)])
def pola(x,y,rot): return g(r(-222,-250,470,560,22,PD)+r(-235,-265,470,560,22,W),f'translate({x} {y}) rotate({rot})')
post('12','Photo - two polaroids',PK,'plain',confetti(9,30,(30,400,1050,1230),[W,Y,V,B],[(90,440,1000,1170)],oncard)+pola(320,760,-7),[T('Thank you,\n[school or place]!',64,142,'Headline3',K),T('[A short thank-you line]',64,1258,'Words',K)],'',[ph_('Photo 1',-205,-235,410,410,10,-7),ph_('Photo 2',-205,-235,410,410,10,6)])
posts[-1]['pola']=[(320,760,-7),(760,880,6)]
post('13','Photo - in their own words',Y,'yellow',c(700,500,340,O)+c(236,690,38,B)+c(310,770,20,PK)+p('M0 960Q540 820 1080 960V1350H0Z',K),[T('“[What they said\nabout Showme]”',64,990,'Title',W),T('[Name], [age or town]',64,1190,'Words',Y)],spark(990,180,46,W)+spark(330,250,34,W),[ph_('Photo',380,150,620,620,310,0,'ELLIPSE')])
post('14','Photo - four pictures',V,'dark',r(40,1130,1000,300,60,VD)+c(1000,440,60,PK)+c(80,870,44,G),[T('Our day at\n[event name]',64,142,'Title2',W),T('[Place, date]',64,1240,'Words',W)],c(540,788,92,K)+ring(540,788,58,34,Y)+c(548,780,13,Y)+spark(540,440,30,Y),[ph_('Photo 1',64,400,460,372,56),ph_('Photo 2',556,400,460,372,186),ph_('Photo 3',64,804,460,372,186),ph_('Photo 4',556,804,460,372,56)])
fr=lambda x,y:g(phone(300,600,W,q=48),f'translate({x} {y})')
post('15','Photo - three steps',S,'light',fr(200,830)+fr(540,780)+fr(880,830)+p('M0 1290H1080V1350H0Z',B),[T('How to\n[do this]',64,142,'Headline',K)]+[T(f'[Step {i}]',x,y,'Field2',K,'CENTER') for i,x,y in ((1,200,1180),(2,540,1130),(3,880,1180))]+[T(str(i),x,y-30,'Field',W,'CENTER',bold=1) for i,x,y in ((1,200,530),(2,540,480),(3,880,530))],''.join(c(x,y,46,K) for x,y in ((200,530),(540,480),(880,530))),[ph_(f'Screenshot {i}',x-130,y-280,260,560,28) for i,x,y in ((1,200,830),(2,540,780),(3,880,830))])

ST=dict(Headline=(116,1.06,-.02),Headline3=(100,1.08,-.02),Title2=(100,1.08,-.02),Title=(72,1.12,-.005),Words=(46,1.32,-.005),Field=(44,1.2,-.005),Field2=(50,1.16,-.005),Small=(34,1.3,-.005),Big=(300,1,-.02),Huss=(370,1,-.02))
def lay(t):
    z,lh,ls=ST[t['style']]; out='';wm=0
    for i,l in enumerate(t['s'].split('\n')):
        k=z/UPM; ws=[GS[CM[ord(ch)]].width*k+z*ls for ch in l]; w=sum(ws); wm=max(wm,w); x=t['x']-(w/2 if t['align']=='CENTER' else w if t['align']=='RIGHT' else 0); y=t['y']+i*z*lh+(lh-1.25)*z/2+z; d=''
        for ch,a in zip(l,ws): e=SVGPathPen(GS,lambda v:f'{v:.0f}'); GS[CM[ord(ch)]].draw(TransformPen(e,(k,0,0,-k,x,y))); d+=e.getCommands(); x+=a
        out+=p(d,t['f'])
    x0=t['x']-(wm/2 if t['align']=='CENTER' else wm if t['align']=='RIGHT' else 0)
    return out,(round(x0),t['y'],round(x0+wm),round(t['y']+z*lh*(i+1)))
wrap=lambda b:f'<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">{b}</svg>'
if __name__=='__main__':
    out=sys.argv[1]
    for q in posts:
        if q.get('pola'):
            q['mid']=pola(*q['pola'][1]); tape=lambda x,y,a:r(-80,-24,160,48,8,Y,f'translate({x} {y}) rotate({a})')
            q['front']=tape(290,496,-12)+tape(790,618,10)+spark(980,520,44,W)
            for f,(X,Yy,a) in zip(q['photos'],q['pola']):
                n=math.radians(a); f['x'],f['y']=round(X+f['x']*math.cos(n)-f['y']*math.sin(n),2),round(Yy+f['x']*math.sin(n)+f['y']*math.cos(n),2)
        b=''
        for i,f in enumerate(q['photos']):
            if i==1 and q.get('mid'): b+=q['mid']
            cx,cy=f['w']/2,f['h']/2; b+=g(r(0,0,f['w'],f['h'],f['q'],'#BFD6F7')+g(glyph('photo',W,'#BFD6F7'),f'translate({cx-80} {cy-80}) scale(1.6)'),f'translate({f["x"]} {f["y"]}) rotate({f["rot"]})')
        t='';boxes=[]
        for u in q['texts']:
            a,bx=lay(u); t+=a; boxes.append(bx)
            if bx[0]<40 or bx[2]>1044 or bx[3]>1330: print(q['n'],'text near the edge:',u['s'].replace('\n',' / '),bx)
        lg={'dark':W,'light':K,'yellow':K,'plain':K}.get(q['logo'].split('-')[0]); lx,ly=(766,1228) if 'bottom' in q['logo'] else (64,52)
        if lg: t+=ring(lx+32,ly+32,30,18,{'dark':O,'light':O}.get(q['logo'].split('-')[0],K))+g(word('Showme',0,0,46,lg),f'translate({lx+158} {ly+32})')
        for s,v in (('back',q['back']),('front',q['front']),('mid',q.get('mid',''))):
            if v: open(f"{out}/{q['n']}-{s}.svg",'w').write(wrap(f'<g id="{q["n"]}-{s}">{v}</g>'))
        open(f"{out}/{q['n']}-preview.svg",'w').write(wrap(r(0,0,1080,1350,0,q['bg'])+q['back']+(b if q['n']!='10' else '')+(q['front'] if q['n']!='10' else '')+t+(q['front'] if q['n']=='10' else '')))
    json.dump([{k:v for k,v in q.items() if k not in('back','front','mid','pola')} for q in posts],open(out+'/posts.json','w'),ensure_ascii=False)
    print(len(posts),'posts')
