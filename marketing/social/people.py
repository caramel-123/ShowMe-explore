# Showme people: a round head, a round body, two dots for eyes. Flat shapes only, no outlines.
Y,A,O,K,W,C='#FFD60A','#FFB305','#FF8A00','#111114','#FFFFFF','#FFF3D1'
SKIN={'light':('#F2C29B','#E2A87C'),'mid':('#D99A6C','#C38454'),'deep':('#A96E45','#925B36')}
GREY,DARK='#DAD7D2','#2B2522'
def c(x,y,r,f,o=1): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{f}"'+(f' opacity="{o}"' if o!=1 else '')+'/>'
def r(x,y,w,h,q,f,t=''): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{q}" fill="{f}"'+(f' transform="{t}"' if t else '')+'/>'
def p(d,f): return f'<path d="{d}" fill="{f}"/>'
def limb(d,w,f): return f'<path d="{d}" fill="none" stroke="{f}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
def ring(x,y,R,q,f): return f'<path d="M{x-R} {y}a{R} {R} 0 1 1 {2*R} 0a{R} {R} 0 1 1 {-2*R} 0ZM{x-q} {y}a{q} {q} 0 1 0 {2*q} 0a{q} {q} 0 1 0 {-2*q} 0Z" fill="{f}" fill-rule="evenodd"/>'
WHO={
 'lola':dict(skin='light',top=Y,hair=GREY),'lolo':dict(skin='mid',top=K,hair=GREY),
 'mom':dict(skin='mid',top=O,hair=DARK),'dad':dict(skin='deep',top=K,hair=DARK),
 'ate':dict(skin='light',top=Y,hair=DARK),'kuya':dict(skin='mid',top=O,hair=DARK)}
def openhand(x,y,s,a,f):
    g=''.join(r(-7,-62,14,44,7,s and f,f'rotate({k} 0 0)') for k in (-24,-8,8,24))+r(-7,-50,15,40,7.5,f,'rotate(-72 0 0)')+c(0,0,27,f)
    return f'<g transform="translate({x} {y}) rotate({a}) scale({s})">{g}</g>'
def person(who,pose='plain',look=(0,0)):
    w=WHO[who]; sk,sh=SKIN[w['skin']]; H=w['hair']; T=w['top']; s=''
    # hair behind the head
    if who=='lola': s+=c(280,92,46,H)+c(280,206,110,H)
    if who=='lolo': s+=c(180,212,34,H)+c(380,212,34,H)
    if who=='mom': s+=p('M160 214a120 120 0 0 1 240 0v66a46 46 0 0 1-46 46h-148a46 46 0 0 1-46-46z',H)
    if who=='ate': s+=p('M164 210a116 116 0 0 1 232 0v176a40 40 0 0 1-40 40h-152a40 40 0 0 1-40-40z',H)
    if who=='kuya': s+=''.join(c(x,y,q,H) for x,y,q in ((196,170,38),(214,128,40),(258,106,42),(306,106,42),(346,130,40),(364,172,38),(280,166,86)))
    if who=='dad': s+=p('M176 220v-20a104 100 0 0 1 208 0v20z',H)
    # neck and body
    arms={'wave':'R','yay':'LR','point':'P'}.get(pose,'')
    s+=r(244,280,72,90,36,sh)
    body=p('M104 560v-52a144 144 0 0 1 144-144h64a144 144 0 0 1 144 144v52z',T)
    if arms=='R': s+=limb('M486 404L496 306',44,sk)+openhand(498,280,1.2,8,sk)+limb('M424 470L486 404',72,T)
    if arms=='LR': s+=limb('M484 396L484 300',44,sk)+openhand(486,272,1.2,10,sk)+limb('M424 470L484 396',72,T)+limb('M76 396L76 300',44,sk)+f'<g transform="matrix(-1 0 0 1 560 0)">{openhand(486,272,1.2,10,sk)}</g>'+limb('M136 470L76 396',72,T)
    if arms=='P': s+=limb('M480 420L500 330',44,sk)+f'<g transform="translate(503 306) rotate(14)">'+r(-11,-88,22,86,11,sk)+c(0,0,32,sk)+r(-34,-10,42,20,10,sh,'rotate(24 0 0)')+'</g>'+limb('M424 470L480 420',72,T)
    s+=body
    neck={'lola':p('M222 366a58 50 0 0 0 116 0z',W),'lolo':p('M226 366a54 40 0 0 0 108 0l22 30-46 30-30-26-30 26-46-30z',O),'mom':p('M230 364a50 44 0 0 0 100 0z',sh),'dad':p('M234 364a46 34 0 0 0 92 0z',sh),'ate':p('M234 364a46 34 0 0 0 92 0z',sh),'kuya':p('M234 364a46 34 0 0 0 92 0z',sh)}[who]
    s+=neck
    if who=='lola': s+=r(244,300,72,78,36,sh)+''.join(c(x,y,8.5,O) for x,y in ((230,374),(243,391),(261,402),(280,406),(299,402),(317,391),(330,374)))
    else: s+=r(248,300,64,74,32,sh)
    # head
    s+=c(178,228,18,sk)+c(382,228,18,sk)+c(280,216,102,sk)
    # hair in front
    if who=='lola': s+=p('M176 222C172 150 222 112 280 112s108 38 104 110c-16-44-52-62-104-62s-88 18-104 62z',H)
    if who=='mom': s+=p('M172 232C164 150 220 106 284 106c62 0 112 46 104 126-10-34-30-54-58-66-34 26-104 24-158 66z',H)
    if who=='ate': s+=p('M172 236C160 150 218 104 280 104s120 46 108 132c-10-46-40-74-108-84-68 10-98 38-108 84z',H)
    if who=='kuya': s+=''.join(c(x,y,q,H) for x,y,q in ((206,148,24),(240,140,26),(278,136,26),(316,140,26),(350,150,24),(224,132,24),(260,128,24),(298,128,24),(336,132,24)))
    if who=='dad': s+=p('M176 214C172 140 224 104 284 104c60 0 104 40 100 110-8-24-18-38-34-48-44 10-100 10-130 0-22 10-36 24-44 48z',H)+p('M184 250a98 98 0 0 0 192 0c-20 22-40 26-60 14-20-10-52-10-72 0-20 12-40 8-60-14z',H)
    # face
    dx,dy=look; ey=222+dy; big=pose=='yay'
    if pose=='phone': ey+=8
    if who in('lola',): s+=ring(238,220,38,27,K)+ring(322,220,38,27,K)+r(274,214,12,11,4,K)
    for x in (238,322): s+=c(x+dx,ey,10,K)
    if who=='lolo': s+=r(214,184,46,13,6.5,H)+r(300,184,46,13,6.5,H)
    if who!='dad': s+=c(206,258,15,O,.38)+c(354,258,15,O,.38)
    if who=='lolo': s+=p('M250 278a30 26 0 0 0 60 0z',K)+p('M280 262c-14-14-52-10-60 20 20 4 48 2 60-8 12 10 40 12 60 8-8-30-46-34-60-20z',H)
    elif big: s+=p('M242 258h76a38 40 0 0 1-76 0z',K)+p('M250 258h60v4a6 6 0 0 1-6 6h-48a6 6 0 0 1-6-6z',W)
    else: s+=p('M252 262h56a28 25 0 0 1-56 0z',K if who!='dad' else W)
    if who=='mom': s+=c(178,256,10,Y)+c(382,256,10,Y)
    # the phone, held in front with both hands
    if pose=='phone':
        s+=r(222,408,116,152,22,K if T!=K else W)+c(280,470,26,O)
        for q in range(3): s+=r(204,446+q*30,44,24,12,sk)+r(312,446+q*30,44,24,12,sk)
    return s
def svg(b,w=560,h=560,box=None,defs=''):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="{box or f"0 0 {w} {h}"}">{defs}{b}</svg>'
