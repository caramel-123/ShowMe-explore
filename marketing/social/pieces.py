# All Showme pieces for posts, drawn from the logo's own shapes: the dot, the ring and the pill. Writes pieces/<group>-<name>.svg
import os,json,math,sys
sys.dont_write_bytecode=True
from people import *
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=HERE+'/pieces/'
F=instantiateVariableFont(TTFont(HERE+'/../film/fonts/Quicksand.ttf'),{'wght':700}); GS=F.getGlyphSet(); CM=F.getBestCmap(); UPM=F['head'].unitsPerEm
def word(t,cx,cy,size,f):
    k=size/UPM; x=0; b=[]
    for ch in t:
        g=GS[CM[ord(ch)]]; q=BoundsPen(GS); g.draw(q); b.append((g,x,q.bounds)); x+=g.width
    x0=min(o+q[0] for g,o,q in b if q); x1=max(o+q[2] for g,o,q in b if q); y0=min(q[1] for g,o,q in b if q); y1=max(q[3] for g,o,q in b if q); d=''
    for g,o,q in b:
        e=SVGPathPen(GS,lambda v:f'{v:.1f}'); g.draw(TransformPen(e,(k,0,0,-k,cx+(o-(x0+x1)/2)*k,cy+(y0+y1)/2*k))); d+=e.getCommands()
    return p(d,f)
def sun(x1,y1,x2,y2,i='g'): return f'<defs><linearGradient id="{i}" gradientUnits="userSpaceOnUse" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}"><stop offset="0" stop-color="{Y}"/><stop offset="1" stop-color="{O}"/></linearGradient></defs>'
P={}
def add(n,b,w,h,defs=''): P[n]=(svg(b,w,h,defs=defs),w,h)
G='url(#g)'
# ---------- dots
add('dot-plain',c(100,100,100,G),200,200,sun(40,30,170,180))
add('dot-tap',c(150,150,150,O,.16)+c(150,150,104,O,.3)+c(150,150,60,O),300,300)
def eye(dx,dy,f=G): return ring(100,100,100,59,f)+c(100+dx,100+dy,22.5,f)
for n,d in dict(up=(0,-24),right=(24,0),down=(0,24),left=(-24,0),logo=(14.3,-14.3)).items(): add('eye-'+n,eye(*d),200,200,sun(20,10,190,200))
add('eye-happy',ring(100,100,100,59,G)+p('M66 96a34 34 0 0 1 68 0a9 9 0 0 1-18 0a16 16 0 0 0-32 0a9 9 0 0 1-18 0z',G),200,200,sun(20,10,190,200))
def grid(n,rows,q=30,rr=12.4,f=G):
    w=max(map(len,rows)); b=''.join(c(q*(i+.5),q*(j+.5),rr,f) for j,l in enumerate(rows) for i,ch in enumerate(l) if ch!='.'); W_,H_=w*q,len(rows)*q; add('dots-'+n,b,W_,H_,sun(0,0,W_,H_))
grid('heart',['.##.##.','#######','#######','.#####.','..###..','...#...'])
grid('arrow',['...#...','....#..','.....#.','#######','.....#.','....#..','...#...'])
grid('check',['......#','.....##','#...##.','##.##..','.###...','..#....'])
grid('question',['.###.','#...#','....#','...#.','..#..','.....','..#..'])
grid('smile',['.#...#.','.#...#.','.......','#.....#','.#...#.','..###..'])
grid('hi',['#..#.#','#..#..','####.#','#..#.#','#..#.#'])
grid('plus',['..#..','..#..','#####','..#..','..#..'])
t=[(i/9) for i in range(10)]
add('dots-trail',''.join(c(round(30+u*560),round(190-150*math.sin(u*math.pi*.92)+u*60),round(7+u*u*36,1),G) for u in t),650,300,sun(0,260,640,60))
for i in range(1,6): add(f'step-{i}',c(100,100,100,Y)+word(str(i),100,100,120,K),200,200)
# ---------- hands
SK,SH=SKIN['mid']
def hand(kind,T=O):
    s=r(152,330,116,150,30,SK)+r(128,424,164,116,26,T)
    if kind=='point': s+=r(120,214,184,172,64,SK)+r(120,84,62,220,31,SK)+''.join(r(x,y,44,h,22,SH) for x,y,h in ((184,206,96),(226,214,88),(264,230,74)))+r(132,308,124,48,24,SH,'rotate(-10 190 330)')
    if kind=='thumb': s+=r(114,190,186,196,60,SK)+r(118,74,68,190,34,SK,'rotate(-8 150 180)')+''.join(r(x,y,w,45,22.5,SH) for x,y,w in ((192,194,126),(184,242,140),(186,290,134),(194,338,114)))
    if kind=='open': s+=r(116,214,188,176,70,SK)+''.join(r(x,y,46,190,23,SK,f'rotate({a} {x+23} 270)') for x,y,a in ((114,108,-10),(162,76,-3),(212,82,4),(258,116,12)))+r(72,204,54,170,27,SK,'rotate(-34 112 350)')
    return s
add('hand-point',hand('point'),420,540)
add('hand-point-dot',c(151,66,62,O,.18)+c(151,66,36,O)+f'<g transform="translate(0 40)">{hand("point",Y)}</g>',420,580)
add('hand-thumb',hand('thumb',Y),420,540); add('hand-open',hand('open',K),420,540)
# ---------- phones
def phone(inner='',x=0,y=0,k=1,body=K,scr=W): return f'<g transform="translate({x} {y}) scale({k})">'+r(0,0,300,610,56,body)+r(18,18,264,574,40,scr)+inner+r(112,32,76,20,10,body)+'</g>'
def dot(x,y,q=30): return c(x,y,q*2.1,O,.2)+c(x,y,q,O)
LG='#EEEAE2'
def rows(hot=None,y0=150,n=6):
    s=r(38,82,124,30,15,K)
    for i in range(n):
        y=y0+i*68; f=(Y,O,A,K,Y,O)[i%6]; s+=c(60,y,20,f)+r(96,y-9,(120,92,140,104,128,84)[i%6],18,9,'#D6D0C4')
    return s+(dot(212,y0+hot*68,26) if hot is not None else '')
add('phone-empty',phone(),300,610)
add('phone-settings',phone(rows(1)),300,610)
add('phone-home',phone(''.join(r(40+i*78,96+j*84,58,58,18,(Y,O,A,K,Y,O,LG,A,K,O,Y,LG)[(i+j*3)%12]) for j in range(4) for i in range(3))+r(30,500,240,64,32,LG)+dot(147,293,28)),300,610)
add('phone-chat',phone(r(36,96,168,58,29,LG)+r(96,170,170,58,29,Y)+r(36,244,130,58,29,LG)+r(76,318,190,92,30,Y)+r(30,510,192,52,26,LG)+dot(248,536,19)),300,610)
add('phone-letters',phone(word("Aa",150,230,165,K)+r(50,400,200,16,8,LG)+r(50,400,140,16,8,O)+dot(190,408,24)),300,610)
def mini(who,x,y,k,pose='plain'): return f'<g transform="translate({x} {y}) scale({k})">{person(who,pose)}</g>'
add('phone-call','<defs><clipPath id="s"><rect x="18" y="18" width="264" height="574" rx="40"/></clipPath><clipPath id="t"><rect x="166" y="66" width="100" height="136" rx="26"/></clipPath></defs>'+phone(f'<g clip-path="url(#s)">{mini("kuya",-53,206,.725)}</g>'+r(166,66,100,136,26,W)+f'<g clip-path="url(#t)">{mini("lola",122,66,.336)}{r(166,206,1,1,0,W)}</g>'+c(150,530,40,K)+f'<g transform="translate(150 530) rotate(-135) scale(.62) translate(0 -4)">{r(-38,-13,76,20,10,W)+r(-38,-13,25,30,9,W)+r(13,-13,25,30,9,W)}</g>',scr=C),300,610)
add('phone-hand',r(76,560,250,200,60,O)+r(70,250,220,360,90,SK)+phone(rows(1),80,0,1)+''.join(r(352,y,66,44,22,SK) for y in (250,300,350,400))+r(44,330,60,190,30,SK,'rotate(-14 74 430)'),430,760)
add('laptop',r(70,0,560,372,34,K)+r(88,18,524,336,20,W)+r(0,360,700,40,20,'#D6D0C4')+r(290,360,120,16,8,'#B9B2A5')+r(120,54,150,26,13,K)+''.join(c(136,120+i*52,16,f)+r(166,112+i*52,w,16,8,'#D6D0C4') for i,(f,w) in enumerate(((Y,150),(O,110),(A,170),(K,130))))+r(400,54,176,240,24,C)+c(488,174,62,O,.2)+c(488,174,32,O),700,400)
# ---------- icons: black on a yellow dot
def arc(R,a=45,w=11,cx=50,cy=70,f=K):
    q=math.radians(a); return limb(f'M{cx-R*math.sin(q):.1f} {cy-R*math.cos(q):.1f}A{R} {R} 0 0 1 {cx+R*math.sin(q):.1f} {cy-R*math.cos(q):.1f}',w,f)
def side(R,a=42,w=9,cx=46,cy=50):
    q=math.radians(a); return limb(f'M{cx+R*math.cos(q):.1f} {cy-R*math.sin(q):.1f}A{R} {R} 0 0 1 {cx+R*math.cos(q):.1f} {cy+R*math.sin(q):.1f}',w,K)
B=Y
I={
'wifi':c(50,72,7.5,K)+arc(24)+arc(44),
'brightness':c(50,50,18,K)+''.join(c(round(50+36*math.cos(i*math.pi/4),1),round(50+36*math.sin(i*math.pi/4),1),6,K) for i in range(8)),
'volume':p('M16 40a6 6 0 0 1 6-6h12l16-14a5 5 0 0 1 8 4v52a5 5 0 0 1-8 4l-16-14h-12a6 6 0 0 1-6-6z',K)+side(24)+side(40,40),
'letters':word('Aa',50,50,66,K),
'battery':r(12,32,68,36,11,K)+r(83,42,7,16,3.5,K)+r(20,40,34,20,5,B),
'camera':r(12,30,76,50,14,K)+r(34,20,32,22,9,K)+c(50,55,16,B)+c(50,55,7,K),
'photo':r(14,18,72,64,15,K)+c(36,39,7.5,B)+p('M24 72l18-19a4 4 0 0 1 6 0l8 8 8-10a4 4 0 0 1 6 0l10 13a5 5 0 0 1-4 8z',B),
'chat':p('M50 18c22 0 38 13 38 31s-16 31-38 31c-4 0-8-.4-11-1.200l-15 8a3 3 0 0 1-4.400-3.500l3.500-13c-7-5.500-11-13-11-21.300 0-18 16-31 38-31z',K)+c(33,50,5,B)+c(50,50,5,B)+c(67,50,5,B),
'call':f'<g transform="translate(50 50) rotate(-135) translate(0 -4)">{r(-38,-13,76,20,10,K)+r(-38,-13,25,33,9,K)+r(13,-13,25,33,9,K)}</g>',
'video':r(10,28,54,44,13,K)+p('M69 45l15-10a4 4 0 0 1 6 3.300v23.400a4 4 0 0 1-6 3.300l-15-10z',K),
'mail':r(12,24,76,54,14,K)+limb('M26 41l24 17 24-17',7,B),
'lock':r(20,44,60,44,13,K)+limb('M33 48v-13a17 17 0 0 1 34 0v13',10,K)+c(50,66,7,B),
'bell':p('M50 14a7 7 0 0 1 7 7c12 4 18 14 18 26 0 14 4 18 9 23a4 4 0 0 1-3 7h-62a4 4 0 0 1-3-7c5-5 9-9 9-23 0-12 6-22 18-26a7 7 0 0 1 7-7z',K)+c(50,85,7,K),
'play':p('M34 23c0-5 5-8 9.500-5.500l39 27c4 2.500 4 8.500 0 11l-39 27c-4.500 2.500-9.500-.5-9.500-5.500z',K),
'heart':p('M50 84c-3 0-38-22-38-46 0-12 9-20 19-20 8 0 15 4 19 11 4-7 11-11 19-11 10 0 19 8 19 20 0 24-35 46-38 46z',K),
'home':p('M45 16a8 8 0 0 1 10 0l30 26a7 7 0 0 1-4.500 12h-2.500v22a10 10 0 0 1-10 10h-36a10 10 0 0 1-10-10v-22h-2.500a7 7 0 0 1-4.500-12z',K)+r(41,58,18,28,9,B)+r(41,72,18,14,0,B),
'settings':''.join(r(42,10,16,24,6,K,f'rotate({i*45} 50 50)') for i in range(8))+c(50,50,29,K)+c(50,50,12,B),
'search':ring(43,43,31,19,K)+limb('M68 68l14 14',13,K),
'family':c(34,34,14,K)+c(68,42,11,K)+p('M10 82v-6a24 24 0 0 1 48 0v6a3 3 0 0 1-3 3h-42a3 3 0 0 1-3-3z',K)+p('M64 85h22a3 3 0 0 0 3-3v-5a21 21 0 0 0-29.500-19.200c3 5 4.500 11 4.500 17z',K),
'place':p('M50 90c-4 0-29-26-29-48a29 29 0 0 1 58 0c0 22-25 48-29 48z',K)+c(50,42,11,B),
'calendar':r(14,20,72,66,15,K)+r(28,11,11,20,5.5,K)+r(61,11,11,20,5.5,K)+''.join(c(x,y,5,B if (x,y)!=(68,66) else O) for x in (32,50,68) for y in (49,66)),
'clock':c(50,50,37,K)+limb('M50 30v21l13 9',8,B),
'thumb':r(14,44,18,40,8,K)+p('M38 50l14-30a5 5 0 0 1 5-3c6 0 9 5 8 11l-2 13h15a9 9 0 0 1 9 11l-6 25a10 10 0 0 1-10 8h-25a8 8 0 0 1-8-8z',K),
'food':p('M12 50h76a4 4 0 0 1 4 4c0 16-13 30-29 30h-26c-16 0-29-14-29-30a4 4 0 0 1 4-4z',K)+c(36,36,5,K)+c(50,30,5,K)+c(64,36,5,K),
'shopping':r(18,34,64,54,14,K)+limb('M36 40v-8a14 14 0 0 1 28 0v8',8,K)+c(38,52,4.5,B)+c(62,52,4.5,B),
'ride':p('M24 32a10 10 0 0 1 9-7h34a10 10 0 0 1 9 7l5 14a11 11 0 0 1 9 11v13a6 6 0 0 1-6 6h-68a6 6 0 0 1-6-6v-13a11 11 0 0 1 9-11z',K)+c(26,78,8.5,K)+c(74,78,8.5,K)+p('M31 45l3.500-9a3 3 0 0 1 3-2h25a3 3 0 0 1 3 2l3.500 9z',B)+c(27,59,5,B)+c(73,59,5,B),
'mic':r(36,10,28,48,14,K)+limb('M24 48a26 26 0 0 0 52 0M50 74v12',9,K),
'done':limb('M24 52l18 18 36-38',14,K),
'help':word('?',50,50,82,K),
'close':limb('M28 28l44 44M72 28l-44 44',14,K),
}
for n,b in I.items(): add('icon-'+n,c(100,100,100,B)+f'<g transform="translate(29 29) scale(1.42)">{b}</g>',200,200)
# ---------- things around the house
add('thing-cup',r(40,90,200,170,56,O)+r(40,90,200,60,0,O)+limb('M240 130h20a34 34 0 0 1 0 68h-20',22,O)+r(16,268,248,20,10,K)+c(100,56,11,O,.5)+c(140,30,11,O,.7)+c(180,56,11,O,.5),320,300)
add('thing-plant',''.join(f'<g transform="translate(150 190) rotate({a})">{p("M0 0C-44-40-40-120 0-160 40-120 44-40 0 0z",f)}</g>' for a,f in ((-48,A),(48,A),(0,Y)))+p('M72 190h156l-14 104a18 18 0 0 1-18 16h-92a18 18 0 0 1-18-16z',K)+r(60,176,180,34,17,K),300,320)
add('thing-chair',r(74,20,252,240,80,Y)+r(20,150,82,170,41,O)+r(298,150,82,170,41,O)+r(80,210,240,96,36,O)+r(66,310,22,44,11,K)+r(312,310,22,44,11,K),400,360)
add('thing-glasses',ring(90,80,76,54,K)+ring(270,80,76,54,K)+r(158,68,44,22,11,K),360,160)
add('thing-cake',r(20,170,280,120,34,O)+p('M20 204a34 34 0 0 1 34-34h212a34 34 0 0 1 34 34v10a23 23 0 0 1-46 0 23 23 0 0 1-47 0 23 23 0 0 1-47 0 23 23 0 0 1-47 0 23 23 0 0 1-47 0 23 23 0 0 1-46 0z',C)+''.join(r(x,104,16,66,8,K)+c(x+8,84,12,Y) for x in (88,152,216))+r(0,282,320,20,10,K),320,304)
add('thing-gift',r(24,130,252,170,28,Y)+r(8,92,284,64,22,O)+r(132,92,36,208,0,K)+ring(112,60,40,20,K)+ring(188,60,40,20,K),300,304)
add('thing-house',p('M138 14a24 24 0 0 1 34 0l126 118a20 20 0 0 1-14 34h-14v110a26 26 0 0 1-26 26h-178a26 26 0 0 1-26-26v-110h-14a20 20 0 0 1-14-34z',Y)+r(126,196,58,106,29,K)+r(126,260,58,42,0,K)+c(170,252,6,Y)+c(155,120,24,O),310,304)
add('thing-cat',p('M58 40a12 12 0 0 1 20-8l34 30h76l34-30a12 12 0 0 1 20 8v84a92 92 0 0 1-184 0z',K)+c(112,122,11,Y)+c(188,122,11,Y)+p('M138 146h24a12 12 0 0 1-24 0z',O)+r(66,200,168,110,60,K)+r(66,256,168,54,0,K)+limb('M232 288c60 6 60-60 34-74',24,K),310,312)
add('thing-lamp',p('M96 20h108a18 18 0 0 1 17 12l40 112a14 14 0 0 1-13 18h-196a14 14 0 0 1-13-18l40-112a18 18 0 0 1 17-12z',Y)+r(140,160,20,120,0,K)+r(84,274,132,24,12,K)+c(192,196,10,O),300,304)
add('thing-letter',r(10,30,300,210,34,O)+limb('M44 74l116 88 116-88',18,C)+c(290,40,34,K)+word('1',290,40,44,Y),330,244)
# ---------- people
for q in ('plain','phone','wave','yay','point'):
    for n in WHO: add(f'person-{n}-{q}',person(n,q),560,560)
def at(b,x,y,k=1): return f'<g transform="translate({x} {y}) scale({k})">{b}</g>'
def bubble(x,y,w,h,f,flip=1): return r(x,y,w,h,h/2 if h<130 else 56,f)+p(f'M{x+(w*.24 if flip>0 else w*.76)} {y+h-20}q{-6*flip} 52 {-46*flip} 70q{66*flip} 4 {104*flip}-60z',f)
add('scene-show',at(person('kuya','plain',(-8,8)),0,0,1.08).replace('translate(0 0)','translate(330 0)',1)+at(person('lola','phone',(7,8)),0,45),935,605)
add('scene-ask',at(person('lolo','phone'),0,150)+bubble(420,20,330,230,Y)+word('?',585,134,170,K),760,710)
add('scene-family',at(person('dad','plain'),371,0,1.1)+at(person('mom','wave'),703,56)+at(person('lola','yay'),0,56),1263,616)
add('scene-yay',at(person('lola','yay'),0,40)+''.join(c(x,y,q,f) for x,y,q,f in ((40,120,16,O),(140,40,11,Y),(420,30,18,K),(520,110,12,O),(24,240,9,K),(545,220,9,Y))),560,600)
# ---------- backgrounds, 1080 x 1350
BW,BH=1080,1350; full=lambda f: r(0,0,BW,BH,0,f); D=sun(230,-60,900,1400)
add('bg-sun',full(G),BW,BH,D); add('bg-black',full(K),BW,BH); add('bg-cream',full(C),BW,BH); add('bg-yellow',full(Y),BW,BH)
add('bg-big-dot',full(K)+'<defs><clipPath id="k"><rect width="1080" height="1350"/></clipPath></defs>'+f'<g clip-path="url(#k)">{c(1000,1220,520,"url(#h)")}</g>'+sun(600,760,1300,1600,'h'),BW,BH)
add('bg-ring',full(Y)+'<defs><clipPath id="k"><rect width="1080" height="1350"/></clipPath></defs>'+f'<g clip-path="url(#k)">{ring(880,1150,560,330,A)}{c(960,1070,126,A)}</g>',BW,BH)
add('bg-sunrise',full(C)+'<defs><clipPath id="k"><rect width="1080" height="1350"/></clipPath></defs>'+f'<g clip-path="url(#k)">{c(540,1350,620,Y,.35)}{c(540,1350,480,Y,.6)}{c(540,1350,340,"url(#h)")}</g>'+sun(300,1000,800,1500,'h'),BW,BH)
add('bg-dots',full(Y)+''.join(c(60+i*120,75+j*120,14 if (i,j)!=(6,8) else 34,A if (i,j)!=(6,8) else K) for i in range(9) for j in range(11)),BW,BH)
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True)
    for f in os.listdir(OUT):
        if f.endswith('.svg') and f[:-4] not in P: os.remove(OUT+f)
    for n,(s,w,h) in P.items(): open(OUT+n+'.svg','w').write(s)
    print(len(P),'pieces')
