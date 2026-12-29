# Makes assets/parts.js (the logo letters and the app icons of the website) and assets/speckle.png (the grain).
import re,json,numpy as np; from PIL import Image
L=json.load(open('assets/letters.json')); s=open('../../website/index.html').read()
I={n:b for n,b in re.findall(r'<symbol id="i-([\w-]+)" viewBox="0 0 100 100">(.*?)</symbol>',s,re.S)}
open('assets/parts.js','w').write('window.PARTS='+json.dumps({'letters':L,'icons':I})+';')
r=np.random.default_rng(3); n=300; g=r.random((n//1,n)); a=np.where(g>.5,(g-.5)*2,0)**1.5*46
Image.fromarray(np.dstack([np.full((n,n),102),np.full((n,n),50),np.zeros((n,n)),a]).astype('uint8'),'RGBA').save('assets/speckle.png'); print(len(L),'letters',len(I),'icons:',' '.join(I))
