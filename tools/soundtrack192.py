"""Unpack or rebuild the offline score without modifying the parent project."""
from pathlib import Path
import json,subprocess,sys,hashlib
base=Path(__file__).resolve().parents[1];music=base/'game/music'
bank=music/'album.bin'; js=music/'tracks.js'
def cli():
 import argparse
 parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('mode',choices=['extract','rebuild']);parser.add_argument('--folder',type=Path,default=base/'work/soundtrack')
 opts=parser.parse_args();folder=opts.folder
 code=js.read_text('utf8');prefix,data=code.split('Object.freeze(',1);info=json.loads(data.rstrip().removesuffix(')'))
 assert len(info)==9
 old=bank.read_bytes();packed=bytearray()
 if opts.mode=='extract':
  folder.mkdir(exist_ok=True,parents=True)
  if any((folder/('%02d.ogg'%t['id'])).exists() for t in info):raise SystemExit('Audio files already exist. Choose a new --folder to keep your edits.')
 for t in info:
  path=folder/('%02d.ogg'%t['id'])
  if opts.mode=='extract':
   path.write_bytes(old[t['offset']:t['offset']+t['bytes']])
  else:
   block=path.read_bytes()
   if not(block.startswith(b'OggS')and b'OpusHead'in block[:100]):raise ValueError('Expected Ogg Opus: '+path.name)
   stream=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','stream=codec_name,channels,sample_rate','-of','json',str(path)]))['streams']
   assert len(stream)==1 and stream[0]['channels']==2 and stream[0]['codec_name']=='opus' and stream[0]['sample_rate']=='48000'
   pcm=subprocess.check_output(['ffmpeg','-nostdin','-v','error','-xerror','-i',str(path),'-f','s16le','pipe:1'])
   samples=len(pcm)//4
   if not (48000<=samples<=48000*210):raise ValueError(path.name+' duration out of range')
   t.update(offset=len(packed),bytes=len(block),samples=samples)
   packed.extend(block)
  print(t['id'],t['name'],t['bytes'],round(t['samples']/48000,3))
 if opts.mode=='rebuild':
  text=prefix+'Object.freeze('+json.dumps(info,ensure_ascii=False,separators=(',',':'))+')\n'
  bank.write_bytes(packed);js.write_text(text,encoding='utf8',newline='\n')
 print(hashlib.sha256(bank.read_bytes()).hexdigest())
if __name__=='__main__':cli()