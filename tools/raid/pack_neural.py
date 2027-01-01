"""Pack offline Qwen3-TTS 24 kHz voice takes. No model at game runtime."""
from pathlib import Path
import sys,os,json,subprocess,base64
import numpy as np
import soundfile as sf
from scipy.signal import butter,sosfilt
root=Path(__file__).resolve().parents[2]
home=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path(__file__).resolve().parent
recorded=home/'recorded'
notes=json.loads((recorded/'sources.json').read_text(encoding='utf8')) if recorded.is_dir() else {}
if not home.is_dir():raise RuntimeError('pass the renderer working directory')
dest=root/'output'/'raid10'/'voice'
dest.mkdir(exist_ok=True,parents=True)
sr=24000
def ff(args,data=None):
 return subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-filter_threads','1','-threads','1',*args],input=data,stdout=subprocess.PIPE,check=True).stdout
def lp(v,cut):return sosfilt(butter(2,cut,btype='lowpass',fs=sr,output='sos'),v)
def hp(v,cut):return sosfilt(butter(2,cut,btype='highpass',fs=sr,output='sos'),v)
def whiten(v):
 # A gentle presence lift; preserve breaths, intakes and quiet consonants.
 return v+.18*hp(lp(v,5900),1750)
def active(v):
 m=np.sqrt(np.maximum(0,np.convolve(v**2,np.ones(118)/118,'same')))
 return np.where(m>max(.0019,.012*np.max(m)))[0]
def norm(v,goal):
 length=960
 windows=v[:len(v)//length*length].reshape(-1,length)
 energy=np.sqrt((windows*windows).mean(axis=1))
 vol=np.percentile(energy,73)
 v=v*np.clip(goal/max(.002,vol),.55,6)
 return np.tanh(1.09*v)*.943
def envelope(v):
 k=min(len(v)//5,1706)
 v=v.copy();v[:138]*=np.linspace(0,1,138)
 v[-k:]*=np.square(np.cos(np.linspace(0,np.pi/2,k)))
 return v
def room(v,ms,volume):
 period=int(ms*sr/1000)
 return v+np.pad(v,(period,0))[:len(v)]*volume
def remove_pauses(v,gap):
 idx=active(v)
 if not len(idx):raise ValueError('empty performance')
 y=v[max(idx[0]-410,0):idx[-1]+2390].copy()
 cuts=np.where(np.diff(idx)>sr*gap)[0]
 for k in cuts[::-1]:
  off=max(idx[0]-410,0)
  l=idx[k]-off+int(.122*sr)
  r=idx[k+1]-off-int(.097*sr)
  if r>l:y=np.concatenate([y[:l],y[r:]])
 return y
def play(key,s,retake):
 role,line,speaker,style,seed=notes.get(key) or json.loads(s.with_suffix('.json').read_text(encoding='utf8'))
 v,rate=sf.read(s);assert rate==sr and v.ndim==1
 acting=key[-2:-1] in ('D','H') and key[-1].isdigit() or key.startswith('hurt')
 dx=retake.get('trim',{}).get(key,[0,len(v)/sr])
 v=v[round(sr*dx[0]):round(sr*dx[1])]
 v=remove_pauses(v,.27 if acting else .408)
 v=hp(v,83 if role!='遥织' else 144)
 if role=='锚王':
  # Short asymmetric helmet reflections leave consonants intelligible.
  v=room(room(whiten(v),9.6,.111),26.1,.064)
  v+=.092*np.tanh(lp(v,470)*3.3)
 elif role=='遥织':
  v=room(lp(whiten(v),7360),22,.058)
  hiss=np.random.default_rng(1847+seed).normal(0,.0052,len(v))
  v+=lp(hp(hiss,1100),6200)*np.exp(-np.arange(len(v))/(sr*.043))
 else:v=whiten(v)
 v=norm(v,.169 if acting else .193)
 tempo=retake.get('rate',{}).get(key,1.)
 if tempo!=1:
  raw=ff(['-f','f32le','-ar','24000','-ac','1','-i','-','-af','atempo='+str(tempo),'-f','f32le','-'],v.astype('<f4').tobytes())
  v=np.frombuffer(raw,dtype='<f4').copy()
 v=envelope(v)
 assert np.isfinite(v).all() and len(v)>sr*.09,key
 return v,role,line,speaker,seed
cfg=json.loads(Path(__file__).with_name('edit.json').read_text(encoding='utf8'))
run={p.stem:p for p in (home/'takes').glob('*.wav')}
if notes:run={k:recorded/(k+'.flac') for k in notes}
else:
 for n in cfg['use']:run[n]=home/'retakes'/(n+'.wav')
 for k,n in cfg.get('pickups',{}).items():run[k]=home/'pickups'/(n+'.wav')
order=sorted(run)
audio=[];bank={};info={};at=0;preview=[]
for key in order:
 v,role,line,name,seed=play(key,run[key],cfg)
 bed=np.zeros(int(sr*.085))
 audio.extend([bed,v,bed]);at+=len(bed)
 bank[key]=[role,line,round(at/sr,5),round(len(v)/sr,5)]
 info[key]=[role,name,seed,len(v)]
 if key in cfg['audition']:sf.write(dest/(key+'.wav'),v,sr)
 at+=len(v)+len(bed)
pcm=np.concatenate(audio).astype('<f4')
packed=ff(['-ar','24000','-f','f32le','-ac','1','-i','-','-c:a','libopus','-b:a','29k','-compression_level','10','-vbr','on','-application','voip','-fflags','+bitexact','-flags:a','+bitexact','-f','ogg','-'],pcm.tobytes())
(dest/'dialogue.ogg').write_bytes(packed)
for key in cfg['audition']:
 start=int(bank[key][2]*sr);n=info[key][-1]
 preview.extend([pcm[start:start+n],np.zeros(5712)])
sf.write(dest.parent/'断讯泊位_角色配音08.wav',np.concatenate(preview),sr)
(dest/'manifest.json').write_text(json.dumps(info,ensure_ascii=False,indent=1),encoding='utf8')
text='// Offline voice takes · Qwen3-TTS CustomVoice, 24 kHz Opus.\nexport const lines='+json.dumps(bank,ensure_ascii=False,separators=(',',':'))+'\nexport const voiceBank="'+base64.b64encode(packed).decode()+'"\n'
(root/'game/raid/voices.js').write_text(text,encoding='utf8',newline='\n')
print(len(bank),'dialogue clips',len(packed),'bytes',round(len(pcm)/sr,3),'seconds')
print('durations',[(k,v[3]) for k,v in bank.items() if v[3]>3.4])

