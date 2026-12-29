# Puts one video together in a work folder. python3 scenes.py plans/01-first-photo.json work-folder
import json,sys,os,shutil
here=os.path.dirname(os.path.abspath(__file__)); P=json.load(open(sys.argv[1])); out=sys.argv[2]; m=here+'/../motion'; os.makedirs(out+'/assets',exist_ok=True)
for f in ('Quicksand.ttf','gsap.min.js','parts.js','speckle.png'): shutil.copy(f'{m}/assets/{f}',out+'/assets/')
r=lambda f:open(f).read(); E,D=P['T']['E'],P['T']['dur']
open(out+'/style.css','w').write(r(m+'/style.css')+r(here+'/quiz.css'))
js='window.PLAN='+json.dumps(P,ensure_ascii=False)+';\n'+r(here+'/quiz.js').replace('/*HELPERS*/',r(here+'/helpers.js')+'\n'+r(here+'/heroes.js')); open(out+'/film.js','w').write(js)
open(out+'/index.html','w').write(f'''<!doctype html>
<html lang="en"><head><meta charset="UTF-8" /><meta name="viewport" content="width=1080, height=1920" /><title>Showme quiz {P['n']}</title>
<link rel="stylesheet" href="style.css" /><script src="assets/gsap.min.js"></script><script src="assets/parts.js"></script></head>
<body><div id="root" data-composition-id="main" data-start="0" data-duration="{D}" data-fps="30" data-width="1080" data-height="1920" style="width:1080px;height:1920px">
<section id="s1" class="clip" style="z-index:1" data-start="0" data-duration="{E+.3}" data-track-index="1"></section>
<section id="s2" class="clip" style="z-index:2" data-start="{E-.35}" data-duration="{D-E+.35}" data-track-index="2"></section>
<audio id="sound" src="assets/sound.wav" data-start="0" data-duration="{D}" data-track-index="9" data-volume="1"></audio>
</div><script src="film.js"></script></body></html>''')
