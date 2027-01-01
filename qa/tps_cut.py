"""Play actual keyboard/buttons and record the city's fixed 60 Hz simulation."""
import subprocess,tempfile,shutil
from tps_live import *
fps=30
dry='dry' in sys.argv
release='release' in sys.argv
stem='tps-vfx-final' if release else 'tps-vfx-preview'
folder=out/stem
folder.mkdir(parents=True,exist_ok=True)
movie=folder/'picture.mp4'
file=dist if release else '../work/preview.html'
# The QA operator moves the mouse incrementally. Looking at a target is
# not part of the controller. No actor, damage, ammo or camera overrides.
target="""([i,k])=>{
 const d=eq.range.targets[i];if(!d?.alive||!st.sighted||st.observing)return null
 const a=eq.lens,p=d.pos.clone().sub(a.eye),z=p.dot(a.axis)
 const x=Math.atan2(p.dot(a.right),z),y=-Math.atan2(p.dot(a.up),z)
 const scale=.82+((st.weapon.scope?.164:.5)-.82)*st.aim
 const v=n=>Math.max(-16,Math.min(16,n*k))
 return [v(x/(.00406*scale)),v(y/(.00345*scale))]
}"""
marks={8:'召唤',26:'取枪',51:'瞄准',54:'沙汐',61:'击破',89:'侧拍',120:'换弹',140:'装填',173:'切换',225:'海燕',303:'烬潮',333:'换肩',415:'雪脊',509:'夜泊',560:'手枪',616:'背负',702:'冲刺',743:'货场',785:'回身',813:'收枪'}
length=885
# Buttons on consecutive frames stay down exactly as in the desktop demo.
events={
  42:'+R',53:'+L',60:'-L',72:'+f',86:'+L',95:'-L',97:'-R',98:'r',153:'-f',
  165:'2',199:'+R',202:'+a',220:'+L',222:'-L',226:'-a',235:'+L',237:'-L',244:'-R',
  250:'3',283:'+R',285:'+d',296:'+L',307:'-d',310:'-L',317:'q',336:'-R',
  340:'4',374:'q',384:'+R',414:'+L',416:'-L',429:'-R',
  439:'5',470:'+f',487:'+R',504:'+L',506:'-L',514:'+L',516:'-L',522:'-f',
  548:'+L',550:'-L',558:'+L',560:'-L',569:'-R',579:'b',
  624:'F4',676:'+w',677:'+Shift',708:'-Shift',710:'-w',712:'+R',
  728:'+L',737:'-L',741:'+a',756:'-a',765:'+L',775:'-L',779:'-R',786:'b',811:'F2'
}
track=[(43,62,0),(200,243,1),(284,316,2),(385,416,2),(533,564,0),(716,742,0),(743,779,2)]
if release or 'fx' in sys.argv:
    events={((f+61) if f>=429 else f):action for f,action in events.items()}
    marks={((f+61) if f>=429 else f):caption for f,caption in marks.items()}
    events.update({251:'t',281:'t',460:'+L',462:'-L',668:'t'})
    marks.update({467:'浪花',486:'水纹'})
    track=[(b+61,e+61,i) if b>429 else (b,e,i) for b,e,i in track]
else:
    length=824
def drive(p):
    enc=None
    if not dry:
        enc=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','image2pipe','-framerate',str(fps),'-vcodec','mjpeg','-i','-','-an','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:v','libx264','-preset','veryfast','-threads','3','-crf','16','-movflags','+faststart',str(movie)],stdin=subprocess.PIPE)
    now=time.monotonic();m=p.mouse;k=p.keyboard
    x,y=p.evaluate('[innerWidth/2,innerHeight/2]');m.move(x,y)
    p.evaluate('''()=>{window.cues=[];window.originClock=qa.game.clock;st.onCue=(k,t)=>cues.push([k,t-originClock])}''')
    k.press('F3');until(p,'!st.loading')
    reports=[]
    try:
        for i in range(length):
            if i in events:
                key=events[i]
                if len(key)==2 and key[1] in 'LR' and key[0] in '+-':
                    (m.down if key[0]=='+' else m.up)(button={'L':'left','R':'right'}[key[1]])
                elif key.startswith('+'):k.down(key[1:])
                elif key.startswith('-'):k.up(key[1:])
                else:k.press(key)
                if key=='F4':until(p,'!st.loading')
            if (release or 'fx' in sys.argv) and 428<=i<459:
                corr=p.evaluate('Math.min(21,Math.max(-21,(.121-qa.game.camera.view.pitch)/.00345/.164*.32))')
                y+=corr
                m.move(round(x),round(y))
            for b,e,j in track:
                if b<=i<=e:
                    v=p.evaluate(target,[j,.28 if i-b<10 else .58])
                    if v:
                        x+=v[0];y+=v[1]
                        m.move(round(x),round(y))
                    break
            # A real swap may complete on a later browser task in fast QA.
            step(p,2,not dry or i in marks or i%7==0)
            if p.evaluate('st.loading'):until(p,'!st.loading')
            if i%60==0 or i in marks:
                snap=p.evaluate("""[st.id,st.draw,st.aim,st.stats.shots,st.stats.kills,st.mags[st.id].loaded,st.blocked,st.stats.hits,qa.game.a.speed]""")
                print(i,marks.get(i,''),list(round(f,2) if isinstance(f,float) else f for f in snap),round(time.monotonic()-now,2),'s',flush=True)
                reports.append([i,snap])
                if i==467: print('sea point',p.evaluate('st.detail'),flush=True)
            if not dry or i in marks:
                data=p.screenshot(type='jpeg',quality=94,timeout=25000)
                if i in marks:(folder/(str(i).zfill(3)+'-'+marks[i]+'.jpg')).write_bytes(data)
                if enc:enc.stdin.write(data)
    finally:
        if enc:enc.stdin.close();assert enc.wait()==0
    stats=p.evaluate("""({cues,seconds:qa.game.clock-originClock,errors:qa.look.native.errors,sound:qa.sounds.fault??null,hz:60})""")
    stats['shots']=reports
    print('cues',len(stats['cues']),'duration',stats['seconds'],'GPU errors',stats['errors'],'sound',stats['sound'],flush=True)
    (folder/'recording.json').write_text(json.dumps(stats,ensure_ascii=False,indent=1),encoding='utf8')
    assert not stats['errors'] and not stats['sound']
    assert all(any(t[0]==k for t in stats['cues']) for k in ('form','02','08','09','36','41','kill','out','insert'))
    assert abs(stats['seconds']-length/fps)<.01
if __name__=='__main__':
    with menu(file,(1280,720) if dry else (1600,900)) as p:
        ready(p);settle(p,20);drive(p)
    if not dry:
        subprocess.run(['node','qa/tps_mix.mjs',str(folder)],check=True,cwd=root)
        dest=out/('青岚_枪械光效02_实机.mp4' if release else '青岚_枪械光效02_先行.mp4')
        subprocess.run(['ffmpeg','-v','error','-y','-i',str(movie),'-i',str(folder/'fx.wav'),'-c:v','copy','-c:a','aac','-b:a','192k','-af','volume=-2.4dB','-shortest','-movflags','faststart',str(dest)],check=True)
        print(dest,dest.stat().st_size,flush=True)

