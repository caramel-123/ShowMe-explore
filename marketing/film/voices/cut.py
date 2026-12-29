# Cuts a recording into its lines wherever it is quiet, and writes each line as its own file.
import sys,subprocess,numpy as np,wave,os,glob
S=48000
def load(f): return np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-ac','1','-ar',str(S),'-f','f32le','-'],capture_output=True).stdout,'<f4')
def parts(x,gap=.34,floor=-38):
    h=int(.01*S); n=len(x)//h; e=np.array([np.sqrt((x[i*h:(i+1)*h]**2).mean()+1e-12) for i in range(n)]); on=20*np.log10(e/e.max())>floor; out=[]; s=None; q=0
    for i,o in enumerate(on):
        if o: s=i if s is None else s; q=0; last=i
        elif s is not None:
            q+=1
            if q*.01>gap: out.append((s,last+1)); s=None
    if s is not None: out.append((s,last+1))
    return [(max(0,a*h-int(.03*S)),min(len(x),b*h+int(.09*S))) for a,b in out if (b-a)*.01>.12]
if __name__=='__main__':
    os.makedirs(sys.argv[2],exist_ok=True)
    for f in sorted(glob.glob(sys.argv[1]+'/*.mp3')):
        x=load(f); n=os.path.basename(f)[:-4]
        for k,(a,b) in enumerate(parts(x)):
            y=x[a:b]; w=wave.open(f'{sys.argv[2]}/{n}-{k}.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(S); w.writeframes((np.clip(y,-1,1)*32767).astype('<i2').tobytes()); w.close()
