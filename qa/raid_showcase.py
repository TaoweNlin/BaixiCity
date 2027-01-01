"""Render the live level, using either its gameplay camera or a fixed observer.
No character, actor motion, damage, mission progress or material is authored here.
Use --comparison with an absolute path to the previous release for matched inputs.
"""
from raid_live import *
import subprocess, argparse, sys
samples=out/'reels'
samples.mkdir(parents=True,exist_ok=True)
script=r"""()=>{
 const hide=['hud','raidUi','shade','tpsHud'].map(k=>document.getElementById(k)).filter(Boolean)
 let focus=null,bearing=0,viewType='',fixed=false
 const mark=(mode,pin=false)=>{
    focus={x:a.x,y:a.y,z:a.z}
    bearing=a.yaw;viewType=mode;fixed=pin
    for(const el of hide)el.style.visibility=mode?'hidden':''
 }
 const frame=()=>{
    if(!viewType){go(0,{},true);return}
    const lens={
       face:[-2.64,-2.92,1.17,.88,31.9],step:[1.83,-2.67,1.2,.904,37.84],
       level:[1.83,-2.81,1.21,.753,34.6],sole:[.378,-2.21,.453,.294,21.4],
       right:[2.84,-2.75,1.08,.882,32.6],hold:[-2.16,-1.42,1.49,1.17,27.8],
       jack:[-2.11,-1.15,1.28,.846,36],reverse:[1.92,-1.2,1.11,1.285,33.6],
       spin:[-1.88,-1.55,1.24,1.226,33],rear:[1.95,-1.61,1.08,.872,35],
       side:[-3.97,-1.14,1.17,.9,32.1],jog:[3.94,-1.47,1.06,.937,32.7]
    }
    const [u,n,k,y,f]=lens[viewType]
    const original=cam.clone(),vis=hero.root.visible
    const theta=fixed?bearing:a.yaw,nx=Math.sin(theta),nz=Math.cos(theta)
    if(!fixed){focus.x=a.x;focus.y=a.y;focus.z=a.z}
    const {x,z}=focus
    hero.root.visible=true
    cam.position.set(x-u*nz+n*nx,focus.y+k,z+u*nx+n*nz)
    cam.lookAt(x,focus.y+y,z)
    cam.fov=f;cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
    qa.look.draw(g.city,hero,a,g.clock)
    cam.position.copy(original.position);cam.quaternion.copy(original.quaternion);cam.fov=original.fov
    cam.updateProjectionMatrix();cam.updateMatrixWorld(true);hero.root.visible=vis
 }
 const advance=(n,drive,draw)=>{
    for(let i=0;i<n;i++){
       if(drive==='battle')routeTest.frame()
       else if(typeof drive==='number'){
          routeTest.reticle(rr.practice.targets[drive].center);go(1)
       }else go(1,drive??undefined,false)
    }
    if(draw)frame()
 }
 const metrics=()=>({clock:g.clock,hp:rr.health.hp,mode:rd.mode,cover:st.cover?.state,now:rd.now,
    world:!rr.active,shots:st.stats?.shots,hits:rd.practice?.hits,stance:hero.pose.right.ankle.distanceTo(hero.pose.left.ankle),
    root:[a.x,a.y,a.z],yaw:a.yaw,cam:v.yaw,stage:rr.game.stage?.id,shoulder:st.shoulder,aim:st.aim,gate:st.trigger?.phase,
    reason:st.trigger?.reason,bore:st.trigger?.boreDeg,ready:st.cover?.ready,blocked:st.blocked,
    feet:hero.stride?.motion?.feet.map(f=>[f.held,f.gap]),body:!!hero.pose.articulated,err:qa.look.native.errors.length})
 window.reel={frame,mark,advance,metrics}
}"""
def practice(p,i,warm=96):
 p.keyboard.press('F7')
 until(p,"rd.mode==='play'&&rd.practice?.index==="+str(i)+"&&!st.loading",38)
 step(p,warm,False)
def gohome(p):
 p.keyboard.press('Escape');step(p,1,False);p.evaluate("cmd('raid.brief')")
 until(p,"rd.mode==='brief'&&rd.ready",42)
 step(p,8,False)
def render_args(fps,file,filters):
 return ['ffmpeg','-y','-nostdin','-hide_banner','-loglevel','error','-threads','2','-f','image2pipe',
    '-framerate',str(fps),'-vcodec','mjpeg','-i','-','-an','-vf',filters+',scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
    '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:v','libx264','-preset','veryfast',
    '-threads','3','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',str(file)]
class Capture:
 def __init__(self,p,tag,dry=False,paired=False):
    self.p=p;self.tag=tag;self.dry=dry;self.paired=paired
    self.path=samples/(tag+('-test' if dry else ''))
    self.path.mkdir(exist_ok=True)
    self.metrics=[];self.index=0
    self.dest=self.path/'live.mp4' if paired else out/('断讯泊位08_贴墙换枪慢放.mp4' if tag=='carry' else '断讯泊位08_实机战斗.mp4')
    self.pending=self.path/'capture.part.mp4'
    self.proc=None
    if not dry:
       self.proc=subprocess.Popen(render_args(15 if paired else 30,self.pending,'crop=720:810,fps=30' if paired else 'null'),
          stdin=subprocess.PIPE,creationflags=(subprocess.CREATE_NO_WINDOW|subprocess.BELOW_NORMAL_PRIORITY_CLASS) if os.name=='nt' else 0)
 def mark(self,mode='',fixed=False):
    self.p.evaluate("([m,f])=>reel.mark(m,f)",[mode,fixed])
 def take(self,label,ticks,drive=None,rate=2,keep=(),repeat=1):
    p=self.p
    start=self.index
    for k in range(0,ticks,rate):
       point=k+rate
       save=point in keep or k==0 or point>=ticks or k%38==0
       draw=not self.dry or save
       p.evaluate("a=>reel.advance(...a)",[min(rate,ticks-k),drive,draw])
       if draw:
          if repeat>1:p.evaluate('slate.update()')
          if save:p.evaluate("qa.look.native.device.queue.onSubmittedWorkDone()")
          jpg=p.screenshot(type='jpeg',quality=93,timeout=30000)
          if save:(self.path/(label+'-%03d.jpg'%point)).write_bytes(jpg)
          if self.proc:
             for _ in range(repeat):self.proc.stdin.write(jpg)
       self.index+=repeat
    info=p.evaluate('reel.metrics()')
    assert not info['err'],info
    self.metrics.append(dict(label=label,begin=start,end=self.index,**info))
    print(label,'ticks',ticks,'root',[round(x,3) for x in info['root']],info.get('cover'),info.get('gate'),info.get('shots'),info.get('hits'),flush=True)
 def close(self):
    if self.proc:
       self.proc.stdin.close()
       assert self.proc.wait(65)==0
       if sys.exc_info()[0] is None:self.pending.replace(self.dest)
    (self.path/'record.json').write_text(json.dumps(self.metrics,ensure_ascii=False,indent=1),encoding='utf8')
def session(file,tag='08',paired=False,dry=False):
 with check(file,size=(1440,810),suffix='#audit-raid') as p:
    boot(p)
    p.evaluate((root/'qa/raid_route.js').read_text(encoding='utf8'))
    p.evaluate(script)
    c=Capture(p,tag,dry,paired)
    try:
       if tag=='carry':carry(p,c)
       elif paired:comparison(p,c)
       else:film(p,c)
    finally:c.close()
def carry(p,c):
 for i,lenses in enumerate([('jack','rear'),('spin','reverse')]):
    start='high' if i else 'low'
    practice(p,i)
    p.keyboard.press('Space');step(p,88,False)
    for j,lens in enumerate(lenses):
       prefix=start+('A' if not j else 'B')
       c.mark(lens,True)
       c.take(prefix+'-set',8,None,1)
       assert p.evaluate('!!st.cover&&st.draw>.99&&st.swap<0')
       p.keyboard.press('1' if j else '2')
       c.take(prefix+'-out',32,None,1,(4,9,11,12,14,15,16,17,18,21,22,23,25,29))
       if p.evaluate('st.loading'):until(p,'!st.loading',35)
       c.take(prefix+'-in',47,None,1,(5,9,11,14,17,20,22,23,24,25,26,27,29,33,42))
       assert p.evaluate('!!st.cover&&st.draw>.99&&st.swap<0')
       assert p.evaluate('st.id')==('02' if j else '36')
       c.mark()
       step(p,30,False)
 practice(p,2,8);practice(p,0,160)
 # The last take shows real press / release events and emitted rounds.
 # Only the recording contains this small read-only event legend.
 p.evaluate("reel.advance(27,1,false)")
 p.mouse.down();step(p,1,False);p.mouse.up();step(p,114,False)
 p.keyboard.press('r')
 step(p,p.evaluate('Math.ceil(st.weapon.cycle*60-.0001)')-24,False)
 p.evaluate(r'''()=>{
    const hud=document.createElement('div')
    hud.setAttribute('style','position:fixed;right:55px;top:212px;z-index:8000;background:#071525e8;border-left:4px solid #61e5e6;padding:14px 22px 16px 20px;width:240px;box-sizing:border-box;color:white;pointer-events:none;font:600 19px/1.85 Microsoft YaHei')
    hud.innerHTML='<div style="font-size:14px;letter-spacing:1px;color:#90e5e8">输入回放　　1/6 速</div><div></div><div></div><div></div>'
    document.body.append(hud)
    const start=st.stats.shots,clock=st.clock,record=[]
    let held=false,seen=false,press=0
    function mouse(e){
       if(e.button!==0)return
       held=e.type==='mousedown';seen=true
       if(held)press++
       record.push({edge:e.type,t:st.clock-clock,real:e.isTrusted,tail:Math.max(0,(1-st.reload)*st.weapon.cycle)})
    }
    for(const type of ['mousedown','mouseup'])addEventListener(type,mouse,true)
    window.slate={record,update(){
       const t=st.trigger,shots=st.stats.shots-start
       const tail=st.reload<0?0:Math.ceil((1-st.reload)*st.weapon.cycle*1000)
       const data=['鼠标左键',held?'按下':seen?'已松开':'未按下',tail?'换弹剩余':'枪械状态',tail?tail+' ms':shots?'已开火':'就绪','实际出弹',shots+' 发']
       if(!shots&&t.buffered){data[2]='本次点按';data[3]='等待发射'}
       for(let i=0;i<3;i++){
          const el=hud.children[1+i]
          el.style.color=(i===0&&held||i===1&&t.buffered)?'#ffc360':i===2&&shots?'#67f2d6':'#fafcff'
          el.style.display='flex';el.style.justifyContent='space-between'
          el.innerHTML='<span>'+data[2*i]+'</span><span>'+data[2*i+1]+'</span>'
       }
       record.push({shots,held,press,t:st.clock-clock,tail,buffered:t.buffered,phase:t.phase})
    }}
 }''')
 c.take('tap-wait',19,None,1,(10,15,17),3)
 p.mouse.down()
 c.take('tap-press',1,None,1,(),3)
 p.mouse.up()
 c.take('tap-release',28,None,1,(2,3,4,5,6,7,8,9,12,15,22),3)
 traces=p.evaluate('slate.record')
 (c.path/'events.json').write_text(json.dumps(traces,indent=1),encoding='utf8')
 edges=[x for x in traces if x.get('edge')]
 assert [r['edge'] for r in edges]==['mousedown','mouseup'] and all(r['real'] for r in edges)
 assert .05<edges[0]['tail']<=.10001 and traces[-1]['shots']==1
 assert any(r.get('buffered') and not r['held'] and r['shots']==0 for r in traces)
 assert any(r.get('shots') and not r['held'] and r['tail']==0 for r in traces)
 print('trigger edges',edges,'shots',traces[-1]['shots'],flush=True)
def comparison(p,c):
 practice(p,0)
 c.mark('step')
 c.take('free',10,None,1)
 p.mouse.down(button='right');c.take('look',15,None,1)
 p.mouse.up(button='right');step(p,60,False)
 p.keyboard.press('Space');step(p,78,False)
 c.mark('level',True)
 c.take('post',9,None,1)
 p.keyboard.press('e')
 c.take('start',11,None,1,(2,3,4,5,6,7,8,9,10))
 c.mark('step')
 c.take('sprint',18,None,1,(6,12))
 for i in (1,2,0):practice(p,i,warm=6 if i else 92)
 p.keyboard.press('Space');step(p,78,False)
 c.mark('sole',True)
 c.take('touch',8,None,1)
 p.keyboard.press('e')
 c.take('lift',10,None,1,(2,3,4,5,6,7,8,9))
 c.mark()
def film(p,c):
 deploy(p)
 p.evaluate("reel.advance(26,'battle',false)")
 c.take('pier',180,'battle',2,(50,94,122))
 gohome(p)
 practice(p,0)
 # Unobstructed point of aim, raise and sustained fire.
 p.evaluate("reel.advance(25,1,false)")
 c.take('target',18)
 p.mouse.down(button='right');c.take('aim',36)
 p.mouse.down();c.take('hit',18);p.mouse.up();p.mouse.up(button='right')
 c.take('recoil',20)
 # The Q key selects the view. Holding it commits to an explicit route.
 practice(p,1)
 p.keyboard.press('Space');step(p,78,False)
 p.mouse.down(button='right')
 c.take('peek',62,None,2,(8,20,34,42))
 p.keyboard.press('q')
 c.take('view',58,None,2,(18,46))
 p.keyboard.down('q')
 c.take('preview',22,None,2,(12,16,18))
 p.keyboard.up('q')
 c.take('move',112,None,2,(26,56,88))
 c.take('scan',26,1)
 p.mouse.down();c.take('edge',22,1);p.mouse.up();p.mouse.up(button='right')
 c.take('guard',32)
 # Fixed observer camera. The weapon and actor are the in-game instances.
 practice(p,2,6);practice(p,0)
 c.mark('step')
 c.take('carry',24)
 p.keyboard.press('3')
 c.take('exchange',34)
 if p.evaluate('st.loading'):until(p,'!st.loading',30)
 c.take('pistol',38)
 p.mouse.down(button='right');c.take('pistolAim',28);p.mouse.up(button='right')
 p.keyboard.press('1');step(p,35,False)
 if p.evaluate('st.loading'):until(p,'!st.loading',30)
 step(p,54,False)
 p.keyboard.press('Space')
 c.take('cover',84,None,2,(18,34,42,54,68))
 p.mouse.down(button='right');c.take('over',44,None,2,(12,24,36))
 p.mouse.down();c.take('attack',18);p.mouse.up();p.mouse.up(button='right')
 c.take('withdraw',54,None,2,(18,32,40))
 p.mouse.down();c.take('blind',46,None,2,(24,32));p.mouse.up()
 c.take('kneel',50)
 c.mark('level',True)
 c.take('launch',16)
 p.keyboard.press('e')
 c.take('push',10,None,1,(2,3,4,5,6,7,8))
 c.mark('step')
 c.take('stride',58,None,2,(14,32,48))
 c.mark()
 c.take('arrive',114)
 # Verify the live city and free movement before ending.
 p.evaluate("cmd('raid.city')");step(p,58,False)
 c.take('street',50,dict(fwd=1,creep=True))
 c.take('run',40,dict(fwd=1))
 c.take('dash',48,dict(fwd=1,sprint=True))
 c.take('jump',2,dict(fwd=1,sprint=True,jump=True))
 c.take('land',56,dict(fwd=1))
 c.take('stop',28,{})
 p.keyboard.press('F2');step(p,1,False);until(p,'eq.active&&!st.loading',38)
 c.take('equip',74)
def join():
 a=samples/'06/live.mp4';b=samples/'08/live.mp4'
 font='C\\:/Windows/Fonts/msyhbd.ttc'
 def label(tag,x):
    return "drawtext=fontfile='"+font+"':text='"+tag+"':fontsize=29:fontcolor=white:x="+str(x)+":y=35:box=1:boxcolor=0x0b1929@0.83:boxborderw=12"
 target=out/'断讯泊位06与08_同机位慢放.mp4'
 incoming=samples/'compare.part.mp4'
 subprocess.run(['ffmpeg','-v','error','-nostdin','-y','-i',str(a),'-i',str(b),'-filter_complex',
   'hstack=inputs=2,drawbox=x=718:y=0:w=4:h=810:color=white@0.7:t=fill,'+label('06   原版',36)+','+label('08   统一动作',756),
   '-an','-threads','3','-c:v','libx264','-crf','16','-movflags','+faststart',str(incoming)],check=True)
 incoming.replace(target)
if __name__=='__main__':
 parser=argparse.ArgumentParser()
 parser.add_argument('file',nargs='?',default=release)
 parser.add_argument('--comparison',default='')
 parser.add_argument('--dry',action='store_true')
 parser.add_argument('--take',choices=['old','new','play','both','join','carry'],default='play')
 a=parser.parse_args()
 if a.take in ('old','both'):session(Path(a.comparison).resolve(),'06',True,a.dry)
 if a.take in ('new','both'):session(a.file,'08',True,a.dry)
 if a.take in ('join','both') and not a.dry:join()
 if a.take=='play':session(a.file,'mission',False,a.dry)
 if a.take=='carry':session(a.file,'carry',False,a.dry)
