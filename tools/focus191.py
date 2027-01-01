"""Same-camera inspection of all four jobs. Keep the serialized, offline QA launcher."""
scenes=set(filter(None,os.environ.get('BXSHOTS','').split(',')))
def want(*keys):
 return not scenes or any(key in scenes for key in keys)
def run(code):
 return e('async()=>{'+code+'}')
def snap(name,ui=False):
 if want(name):shot(name,ui=ui,jpg=False)
def camera(name,cam,room=False,stamp=None):
 if not want(name):return
 v=e('async opt=>await still191(...opt)',[cam,room,stamp])
 assert not v['errors'],v
 show(v)
 snap(name)
run("""const j=qa.jobs,m=j.model,cc=m.campaign,host=m.depot.host,a=g.a
const play=async (id)=>{if(cc.run)cc.abandon();j.open('board',id);j.press('travel');await walk(16,{},4,4);qa.show()}
const step=async (t=8)=>{for(let i=0;i<t;i++){qa.advance(1,{},true);if(i%4===0)await n.device.queue.onSubmittedWorkDone()}}
const still191=async ([x,y,z,X,Y,Z,fov=52],room,time)=>{
  const world=room?host.current.world:g.city
  if(!room){
    const viewer={...a,x,y,z,yaw:Math.atan2(X-x,Z-z)}
    c.position.set(x,y,z);c.lookAt(X,Y,Z);c.fov=fov;c.updateProjectionMatrix();c.updateMatrixWorld()
    for(let i=0;i<124;i++){
       d.prepare(c,viewer,l)
       if(i%18===7)await new Promise(resolve=>setTimeout(resolve,18))
       if(i>3&&!d.cells.stats.queued&&!d.metro.status.queued)break
    }
  }
  g.hero.root.visible=false
  c.position.set(x,y,z);c.lookAt(X,Y,Z);c.fov=fov;c.updateProjectionMatrix();c.updateMatrixWorld()
  c.userData.updateStep=1/60;c.userData.lens=null;c.userData.blur=0;c.userData.scope=false
  n.frame.reset()
  for(let i=0;i<12;i++){
     l.draw(world,g.hero,a,time??(room?host.current.timer:g.clock))
     if(i%3===2)await n.device.queue.onSubmittedWorkDone()
  }
  const {draws,tris,textures,geometries}=qa.summary().draw
  return {cam:[x,y,z],draws,tris,geometries,textures,errors:n.errors.slice(-2)}
}
Object.assign(window,{j,m,cc,host,a,step,play,still191})""")
if want('book','store','case','dispatch','pick','heli','photo','lens','brief','photozone','delivery','paper','snap','camera','tripod','optic','strap','bookwide'):
 run("await play('parcel');await pose([462.37,-35.77,1.53,0,.058,3.24,18])")
 snap('store',True)
 run("g.use();await step(4)")
 snap('brief',True)
 run("j.press('agree');await step(11)")
 camera('book',[463.8,1.68,-36.77,464.433,1.184,-36.521,35])
 camera('bookwide',[463.18,1.64,-36.18,464.48,1.203,-36.55,41])
 run("g.hero.root.visible=true;g.use();qa.advance(76,{},true);await step(4)")
 snap('pick',True)
 run("qa.advance(70,{},false);await pose([850.2,36.37,.16,0,.08,3.3,9])")
 snap('delivery',True)
 camera('case',[851.86,.953,37.26,851.15,.417,38.65,35])
 camera('dispatch',[852.6,1.461,34.4,850.93,1.11,38.39,39])
 run("await play('frames');await walk(7)")
 snap('photozone',True)
 camera('tripod',[452.75,1.127,-34.875,451.238,.764,-35.979,50])
 camera('optic',[451.98,1.424,-35.579,451.26,1.193,-35.967,28])
 camera('strap',[450.392,1.558,-35.304,451.249,1.214,-35.973,32])
 camera('camera',[450.52,1.21,-39.66,451.6,.69,-37.11,45])
 run("g.hero.root.visible=true;g.use();for(let i=0;i<8;i++)qa.show()")
 snap('lens',True)
 if run('return qa.state.photo'):
    run('await m.sim.capture();qa.show();if(qa.state.photo)qa.command("photo");await step(7)')
    snap('snap',True)
if want('wind','windback','sprint','number','jet','gate','pass','bay','night-flight','takeoff','raceready','cruise'):
 run("await play('current');g.use();await step(12)")
 snap('raceready',True)
 run("qa.advance(172,{},false);await step(16);await walk(31,{fwd:1},3,3)")
 snap('sprint',True)
 run("""const g1=m.nav.targets.get('gate.1');window.g1=g1;window.atGate=(r,u,v,du=0,dv=0,F=56)=>{
  const {x,y,z,radius:R,normal:n}=g1
  return [x+R*(n.z*u-n.x*r),y+v*R,z+R*(-n.x*u-n.z*r),x+n.z*R*du,y+dv*R,z-n.x*R*du,F]
 }""")
 for name,args in [('gate',[2.975,.345,.104,0,0,54]),('wind',[2.84,-1.67,-.28,0,0,52]),('windback',[-3.17,.7,.03]),('number',[.791,.5,1.21,0,1.19,39]),('jet',[.97,.22,-.71,.947,-.774,45])]:
    if want(name):camera(name,run("return atGate(..."+json.dumps(args)+")"))
 run("g.hero.root.visible=true;await walk(82,{fwd:1},3,2);qa.show()")
 snap('pass',True)
 run("qa.advance(27,{fwd:1});await step(4)")
 snap('cruise',True)
 if want('night-flight'):
    run("l.switchTime(true);await step(10)")
    snap('night-flight',True)
    run("l.switchTime(false)")
if want('start','baydesk','hall','signA','a','b','c','shelf','sky','line','flycam','night','evening','gantry','hatch','gatehouse','scan1','scan2','scan3','check1','check2','check3','port','optics','apron','guide','overview','scan-head','scanner','a-close','dock','nightA','lift','finish','after','reverse','floor'):
 run("""if(cc.run)cc.abandon()
 if(!cc.isAvailable('relay')){
   cc.accept('parcel')
   cc.signal({type:'talk',target:'desk'});cc.signal({type:'handoff',target:'desk'});cc.signal({type:'handoff',target:'dispatch'})
 }
 await play('relay');await step(14)""")
 snap('gatehouse',True)
 if want('guide','apron','overview'):
    report('layout',run('return {a:[a.x,a.y,a.z],cam:c.position.toArray(),items:g.city.contacts.filter(v=>Math.abs(v.x-a.x)<15+v.w/2&&Math.abs(v.z-a.z)<9+v.d/2).slice(0,32).map(v=>[v.id,v.x,v.z,v.w,v.d,v.y,v.h,v.yaw])}'))
 camera('overview',[678.8,3.4,29.7,684,2.2,20,55])
 camera('apron',[683.9,1.6,27.2,684,1.8,20,61])
 if want('apron','overview'):run('g.hero.root.visible=true;await step(6)')
 run("await m.depot.enter();await step(19)")
 assert run("return g.inScene")
 snap('start',True)
 snap('baydesk')
 shots={'hall':[0,1.72,-12.5,0,3.16,6.445,63],
  'scan-head':[-6.514,.747,-2.675,-8.721,.426,-1.272,32],
  'optics':[4.182,2.317,4.711,5.513,2.01,6.786,44],
  'a':[4.263,1.466,-8.71,7.198,1.377,-5.268,42],
  'b':[-4.19,1.77,-7.06,-7.24,1.547,-4.31,50],
  'c':[2.03,1.363,3.36,5.537,1.54,6.52,43],
  'a-close':[6.34,1.698,-6.895,7.205,1.263,-5.794,39],
  'sky':[4,3.77,-8.516,-9.15,5.284,4.71,59],
  'gantry':[-3.141,4.26,-9.91,1.57,7.03,-1.561,51],
  'hatch':[-2.336,2.074,3.567,.124,3.121,11.742,54],
  'line':[-5.43,1.06,-3.65,3.79,.602,.03,57],
  'shelf':[4.346,1.463,-.12,9.171,1.45,3.3,57],
  'floor':[-.2,.772,-8.38,-2.1,.41,-5.34,62],
  'reverse':[-1.21,2.17,9.25,.85,2.34,-7.583,70]}
 for k,v in shots.items():camera(k,v,True)
 if want('evening','night','nightA'):
    run("l.switchTime(2)")
    camera('evening',shots['hall'],True)
    run("l.switchTime(true)")
    camera('night',shots['hall'],True)
    camera('nightA',shots['a'],True)
    run("l.switchTime(false)")
 if want('scanner','after','lift','dock','finish','scan1','scan2','scan3','check1','check2','check3','port'):
    for index in range(3):
       run("""const target=host.current.order[host.current.progress]
         Object.assign(a,{x:target.x,y:0,z:target.z-1.5,vx:0,vy:0,vz:0,yaw:0})
         g.camera.view.yaw=0;g.camera.view.pitch=.12;g.hero.root.visible=true
         await step(13);g.use();await step(27)""")
       snap('scan'+str(index+1),True)
       if not index:snap('scanner',True)
       run('await step(16)')
       snap('check'+str(index+1),True)
       if not index:snap('after',True)
    assert run('return cc.stage.id==="dispatch"')
    run('await step(27)')
    camera('lift',shots['hatch'],True)
    run('await step(53)')
    camera('port',[.261,1.635,10.9,-.29,2.486,20.991,51],True)
    camera('dock',[0,1.934,4,0,1.717,13.11,56],True)
    run('Object.assign(a,{x:0,z:9.64,y:0,vy:0,yaw:0});g.camera.view.yaw=0;await walk(90,{fwd:1,sprint:true},5,2);await step(5)')
    snap('finish',True)
report('end',run("return {status:cc.status,room:g.inScene,errors:n.errors,quality:l.quality}"))
