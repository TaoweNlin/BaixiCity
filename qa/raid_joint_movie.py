"""Matched inputs on two self-contained HTML files. Only the QA lens is external."""
from raid_drills import *
import subprocess,hashlib
plates=out/'joint-clips'
def film(p,tag,file,append=False):
 folder=plates/tag
 folder.mkdir(parents=True,exist_ok=True)
 stats={'file':file,'sha256':hashlib.sha256((root/'dist'/file).read_bytes()).hexdigest(),'cuts':[],'frames':[]}
 boot(p)
 def record(label,n,lens,rate=2,side=0):
  assert n%rate==0
  t={'name':label,'rate':rate,'lens':lens,'start':len(stats['frames'])}
  stats['cuts'].append(t)
  for i in range(n//rate):
   if p.evaluate('st.loading'):until(p,'!st.loading',21)
   snap=p.evaluate('''([step,side,view])=>{
      go(step,{side})
      coach.watch(view)
      return {...coach.info(),gun:st.id,swap:st.swap,draw:st.draw,load:st.reload}
   }''',[rate,side,lens])
   j=len(stats['frames'])
   if label!='中断离墙':assert snap.get('held') and snap['weight']>.99,snap
   stats['frames'].append(snap)
   (folder/f'{j:04d}.jpg').write_bytes(p.screenshot(type='jpeg',quality=95,timeout=24000))
  print(tag,'frames',t['start'],'to',j,label,snap['state'],flush=True)
  p.evaluate('coach.watch("play")')
 if append:
  earlier=json.loads((folder/'timeline.json').read_text(encoding='utf8'))
  assert earlier['sha256']==stats['sha256']
  stats['cuts']=[c for c in earlier['cuts'] if c['start']<465]
  stats['frames']=earlier['frames'][:465]
  assert len(stats['frames'])==465
  drill(p,0);key(p,'Space',91)
  key(p,'2',0)
  record('贴墙换枪',66,'guard',1)
  assertjs(p,"st.id==='36'&&st.swap<0")
  key(p,'1',38);until(p,'!st.loading',25);step(p,42,False)
  assertjs(p,"st.swap<0&&st.id==='02'")
  task(p,'go(65);routeTest.ads(true);go(72);routeTest.fire(true);go(12);routeTest.fire(false);routeTest.ads(false);go(64)')
  key(p,'r',0)
  record('跪姿换弹',96,'bend')
  assert any(f['load']>.35 for f in stats['frames'][-48:])
  task(p,'go(58);routeTest.fire(true)')
  record('盲射回收',36,'guard')
  task(p,'routeTest.fire(false)')
  record('盲射回收',30,'guard')
  assertjs(p,"!qa.look.native.errors.length")
  assert len(stats['frames'])==612
  if tag=='05':
   assert max(f['chest'][1] for f in stats['frames'][465:531])<1.0
  (folder/'timeline.json').write_text(json.dumps(stats,ensure_ascii=False),encoding='utf8')
  return
 drill(p,0)
 key(p,'Space',82)
 record('矮墙转身',16,'low',1)
 turn_guard(p,0)
 record('矮墙转身',50,'low',1)
 record('换脚承重',8,'leg',1)
 turn_guard(p,0)
 record('换脚承重',50,'leg',1)
 record('沿墙移动',84,'bend',2,1)
 record('沿墙移动',30,'bend')
 task(p,'routeTest.ads(true)')
 record('侧身瞄准',54,'along')
 task(p,'routeTest.ads(false)')
 record('收枪回掩',46,'along')
 drill(p,1)
 key(p,'Space',83)
 record('高墙换向',16,'standing',1)
 turn_guard(p,0)
 record('高墙换向',48,'standing',1)
 record('肩肘与腰线',10,'waist',1)
 turn_guard(p,0)
 record('肩肘与腰线',46,'waist',1)
 turn_guard(p,52)
 task(p,'routeTest.ads(true);go(88)')
 record('换边出枪',12,'standing')
 cross_edge(p,0)
 record('换边出枪',132,'standing')
 task(p,'routeTest.ads(false);go(58)')
 turn_guard(p,0)
 record('中断离墙',10,'standing',1)
 key(p,'Space',0)
 record('中断离墙',32,'standing',1)
 assertjs(p,"!qa.look.native.errors.length&&!st.cover")
 (folder/'timeline.json').write_text(json.dumps(stats,ensure_ascii=False),encoding='utf8')
 print('Captured',len(stats['frames']),flush=True)

if __name__=='__main__':
 if sys.argv[1]!='encode':
  file=sys.argv[1]
  for insert in ([True] if '--append' in sys.argv else [False,True]):
   with check(file,size=(880,804),suffix='#audit-raid') as p:
    film(p,sys.argv[2] if len(sys.argv)>2 else '05',file,insert)


def encode(older='04',newer='05',dry=False):
 def timeline(n):return json.loads((plates/n/'timeline.json').read_text(encoding='utf8'))
 a,b=timeline(older),timeline(newer)
 assert a['cuts']==b['cuts'] and len(a['frames'])==len(b['frames'])==612
 colors=['b6c7dd','69e5dc']
 filters=['[0:v][1:v]hstack,format=yuv444p,pad=1760:884:0:80:color=101c2c',
    'drawbox=x=879:y=80:w=2:h=804:t=fill:c=101c2c']
 def line(t,x,y,size,color,start=0,end=612):
  f="fontfile='C\\:/Windows/Fonts/msyhbd.ttc'"
  filters.append(f"drawtext={f}:text='{t}':fontcolor={color}:fontsize={size}:x={x}:y={y}:enable='between(n,{start},{end-1})'")
 for j,title in enumerate(['04   调整前','05   调整后']):
  x=35+j*880
  filters.append(f'drawbox=x={x}:y=24:w=6:h=32:color={colors[j]}:t=fill')
  line(title,x+20,24,29,colors[j])
 for i,c in enumerate(a['cuts']):
  stop=a['cuts'][i+1]['start'] if i+1<len(a['cuts']) else 612
  speed='半速' if c['rate']==1 else '原速'
  for x in (850,1730):
   line(c['name']+'   /   '+speed,str(x)+'-tw',27,24,'e8eef7',c['start'],stop)
 filters.extend(['scale=out_color_matrix=bt709:out_range=tv','format=yuv420p'])
 dest=out/('labels.jpg' if dry else '白汐市_青岚04与05_掩体关节对照.mp4')
 c=['ffmpeg','-nostdin','-v','error','-y','-filter_complex_threads','2']
 for tag in [older,newer]:
  c+=['-framerate','30','-threads','2','-i',str(plates/tag/'%04d.jpg')]
 c+=['-filter_complex',','.join(filters),'-an','-frames:v',str(1 if dry else 612)]
 if dry:c+=['-q:v','2']
 else:c+=['-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:v','libx264','-preset','fast','-threads','2','-crf','17','-movflags','+faststart']
 subprocess.run(c+[str(dest)],check=True)
 print(dest,dest.stat().st_size)
 if not dry:
  meta=json.loads(subprocess.check_output(['ffprobe','-v','error','-of','json','-show_streams',str(dest)]))['streams'][0]
  assert meta['codec_name']=='h264' and int(meta['nb_frames'])==612 and abs(float(meta['duration'])-20.4)<.01
  subprocess.run(['ffmpeg','-nostdin','-v','error','-xerror','-threads','2','-i',str(dest),'-f','null','-'],check=True)
if __name__=='__main__' and sys.argv[1]=='encode':
 encode(newer='04' if '--dry' in sys.argv else '05',dry='--dry' in sys.argv)
