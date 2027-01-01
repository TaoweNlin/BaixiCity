"""A/B extracts from the two shipped Opus banks, with matched line loudness."""
from pathlib import Path
import json,base64,zipfile,subprocess
import numpy as np
import soundfile as sf

root=Path(__file__).resolve().parents[1]
out=root/'output/raid10'
prior=next((root/'dist').glob('*青岚战役01*zip'))
with zipfile.ZipFile(prior) as arc:
 original=arc.read('BaixiCity/game/raid/voices.js').decode('utf-8')
current=(root/'game/raid/voices.js').read_text(encoding='utf-8')
sr=24000
def extract(source):
 lines=json.loads(source.split('export const lines=')[1].splitlines()[0])
 binary=base64.b64decode(source.split('export const voiceBank="')[1].split('"')[0])
 samples=subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-i','-','-ar',str(sr),'-ac','1','-f','f32le','-'],input=binary,stdout=subprocess.PIPE,check=True)
 wave=np.frombuffer(samples.stdout,dtype='<f4')
 def clip(id):
    who,caption,s,d=lines[id]
    v=wave[round(s*sr):round((s+d)*sr)]
    return v*min(.117/np.sqrt(np.mean(v**2)),.94/np.abs(v).max())
 return clip
a,b=extract(original),extract(current)
pause=lambda duration:np.zeros(round(sr*duration))
parts=[]
for key in ('arrival','guardH1','guardD2','danger','boss'):
 parts.extend([a(key),pause(.184),b(key),pause(.47)])
sf.write(out/'断讯泊位_新旧配音对照.wav',np.concatenate(parts),sr)

