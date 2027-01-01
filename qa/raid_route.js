// Play the shipped level through the same walking, camera and fire inputs.
// Never set a transform, clear a unit, write mission counters, or skip a door.
()=>{
 const abs=Math.abs,dist=(x,y)=>Math.hypot(x.x-y.x,x.z-y.z)
 const norm=q=>Math.atan2(Math.sin(q),Math.cos(q))
 const cap=(a,m)=>Math.max(-m,Math.min(m,a))
 const dirTo=(u,p)=>Math.atan2(p.x-u.x,p.z-u.z)
 const hist=[],catalog=new Set(),clips=[],onDeck=new Set()
 const fire=b=>{if(!!st.held!==b)cmd('tps.'+(b?'fireDown':'fireUp'))}
 const ads=b=>{if(!!st.sighted!==b)cmd('tps.'+(b?'aimDown':'aimUp'))}
 const log=(kind,t)=>hist.push([+rd.now.toFixed(3),kind,t])
 const touch=v=>{if(catalog.has(v))return false;catalog.add(v);return true}
 let route=[],lastPath=0,lastRev=-1,tar='',guard=null,free=0,rate=0
 let lastKill='',lastHit=-20,round=-1,shotAt=0,count=0,target=null
 let show=false,beat='entry',beatAt=0,aimedAt=0,triedAt=0,opened=0,settle=0,focus=''
 const theatre=(on=true)=>{show=!!on;return show}
 const change=name=>{beat=name;beatAt=rd.now;focus='';triedAt=0;log('beat',name)}
 const aim=(yaw,pitch,max=.124)=>{
   const delta=norm(yaw-v.yaw),dy=pitch-v.pitch
   const scalar=.82+((st.weapon.scope?.164:.5)-.82)*st.aim
   g.camera.read(1/60,{dx:-cap(delta,max)/scalar,dy:cap(dy,max)/scalar,dz:0,manual:true},a,false)
 }
 const reticle=(p,turn=.124)=>{
   const {eye,axis}=eq.lens
   const y=norm(v.yaw-Math.atan2(axis.x,axis.z))
   const t=dirTo(eye,p)
   const pitch=Math.atan2(eye.y-p.y,dist(eye,p))
   aim(t+y,pitch+v.pitch+Math.asin(axis.y),turn)
 }
 function advanceTo(p,key,sprint=true){
   if(!route.length||rd.now>lastPath||tar!==key||rr.arena.revision!==lastRev){
     route=rr.squad.route(a,p)
     tar=key;lastPath=rd.now+1.08;lastRev=rr.arena.revision
   }
   while(route.length&&dist(a,route[0])<.28)route.shift()
   const goal=route[0]||p,yaw=dirTo(a,goal)
   aim(yaw,.104,.169)
   const diff=norm(v.yaw-yaw)
   const speed=dist(a,goal)<.75?.59:abs(diff)>1?.32:1
   return {fwd:speed*Math.cos(diff),side:speed*Math.sin(diff),sprint:sprint&&abs(diff)<.19&&dist(a,goal)>1.01}
 }
 function best(){
   let result=null,score=1e4
   for(const m of rr.people){
     if(!m.alive)continue
     const d=dist(a,m)
     let r=m.head.clone()
     r.x+=m.vx*.032;r.z+=m.vz*.032
     r.y+=.017
     const check=rr.arena.segment(eq.lens.eye,r,.012)
     const bad=check||st.cover&&abs(norm(st.cover.yaw-dirTo(a,r)))>.858
     const cost=(bad?140:0)+d*.31+abs(norm(v.yaw-dirTo(a,r)))*1.9+(m.id===guard?-3:0)+(m.boss?3:0)-(m.visible?1.4:0)
     if(cost<score){score=cost;result={m,r,bad,d}}
   }
   return result
 }
 // Optional recorded walkthrough. This controls the same button edges,
 // yaw and movement as the ordinary checkpoint replay. No state writes,
 // automatic shots, scripted impacts or changes to live opponent timing.
 const quiet=()=>{fire(false);ads(false)}
 const unhook=()=>{
   if(!st.cover)return false
   if(st.cover.mode==='post')cmd('raid.cover')
   return true
 }
 function shiftCover(id,p){
   const q=st.cover
   quiet()
   if(q?.box.id===id&&q.mode==='post')return null
   if(q?.mode==='rush'||q?.mode==='corner'||q?.mode==='attach'||q?.mode==='release')return {}
   if(!triedAt)triedAt=rd.now
   if(q&&rd.now-triedAt<1.38){
     aim(dirTo(a,p),.059,.069)
     const next=rr.cover.offer
     if(next?.kind==='rush'&&next.end.box.id===id){
       cmd('raid.use')
       if(st.cover?.mode==='rush')log('rush',id)
     }
     return {}
   }
   if(unhook())return {}
   if(dist(a,p)>.79)return advanceTo(p,id)
   aim(Math.PI/2,.063,.074)
   if(abs(norm(v.yaw-Math.PI/2))<.18&&rr.cover.near?.box.id===id)cmd('raid.cover')
   if(rd.now-triedAt>5.35)return null
   return {}
 }
 function objectFire(b){
   if(!b?.active||b.fuse||rd.now-beatAt>2.36)return false
   if(st.swap>=0||st.reload>=0){quiet();return true}
   ads(true)
   reticle({x:b.x,y:b.y+.612,z:b.z},.064)
   const ray=st.aim>.78&&!st.blocked&&eq.trace.resolve()
   fire(!!(ray&&!ray.blocked&&ray.body===b&&(!st.cover||st.cover.peek>.92)))
   return true
 }
 function burstAt(m){
   if(!m?.alive)return null
   const n=rd.now
   const high=m.head.clone(),p=m.chest.clone()
   p.y+=.041;p.x+=m.vx*.037;p.z+=m.vz*.037
   const pick=rr.arena.segment(eq.lens.eye,p,.01)?high:p
   if(rr.arena.segment(eq.lens.eye,pick,.012))return null
   if(st.cover&&abs(norm(st.cover.yaw-dirTo(a,pick)))>.84){
     quiet();unhook();return {}
   }
   if(m.id!==focus){focus=m.id;opened=st.stats.shots;aimedAt=n}
   if(st.stats.shots-opened>=3){
     quiet();opened=st.stats.shots;settle=n+(st.cover?.65:.29);aimedAt=settle
   }
   if(n<settle||st.reload>=0||st.swap>=0||st.loading){quiet();return {}}
   ads(true);reticle(pick,.071)
   const ray=st.aim>.76&&!st.blocked&&eq.trace.resolve()
   const on=ray?.hit?.actor===m&&(!st.cover||st.cover.peek>.93)&&n-aimedAt>.17
   if(st.weapon.auto)fire(!!on)
   else if(on&&!st.held&&n-rate>st.weapon.rate+.062){fire(true);rate=n}
   else fire(false)
   if(n-aimedAt>2.13){quiet();return null}
   return {}
 }
 function apron(t){
   const n=rd.now
   const pallet={x:711.5,z:99.21},relay=rr.quay.markers.apron.supply
   const flank=rr.people.find(m=>m.alive&&m.tactic==='left')
   const find=id=>rr.quay.solids.find(b=>b.id===id)
   if(!show){
     if(beat==='entry'&&rd.dead>=2&&a.x<pallet.x-1.44)change('transfer')
     if(beat==='transfer'){
       const move=shiftCover('quay.a.pallet',pallet)
       if(move&&n-beatAt<5.86)return move
       change('overwatch')
     }
     return null
   }
   if(n>31&&!rd.goal)return null
   if(beat==='entry'){
     if(n<1.97){quiet();return {}}
     change('point')
   }
   if(beat==='point'){
     if(!rd.dead&&n-beatAt<3.23){
       const shot=burstAt(t?.m)
       if(shot)return shot
       quiet();return {}
     }
     quiet();change('fuel')
   }
   if(beat==='fuel'){
     if(objectFire(find('quay.fuel.0')))return {}
     quiet();change('flank')
   }
   if(beat==='flank'){
     if(flank&&n-beatAt<4.2){
       if(unhook())return {}
       if(dist(a,flank)<14&&st.id==='02'&&st.swap<0&&n-beatAt<1.2)cmd('tps.3')
       const shot=burstAt(flank)
       if(shot)return shot
       quiet();aim(dirTo(a,flank),.06,.069);return {}
     }
     quiet();change('return')
   }
   if(beat==='return'){
     if(st.id!=='02'&&st.swap<0&&n-beatAt<1.2)cmd('tps.1')
     if(!st.cover&&n-beatAt<1.38){
       aim(Math.PI/2,.058,.074)
       if(abs(norm(v.yaw-Math.PI/2))<.18)cmd('raid.cover')
       return {}
     }
     if(st.cover&&st.cover.mode!=='post')return {}
     change('transfer')
   }
   if(beat==='transfer'){
     const move=shiftCover('quay.a.pallet',pallet)
     if(move&&n-beatAt<5.86)return move
     change('overwatch')
   }
   if(beat==='overwatch'){
     if(t&&n-beatAt<4.34&&rd.dead<4){
       const shot=burstAt(t.m)
       if(shot)return shot
     }
     quiet();change('relay')
   }
   if(beat==='relay'){
     const move=shiftCover('quay.a.relay',relay)
     if(move&&n-beatAt<5.86)return move
     change('clear')
   }
   if(beat==='clear'){
     if(t&&!rd.goal){
       const shot=burstAt(t.m)
       if(shot)return shot
       quiet()
       if(unhook())return {}
       return advanceTo(t.m,t.m.id,false)
     }
     if(!rd.goal){quiet();return {}}
     quiet();change('gate')
   }
   if(beat==='gate'){
     if(n-beatAt<.48){aim(Math.PI/2,.07,.047);return {}}
     if(unhook())return {}
     if(st.mags[st.id].loaded<st.weapon.clip*.78&&st.reload<0)cmd('tps.reload')
     const walk=advanceTo({x:rd.goal.x+2.4,z:rd.goal.z},'carry',n>28)
     if(n<27){walk.fwd*=.69;walk.side*=.69}
     return walk
   }
   return null
 }
 function arrive(){
   fire(false);ads(false)
   if(st.cover){
    if(!free){cmd('raid.cover');free=1}
    return {}
   }
   free=0
   const goal=rd.goal,id=rr.game.stage.id
   if(rd.interact){
    if(!rr.reading)cmd('raid.use')
    return {}
   }
   if(!goal)return {}
   const p=id==='carry'||id==='advance'?{x:goal.x+2.4,z:goal.z}:goal
   if(st.mags[st.id].loaded<st.weapon.clip*.67&&st.reload<0)cmd('tps.reload')
   return advanceTo(p,id)
 }
 function act(){
   const hp=rr.health,n=rd.now
   if(hp.hp<=69&&hp.meds>0&&!hp.heal)cmd('raid.heal')
   if(rd.goal&&(!show||rd.zone!==0))return arrive()
   const z=rd.zone,chapter=rr.game.stage?.id
   if(!onDeck.has(z)&&n-rd.entered<1.78&&n-rd.entered>.23&&rr.cover.near?.low){
     onDeck.add(z)
     if(!st.cover)cmd('raid.cover')
   }
   const t=best()
   target=t?.m||null
   if(z===0){
     const choice=apron(t)
     if(choice)return choice
   }
   if(!t){fire(false);ads(false);return {}}
   if(t.m.id!==guard){guard=t.m.id;shotAt=n}
   if(st.cover&&st.cover.weight<.95&&n-rd.entered<1.68)return {}
   const warning=rd.boss?.charging&&rd.boss.attack==='mortar'||rr.fields.warnings.length>0
   if(warning&&st.cover&&rr.cover.held?.weight===1){fire(false);ads(false);cmd('raid.cover');return {}}
   if(warning&&!st.cover){
     const p=rd.boss.marked
     if(dist(a,p)<4.36){
       fire(false);ads(false)
       return advanceTo({x:a.x+4.95,z:p.z+(a.z>105?-3:3)},'dodge')
     }
   }
   if(t.bad||n-shotAt>4.7&&st.blocked){
     fire(false);ads(false)
     if(st.cover){
       if(!free){free=1;cmd('raid.cover')}
       return {}
     }
     free=0
     if(!rd.extraAt)return advanceTo(t.m,guard,false)
     return {}
   }
   if(st.reload>=0||st.swap>=0||st.loading){fire(false);ads(false);return {}}
   free=0
   ads(true)
   reticle(t.r)
   const preview=st.aim>.72&&!st.blocked?eq.trace.resolve():null
   const shootable=!!(preview?.hit?.actor&&(!st.cover||st.cover.peek>.94))
   if(shootable&&st.mags[st.id].loaded>0){
     if(st.weapon.auto)fire(true)
     else if(!st.held&&n-rate>st.weapon.rate+.035){fire(true);rate=n}
     else if(st.held)fire(false)
   }else fire(false)
   if(st.blocked&&n-shotAt>1.2&&!st.cover)return {side:n%2>1?1:-1}
   return {}
 }
 function frame(){
  if(!rr.playing||st.loading)return
  const prev=rr.game.stage.id
  const charge=rd.apronSupply,fuel=rr.game.run?.metrics.barrels
  const input=act()
  go(1,input)
  if(st.cover?.mode==='post'&&touch('post-'+st.cover.box.id))log('cover',st.cover.box.id)
  if(charge&&!rd.apronSupply)log('supply',rr.health.shield)
  if(rr.game.run?.metrics.barrels>(fuel||0))log('barrel',rr.game.run.metrics.barrels)
  if(st.stats.shots>count){count=st.stats.shots;log('shot',[st.id,st.detail?.damage,rr.health.last?.part,st.detail?.where])}
  if(rr.health.last?.id!==round&&rr.health.last){
    round=rr.health.last.id
    const k=rr.health.last
    lastHit=rd.now
    if(k.destroyed){log('down',[k.target,k.name]);lastKill=k.target;shotAt=rd.now}
  }
  if(prev!==rr.game.stage?.id){log('stage',[prev,rr.game.stage?.id]);route=[]}
  if(rd.boss?.charging&&touch('atk'+rd.boss.volley))log('special',[rd.boss.attack,rd.boss.phase])
 }
 function info(){
   const m=target
   const d=m&&{id:m.id,hp:m.hp,see:m.visible,pos:[m.x,m.z],dist:dist(a,m),head:m.head}
   return {stage:rr.game.stage?.id,mode:rd.mode,t:rd.now,z:rd.zone,theatre:show,beat,spot:[a.x,a.z],health:[rr.health.hp,rr.health.shield],cover:st.cover?.box.id,
    kills:rr.game.run?.metrics.kills,held:st.held,aim:st.aim,shots:count,lastHit:rr.health.last?.id,charge:rd.boss?.charging,
    prep:st.loading,block:st.blocked,m:m&&d,eyes:eq.lens.eye,route:route[0],yaw:v.yaw,pitch:v.pitch,near:rr.cover.near?.box.id}
 }
 function run(n=200,stills=true){
   let picture=''
   for(let j=0;j<n&&rr.playing&&!st.loading;j++){
     frame()
     if(!stills)continue
     const z=rd.zone
     if(rd.now-lastHit<.028&&touch('hit'+z)){picture='hit'+z;break}
     if(rd.goal&&touch('task'+rr.game.stage?.id)){picture='task'+rr.game.stage?.id;break}
     if(rd.boss?.charging&&rd.boss.charge>.46&&touch('attack'+rd.boss.attack)){picture=rd.boss.attack;break}
     if(rd.boss&&rd.boss.hp<1120&&rd.boss.alive&&st.aim>.94&&touch('leader')){picture='leader';break}
     if(lastKill&&rd.now-lastHit>.256&&rd.now-lastHit<.29&&touch('rag'+z)){picture='fall'+z;break}
   }
   return {picture,...info()}
 }
 window.routeTest={fire,ads,aim,reticle,advanceTo,hist,clips,info,act,frame,run,theatre}
 st.onCue=(id,t)=>clips.push([rd.now,id,t])
 rr.onCue=(e,t)=>clips.push([rd.now,e,t])
}
