# Works out the timing of every quiz video from the recordings, on a beat of 120 a minute, and writes one plan for each into plans/.
# python3 build.py      (questions: quiz.json, recordings: voice/take-1..3.mp3, the closing line: ../motion/voice/take-1.mp3)
import json,math,os,re,subprocess
from PIL import ImageFont
os.chdir(os.path.dirname(os.path.abspath(__file__))); quiz=json.load(open('quiz.json')); os.makedirs('plans',exist_ok=True)
F=ImageFont.truetype('../motion/assets/Quicksand.ttf',200); F.set_variation_by_axes([700]); wide=lambda s:F.getlength(s)/200-.03*len(s)   # width of a line at size 1
# where each part is in the recordings: question, answers, "It's B!", the fact
CUT={1:(1,[(0,2.86),(3.38,4.55),(5.12,6.85),(7.40,8.85),(9.62,10.45),(10.91,14.44)]),2:(1,[(15.74,18.91),(19.59,20.66),(21.28,22.47),(23.04,24.27),(24.95,26.46),(26.94,30.23)]),
 3:(1,[(31.20,34.65),(35.30,35.69),(36.21,36.89),(37.45,38.44),(38.76,41.56)]),4:(1,[(42.72,45.85),(46.50,47.65),(48.17,49.37),(49.91,51.21),(51.77,53.45),(53.89,56.14)]),
 5:(1,[(57.21,59.05),(59.67,61.41),(61.93,63.23),(63.74,65.13),(65.68,67.22),(67.50,69.65)]),6:(2,[(0,2.92),(3.46,4.64),(5.15,6.54),(7.02,8.39),(8.89,10.69),(11.17,14.31)]),
 7:(2,[(15.85,18.27),(18.85,20.50),(20.95,22.47),(22.94,24.74),(25.29,26.84),(27.24,29.72)]),8:(2,[(31.13,33.00),(33.68,35.47),(35.93,37.24),(37.74,39.24),(39.69,41.35),(41.80,45.11)]),
 9:(2,[(46.39,48.06),(48.65,49.91),(50.36,51.87),(52.30,53.71),(54.17,55.00),(55.36,57.61)]),10:(2,[(58.84,61.44),(61.97,62.90),(63.36,64.43),(64.94,65.95),(66.41,67.86),(68.22,70.26)]),
 11:(3,[(0,2.13),(2.82,4.16),(4.88,6.42),(7.12,8.88),(9.54,10.31),(10.77,13.71)]),12:(3,[(14.63,19.07),(19.68,20.01),(20.53,21.19),(21.79,22.81),(23.13,24.87)]),
 13:(3,[(26.01,28.89),(29.45,30.43),(31.13,32.39),(32.89,34.18),(34.77,36.15),(36.65,39.10)]),14:(3,[(40.18,42.53),(43.13,44.73),(45.20,46.98),(47.51,49.20),(49.76,51.69),(52.05,53.50)]),
 15:(3,[(54.76,58.27),(58.95,60.56),(61.06,62.95),(63.37,64.63),(65.29,67.08),(67.47,69.93)])}
sil={}
for n in (1,2,3):
    o=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',f'voice/take-{n}.mp3','-af','silencedetect=noise=-34dB:d=0.12','-f','null','-'],capture_output=True,text=True).stderr
    sil[n]=list(zip([float(x) for x in re.findall(r'silence_start: ([\d.]+)',o)],[float(x) for x in re.findall(r'silence_end: ([\d.]+)',o)]))
def pieces(n,a,b): # a part without the long pauses inside it: never more than .15 s of nothing
    out=[]; s=a; at=0
    for x,y in sil[n]:
        if x<=s+.02 and y>s and y<b: s=y-.03; continue
        if x>s and y<b and y-x>.17: out.append((max(0,s-.02),x+.04,at)); at+=x+.04-s+.09; s=y-.02
        elif x>s and x<b<=y+.01: b=min(b,x+.05)
    out.append((max(0,s-.02),b+.04,at)); return out,at+b+.04-s
up=lambda t,g:math.ceil(t/g-1e-6)*g
for i,z in enumerate(quiz,1):
    say=[]; n3=len(z['a'])
    if i in CUT:
        n,c=CUT[i]; assert len(c)==n3+3,i; parts=[pieces(n,*p) for p in c]; L=[p[1] for p in parts]
    else: words=len(' '.join(z['q']).split()); L=[.9+.24*words]+[1.05]*n3+[1.1,.9+.27*len(' '.join(z['fact']).split())]; parts=None
    T={}; t=.12; at=[t]; T['q']=[t,t+L[0]]; t=up(t+L[0]+.18,.25); T['a']=[]
    for k in range(n3): at.append(t); T['a'].append([t,t+L[1+k]]); t=up(t+L[1+k]+.08,.25)
    T['c']=c0=up(t-.12,.5); T['R']=R=c0+1.5; at.append(R); t=up(R+L[-2]+.1,.25); at.append(t); T['fact']=[t,t+L[-1]]; T['E']=E=max(up(t+L[-1]+.45,.5),R+3); T['dur']=E+3.25
    if parts: say=[[f'voice/take-{n}.mp3',round(a,3),round(b,3),round(t0+o,3)] for (ps,_),t0 in zip(parts,at) for a,b,o in ps]
    say+=[['../motion/voice/take-1.mp3',18.09,18.88,E+.5],['../motion/voice/take-1.mp3',19.09,20.16,E+1.5]]
    m=max(map(wide,z['q'])); k=len(z['q']); z1=min(168,885/m); z2=min(z1,366/k/1.04); two=n3==2
    P={**{x:z[x] for x in ('id','hero','lay','q','a','ok','fact')},'n':i,'T':T,'say':say,'voice':bool(parts),'z1':round(z1,1),'z2':round(z2,1),'za':round(min(74,570/max(map(wide,z['a']))),1),'zf':round(min(76,790/max(map(wide,z['fact']))),1)}
    json.dump(P,open(f"plans/{z['id']}.json",'w'),ensure_ascii=False,indent=1)
    print(i,z['id'],'long',round(T['dur'],2),'| answer at',R,'| sizes',P['z1'],P['z2'],P['za'],P['zf'],'' if parts else '| no voice')
