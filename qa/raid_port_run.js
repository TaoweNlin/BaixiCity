// Development-only driver. Reads the live playfield, sends movement axes,
// pointer deltas and normal input edges to the shipped game. No game writes.
lane=>{
 const R=routeTest,{ads,aim,fire,reticle}=R
 const dir=(u,p)=>Math.atan2(p.x-u.x,p.z-u.z)
 const angle=t=>Math.atan2(Math.sin(t),Math.cos(t))
 const dist=(u,p)=>Math.hypot(u.x-p.x,u.z-p.z)
 const P=(s,r)=>({x:696+s,y:.32,z:102+r}),deg=Math.PI/2
 const now=()=>rd.now
 const motion=()=>st.traversal?.kind
 const obj=name=>rr.quay.solids.find(b=>b.id==='quay.'+name)
 const slot=j=>rr.people.find(m=>m.alive&&m.id==='u0w0n'+j)
 const clear=p=>!rr.arena.segment(eq.lens.eye,p,.006,.02)
 const key=id=>cmd('raid.'+id)
 const quiet=()=>{fire(false);ads(false)}
 const events=[],samples=[],sound=[],times={}
 let beat='approach',began=0,lock='',lookAt=0,until=0,blockAt=0,pressed=-10,stamp=0,lastHit=0
 let k=0,num=0,drive=[],repath=0,lastGoal='',lastSpace=-1
 let snapCover='',lastSlide='',health=195,clocked='',startingShot=0,swapped=false
 const note=(tag,data)=>events.push([+now().toFixed(3),tag,data])
 function select(name){
   quiet();beat=name;began=now();drive=[];lock='';blockAt=until=0
   times[name]=now();note('beat',name);startingShot=st.stamp
 }
 const elapsed=()=>now()-began
 function free(){
   if(!st.cover)return true
   if(st.cover.mode==='post')key('cover')
   return false
 }
 function weapon(n){
   if(st.id===rd.weapons[n-1]&&st.swap<0&&!st.loading)return true
   quiet()
   if(!st.loading&&st.swap<0&&!motion()){
     cmd('tps.'+n);note('swap',rd.weapons[n-1])
   }
   return false
 }
 function walk(p,sprint=true,speed=1,yaw=null,tilt=.084,rate=.077){
   const course=dir(a,p),bearing=yaw??course
   aim(bearing,tilt,rate)
   const diff=angle(v.yaw-course)
   const magnitude=speed*Math.min(1,.52+dist(a,p)*.67)
   return {fwd:magnitude*Math.cos(diff),side:magnitude*Math.sin(diff),sprint:!!(sprint&&Math.abs(diff)<.39)}
 }
 function route(p,id,fast=true){
   if(!drive.length||now()>repath||id!==lastGoal||lastSpace!==rr.arena.revision){
     drive=rr.squad.route(a,p);lastGoal=id;lastSpace=rr.arena.revision;repath=now()+.81
   }
   while(drive.length&&dist(a,drive[0])<.37)drive.shift()
   const next=drive[0]||p
   return walk(next,fast&&dist(a,next)>.88,dist(a,next)<.59?.78:1)
 }
 function target(m,part='chest'){
   if(!m?.alive||!m.head)return null
   const cell=m.kit?.[part]
   const p=cell&&!cell.broken?cell.point:m[part]||m.chest
   const target=p.clone();target.x+=m.vx*.027;target.z+=m.vz*.027
   target.y+=part==='head'?.014:part==='chest'?.033:0
   if(!clear(target)){
     if(!clear(m.head))return null
     return m.head
   }
   return target
 }
 function ready(){
   return !st.traversal?.lock&&!st.loading&&st.swap<0&&st.reload<0&&st.draw>.97
 }
 function shoot(m,part='chest',max=.053){
    const p=target(m,part)
    if(!p||!ready()){quiet();return false}
    if(lock!==m.id){fire(false);lock=m.id;lookAt=now();num=0;until=0;blockAt=0}
    if(now()<until){quiet();return true}
    if(num>=(st.id==='02'?6:st.id==='09'?4:3)&&m.hp>0){
      if(st.cover&&m.hp>36){quiet();until=now()+.35;num=0;return true}
      num=0
    }
    ads(true);reticle(p,max)
    const align=st.aim>(st.weapon.scope?.898:.72)&&!st.blocked&&(!st.cover||st.cover.ready&&st.cover.peek>.915)
    const ray=align?eq.trace.resolve():null
    const hit=ray?.hit?.actor
    const on=!!hit&&now()-lookAt>.123
    const engage=on&&(hit===m||now()-lookAt>.41)&&(!st.weapon.scope||st.scope&&st.aim>.96&&now()-lookAt>.624)
    if(st.weapon.auto)fire(!!(engage||st.held&&align&&now()-pressed<.043))
    else if(engage&&!st.held&&now()-pressed>(st.weapon.burst?.447:st.weapon.rate+.036)){
      fire(true);pressed=now()
    }else fire(false)
    if(engage||now()-lookAt<.482)blockAt=0
    else if(!blockAt)blockAt=now()
    if(blockAt&&now()-blockAt>.538){quiet();lock='';blockAt=0;return false}
    return true
 }
 function priorities(preferred=''){
    const list=[]
    for(const m of rr.people){
      if(!m.alive)continue
      const gap=dist(a,m),arc=Math.abs(angle(v.yaw-dir(eq.lens.eye,m)))
      const behind=st.cover&&Math.abs(angle(st.cover.yaw-dir(a,m)))>.963
      const open=!behind&&!!target(m)
      const cost=(open?0:110)+gap*.434+arc*3.85+(m.id===lock?-4.6:0)+
        (m.role===preferred?-3:0)+(m.action==='suppress'?-1.45:0)
      list.push({m,gap,arc,open,cost})
    }
    return list.sort((l,r)=>l.cost-r.cost)[0]
 }
 function burstFuel(){
    const fuel=obj('fuel.0')
    if(fuel.active&&!fuel.fuse&&elapsed()<2.75){
      ads(true);reticle({x:fuel.x,y:fuel.y+.585,z:fuel.z},.037)
      const ray=!st.blocked&&st.aim>.844&&eq.trace.resolve()
      fire(!!(ray?.body===fuel&&st.cover?.peek>.935))
    }else if(elapsed()<.93)fire(false)
    else select('center-pressure')
    return {}
 }
 function center(){
   const b=beat,t=elapsed(),post=st.cover
   if(b==='approach'){
     aim(deg,.05,.034)
     if(t<.713)return {}
     if(!post&&a.x>699.97&&a.speed>3.6)key('cover')
     if(post)select('center-slide')
     return {fwd:1,sprint:true}
   }
   if(b==='center-slide'){
     if(post?.mode==='post'&&t>.826||t>1.78)select('ignite')
     return {}
   }
   if(b==='ignite')return burstFuel()
   if(b==='center-pressure'){
     const m=slot(0)
     if(m&&t<3.88&&shoot(m,m.kit?.feed?.broken?'chest':'feed'))return {}
     select('crossfire');return {}
   }
   if(b==='crossfire'){
     const flank=slot(1)
     if(flank&&t<4.95&&shoot(flank))return {}
     select('advance');return {}
   }
   if(b==='advance'){
     const p=P(15.52,-2.79)
     if(post?.box?.id==='quay.a.pallet'&&post.mode==='post'||t>3.56){select('center-finish');return {}}
     if(post&&post.mode==='post'){
       aim(dir(a,p),.092,.048)
       if(rr.cover.offer?.kind==='rush'&&rr.cover.offer.end.box.id==='quay.a.pallet'&&t>.215){
          key('use');return {}
       }
       if(t>.86)free()
       return {}
     }
     if(post)return {}
     if(dist(a,p)<1.03){key('cover');return {}}
     return route(p,'pallet')
   }
   if(b==='center-finish'){
     if(t<.47&&!weapon(2))return {}
     const m=priorities()
     if(t<4&&m?.open&&shoot(m.m))return {}
     select('resupply');return {}
   }
   if(b==='resupply'){
      const p=rr.quay.markers.apron.supply
      if(!rd.apronSupply||dist(a,p)<.45||t>3.45){select('engage');return {}}
      if(!free())return {}
      return route(p,'green')
   }
 }
 function panel(left){
   const r=left?-8.04:6.97,p=P(left?7.68:6.37,r)
   if(beat==='approach'){
      const z=left?-6.93:5.78
      const bend=P(4.84,z)
      if(Math.abs(a.z-bend.z)<.54||elapsed()>2.37){select('station');return {}}
      return walk(bend,true,1,null,.097,.068)
   }
   if(beat==='station'){
     const d=dist(a,p)
     if(rd.station||elapsed()>1.96){
       if(!left&&rd.station)key('cover')
       select('use-panel');return {}
     }
     return walk(p,false,1,d<1.66?deg:null,.079)
   }
   if(beat==='use-panel'){
     aim(deg,.076,.055)
     if((!st.cover||st.cover.mode==='post')&&rd.station&&elapsed()>.348){
       note('switch',rd.station);key('use')
       select(left?'cold-store':'crane');return {}
     }
     if(elapsed()>1.66)select(left?'cold-store':'crane')
     return {}
   }
 }
 function left(){
   const p=panel(true)
   if(p)return p
   const t=elapsed(),post=st.cover
   if(beat==='cold-store'){
     aim(deg,.096,.057)
     if(post?.mode==='post'||t>2.05){select('corner');return {}}
     if(!post&&t>.31)key('cover')
     return {}
   }
   if(beat==='corner'){
     if(!post||post.edge<.444||t>.95){select('snipe');return {}}
     return {side:-1}
   }
   if(beat==='snipe'){
     if(!post||st.stamp>startingShot||t>5.48){
        if(swapped)cmd('tps.shoulderUp')
        select('release');return {}
     }
     if(post.cross||post.auto){
        ads(true)
        if(post.auto&&swapped){cmd('tps.shoulderUp');swapped=false}
        return {}
     }
     const inside=post.side>0
     const chosen=inside?priorities()?.m:slot(2)
     const visible=chosen&&target(chosen,'head')&&Math.abs(angle(post.yaw-dir(a,chosen)))<.82
     if(visible&&shoot(chosen,'head',.045))return {}
     ads(true);fire(false)
     aim(deg+(inside?-.305:.108),.043,.039)
     if(!inside&&!swapped&&t>.34){cmd('tps.shoulderDown');swapped=true;note('cross',1)}
     return {}
   }
   if(beat==='release'){
     if(!free())return {}
     if(!weapon(2))return {}
     select('cold-lane');return {}
   }
   if(beat==='cold-lane'){
      const p=P(17.1,-11.22)
      if(dist(a,p)<.67||t>3.93){select('intercept');return {}}
      return route(p,'left')
   }
   if(beat==='intercept'){
      const next=priorities('flanker')
      if(next?.open&&t<5.76&&shoot(next.m))return {}
      if(!next&&rd.extraAt&&t<3.88){aim(deg,.052);return {}}
      select('engage');return {}
   }
 }
 function right(){
   const p=panel(false)
   if(p)return p
   const t=elapsed(),post=st.cover
   if(beat==='crane'){
     if(t<.18)return {}
     if(!free())return {}
     const inner=P(6.21,9.41)
     if(a.z>111.04||t>1.87){select('gantry');return {}}
     return walk(inner,false,1,1.26,.09)
   }
   if(beat==='gantry'){
     if(a.x>707.95&&rr.traversal.available){
       key('vault');select('vault');return {fwd:1,sprint:true}
     }
     if(t>3.56){select('vault');return {}}
     const point=a.x<706.66?P(11.23,9.33):P(12.93,8.235)
     return walk(point,true,1,a.x>707.43?deg:null,.108)
   }
   if(beat==='vault'){
     aim(deg,.137,.045)
     if(t>.23&&!motion()){select('breach');return {}}
     return {fwd:.85}
   }
   if(beat==='breach'){
     if(a.x>713.59||t>1.45){
       select('evasion');key('evade');return {side:.96,fwd:.53}
     }
     const p=P(20.75,7.17)
     return walk(p,true,1,null,.086)
   }
   if(beat==='evasion'){
     aim(2.444,.092,.035)
     if(!motion()&&t>.19)select('pistol')
     return {}
   }
   if(beat==='pistol'){
     const next=priorities('flanker')
     if(t<1.04&&!weapon(3))return {}
     if(next?.open&&t<4.25&&shoot(next.m))return {}
     select('sweep');return {}
   }
   if(beat==='sweep'){
     if(!weapon(1))return {}
     select('engage')
     return {}
   }
 }
 function decision(){
    const h=rr.health
    if(h.hp<84&&h.meds>0&&!h.heal&&!motion())key('heal')
    if(rd.goal){
       if(beat!=='gate')select('gate')
       if(!free())return {}
       const exit=P(40.15,-3.5)
       if(!rr.quay.solids.find(o=>o.id==='quay.g0')?.active)return route(exit,'gate')
       return route(P(36,-3.5),'door')
    }
    if(beat!=='engage'){
      const q=lane==='left'?left():lane==='right'?right():center()
      if(q)return q
    }
    const choice=priorities()
    if(!choice){
       quiet()
       if(!free())return {}
       if(st.mags[st.id].loaded<st.weapon.clip*.41&&ready())cmd('tps.reload')
       return route(P(27.6,-5.11),'hold')
    }
    const {m,gap,open}=choice
    const part=m.role==='support'&&!m.kit?.feed?.broken?'feed':gap>17&&lane==='left'?'head':'chest'
    if(gap<1.79&&ready()&&!motion()&&!st.cover){
       quiet();aim(dir(a,m),.128,.086)
       return {side:.51,fwd:-.96}
    }
    if(open&&shoot(m,part))return {}
    quiet()
    if(!free()||!ready())return {}
    if(gap<2.4){
       aim(dir(a,m),.124,.071)
       return {side:1,fwd:-.82}
    }
    return route(m,m.id,gap>9)
 }
 function summary(){
   const fix=n=>Math.round(n*100)/100
   const status=m=>[m.id,m.role,m.action,m.hp,m.armor,fix(m.x-696),fix(m.z-102)]
   return {tick:k,t:fix(now()),beat,mode:rd.mode,stage:rr.game.stage?.id,weapon:st.id,aim:fix(st.aim),
     where:[fix(a.x-696),fix(a.z-102)],view:[fix(v.yaw),fix(v.pitch)],hp:rr.health.hp,shield:rr.health.shield,
     post:st.cover?.box.id,phase:st.cover?.mode,motion:motion(),ready:st.trigger.phase,reason:st.trigger.reason,
     call:rr.squad.network.call?.phase,arrival:rd.arrival,counter:rd.dead,action:rd.station,
     hostiles:rr.people.filter(m=>m.alive).map(status),stats:{...st.stats},metrics:{...rr.game.run?.metrics}}
 }
 function frame(){
    if(!rr.playing||rd.zone!==0||st.loading)return false
    const order=decision()||{}
    const prev=rr.game.stage.id,before=rd.apronSupply
    go(1,order,false);k++
    const record=(name,value)=>{if(value!==undefined&&value!==null&&value!=='')note(name,value)}
    if(prev!==rr.game.stage.id)note('stage',rr.game.stage.id)
    if(before&&!rd.apronSupply)note('supply',true)
    const c=st.cover?.mode==='post'?st.cover.box.id:''
    if(c!==snapCover){record('cover',c);snapCover=c}
    if(motion()!==lastSlide){record('movement',motion());lastSlide=motion()}
    const call=rr.squad.network.call?.phase
    if(clocked!==call){record('radio',call);clocked=call}
    if(st.stamp!==stamp){
      stamp=st.stamp;num++;pressed=now()
      const d=st.detail
      note('round',[st.id,d?.part,d?.module,d?.damage,d?.confirm,d?.where])
    }
    const h=rr.health.last
    if(h&&h.id!==lastHit){
      lastHit=h.id
      if(h.moduleBroken)note('break',[h.target,h.moduleName])
      if(h.destroyed)note('kill',[h.target,h.part,h.name])
    }
    if(rr.health.hp+rr.health.shield<health-.01)note('hit',[rr.health.hp,rr.health.shield])
    health=rr.health.hp+rr.health.shield
    if(k%30===0||!rr.playing||rd.zone) samples.push(summary())
    return true
 }
 rr.onCue=e=>sound.push([rd.now,e]);st.onCue=e=>sound.push([rd.now,e])
 window.playTest={events,sound,samples,times,summary,frame,get tick(){return k}}
 select('approach')
}
