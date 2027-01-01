"""Keep only the selected 24 kHz takes from an offline render, losslessly."""
import json,sys
from pathlib import Path
import soundfile as sf
import numpy as np

folder=Path(__file__).resolve().parent
dest=folder/'recorded'
dest.mkdir(exist_ok=True)
edits=json.loads((folder/'edit.json').read_text(encoding='utf8'))
lab=Path(sys.argv[1]).resolve()
notes={}
chosen={p.stem:p for p in (lab/'takes').glob('*.wav')}
for key in edits['use']:
 chosen[key]=lab/'retakes'/(key+'.wav')
for key,value in edits.get('pickups',{}).items():
 chosen[key]=lab/'pickups'/(value+'.wav')
for key,wav in chosen.items():
 if not wav.is_file():raise FileNotFoundError(wav)
 meta=json.loads(wav.with_suffix('.json').read_text(encoding='utf8'))
 assert len(meta)==5
 notes[key]=meta
 source,hz=sf.read(wav,dtype='int16')
 assert hz==24000 and source.ndim==1 and len(source)>2000
 target=dest/(key+'.flac')
 sf.write(target,source,hz,subtype='PCM_16')
 restored,rate=sf.read(target,dtype='int16')
 assert rate==hz and np.array_equal(source,restored),key
assert set(notes)=={p.stem for p in dest.glob('*.flac')}
(dest/'sources.json').write_text(json.dumps(notes,sort_keys=True,ensure_ascii=False,indent=1)+'\n',encoding='utf8',newline='\n')
print('verified lossless',len(notes),'clips')

