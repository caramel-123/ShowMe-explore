# Takes the logo letters from the brand kit and the icons from the Android app, so the film shows the real shapes.
import re,json,sys,glob,os
kit,app,out=sys.argv[1:]
s=open(kit+'/showme-logo-wide.svg').read()
letters=re.findall(r'<path d="([^"]+)" fill="#111111"/>',s)
icons={}
for f in glob.glob(app+'/ic_*.xml'):
    n=os.path.basename(f)[3:-4]
    if n.startswith(('launcher','note')): continue
    ps=[]
    for m in re.finditer(r'<path\b(.*?)/>',open(f).read(),re.S):
        a=dict(re.findall(r'android:(\w+)="([^"]*)"',m[1])); ps.append(dict(d=a['pathData'],w=float(a['strokeWidth']) if 'strokeColor' in a else 0,f='fillColor' in a))
    icons[n]=ps
json.dump(dict(letters=letters,icons=icons),open(out,'w')); print(len(letters),'letters',len(icons),'icons',sorted(icons))
