import math,sys; from PIL import Image,ImageDraw                # the flag of Singapore from its construction numbers, 54 x 36
S=80; i=Image.new('RGB',(54*S,36*S),'#FFFFFF'); d=ImageDraw.Draw(i); R='#ED2939'; d.rectangle((0,0,54*S,18*S-1),fill=R)
c=lambda x,y,r,f:d.ellipse([v*S for v in (x-r,y-r,x+r,y+r)],fill=f); c(11.405,9,6.625,'#FFFFFF'); c(15.03,9,7.25,R)
P=[(15.03,3.475),(16.04393,6.595554),(13.389428,4.666945),(16.670573,4.666945),(14.016071,6.595554)]; star=lambda p,a:[(15.03+(x-15.03)*math.cos(a)-(y-9)*math.sin(a),9+(x-15.03)*math.sin(a)+(y-9)*math.cos(a)) for x,y in p]
cx,cy,r=15.03,5.2,1.725; full=[]
for k in range(10): q=r if k%2==0 else r*.381966; full.append((cx+q*math.sin(math.pi*k/5),cy-q*math.cos(math.pi*k/5)))
for n in range(5): d.polygon([(x*S,y*S) for x,y in star(full,math.tau*n/5)],fill='#FFFFFF')
i.resize((1620,1080),Image.LANCZOS).save(sys.argv[1])
