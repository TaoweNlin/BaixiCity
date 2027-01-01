"""One uninterrupted take. Normal TPS framing, no jumps, teleports or overrides.
Advance two simulation ticks per 30 fps image, then mix the recorded cue list.
"""
from raid_showcase import *
import hashlib
title='白汐市09_外港突围_实机'
def record(file,tag,dry=False):
 with check(file,size=(1440,810),suffix='#audit-raid') as p:
    boot(p)
    p.evaluate((root/'qa/raid_route.js').read_text(encoding='utf8'))
    p.evaluate(script)
    p.evaluate("""()=>{window.sfx=[]
      rr.onCue=e=>sfx.push([rd.now,e])
      st.onCue=e=>sfx.push([rd.now,e])
    }""")
    deploy(p)
    p.evaluate("routeTest.theatre(true)")
    c=Capture(p,tag,dry)
    c.dest=c.path/'silent.mp4'
    c.mark()
    try:
       ticks=0
       for label,end in [('01-entry',108),('02-burst',220),('03-blast',276),('04-flank',396),('05-advance',578),
                         ('06-pressure',768),('07-supply',890),('08-release',1002),('09-push',1242),('10-breach',1550)]:
           c.take(label,end-ticks,'battle',2)
           ticks=end
           v=p.evaluate('routeTest.info()')
           print(round(v['t'],3),v['mode'],v.get('stage'),v.get('kills'),v.get('health'),flush=True)
           if v['mode']!='play':break
       data=p.evaluate("({events:routeTest.hist,sound:sfx,err:qa.look.native.errors,actual:snap(),perf:qa.look.stats().quality})")
       data['sha256']=hashlib.sha256((root/'dist'/file).read_bytes()).hexdigest()
       data['seconds']=c.index/30
       data['cues']=[[t,e,data['seconds']] for t,e in data.pop('sound')]
       (c.path/'timeline.json').write_text(json.dumps(data,indent=1,ensure_ascii=False),encoding='utf8')
       assert not data['err'] and data['actual']['chapter']=='shed',str(data['events'][-6:])
       for k in ['cover','supply','barrel']:
          assert any(e[1]==k for e in data['events']),k
    finally:c.close()
 return c.path
def audio(directory):
 dest=out/(title+'.mp4')
 subprocess.run(['node','--no-maglev','qa/raid_mix.mjs',str(directory),'--48k'],cwd=root,check=True)
 subprocess.run(['ffmpeg','-v','error','-nostdin','-y','-i',str(directory/'silent.mp4'),'-f','s16le','-ar','48000','-ac','2','-i',str(directory/'mix.pcm'),'-c:v','copy','-c:a','aac','-b:a','192k','-ar','48000','-af','volume=-4.7dB','-shortest','-movflags','+faststart',str(dest)],check=True)
 print(dest,dest.stat().st_size,flush=True)
if __name__=='__main__':
 file=sys.argv[1] if len(sys.argv)>1 else release
 tag=sys.argv[2] if len(sys.argv)>2 else 'harbor'
 if '--audio-only' not in sys.argv:record(file,tag,'--dry' in sys.argv)
 if '--dry' not in sys.argv:audio(samples/tag)
