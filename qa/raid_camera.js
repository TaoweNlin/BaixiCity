// Review the live, unscripted squad at the pier. Only the recording camera
// is moved; transforms, fire, navigation, sensing and health are unmodified.
()=>{
 const orig=cam.clone()
 const setHUD=on=>{for(const id of ['hud','raidUi','shade'])document.getElementById(id).style.visibility=on?'':'hidden'}
 let k=0,tracked='',past=[],mode='',aimed=false
 const view=(who,ox,oz,y,lift,fov,track)=>{
   const actor=rr.people[who]||a
   const pos={x:actor.x+ox,y:actor.y+y,z:actor.z+oz}
   const look={x:actor.x+Math.max(-.45,Math.min(.45,actor.vx*.106)),y:actor.y+lift,z:actor.z}
   if(tracked!==track){past=[pos,look];tracked=track}
   else for(const [i,p] of [pos,look].entries())for(const key of ['x','y','z'])past[i][key]+=(p[key]-past[i][key])*(i?.693:.368)
   const [eye,target]=past
   cam.position.set(eye.x,eye.y,eye.z);cam.lookAt(target.x,target.y,target.z);cam.fov=fov
 }
 const stat=new Map(),summary=()=>[...stat.values()].map(q=>({...q,roles:[...q.roles],post:[...q.post]}))
 function step(n=2){
   for(let j=0;j<n;j++,k++){
     if(k===18)cmd('raid.cover')
     if(k===84||k===446||k===667)routeTest.ads(true)
     if(k===183||k===491||k===720)routeTest.ads(false)
     if(k===392)cmd('tps.shoulder')
     if(k===346)cmd('raid.heal')
     go(1,{side:k>242&&k<288?-.9:k>334&&k<378?.86:0})
     for(const m of rr.people){
       let entry=stat.get(m.id)
       if(!entry){entry={id:m.id,meters:0,travel:0,cross:0,steps:0,wrong:0,chain:0,longest:0,safe:0,shots:0,nosee:0,positions:[],post:new Set(),roles:new Set()};stat.set(m.id,entry)}
       if(!m.alive)continue
       entry.meters+=m.speed/60
       if(m.speed>.79){
        const actor=rr.rig.inspect(m)
        const vel=Math.atan2(m.vx,m.vz),face=actor.h.travel?.root??m.yaw
        const side=Math.abs(Math.atan2(Math.sin(vel-face),Math.cos(vel-face)))>.96
        entry.travel++
        if(m.gait==='strafe')entry.steps++
        if(side){entry.cross++;entry.chain++;entry.longest=Math.max(entry.longest,entry.chain)}else entry.chain=0
        if(side&&m.gait==='run'&&m.speed>2.07)entry.wrong++
       }else entry.chain=0
       if(m.firing){entry.shots++;if(!m.visible)entry.nosee++}
       if(m.crouch>.6||m.stance==='hide')entry.safe++
       if(m.post)entry.post.add(m.post.box.id)
       entry.roles.add(m.intent)
       if(k%10===0)entry.positions.push([k,m.x-696,m.z-102,m.gait,m.intent,m.speed,m.yaw,m.aim,m.stance,m.crouch,m.visible,m.dest?.x-696||0,m.dest?.z-102||0,rr.health.hp,rr.health.shield])
     }
   }
 }
 function draw(kind='lane'){
   if(kind==='play'){setHUD(true);go(0,{},true);return}
   setHUD(false)
   if(kind==='lane')view(2,-1.817,-3.61,1.17,.876,37.75,kind)
   if(kind==='rear')view(2,3.45,-2.21,1.22,.89,36.8,kind)
   if(kind==='aim')view(0,-3.24,-.88,1.58,1.15,38,kind)
   if(kind==='press')view(1,-1.53,-3.29,1.41,.915,40.1,kind)
   if(kind==='bird'){
    cam.position.set(704.18,15.32,88.8)
    cam.lookAt(709.75,.894,101.82);cam.fov=65
   }
   if(kind==='over'){
    cam.position.set(707.17,15.81,99.7)
    cam.lookAt(709.77,.627,101.73);cam.fov=73
   }
   if(kind==='guard')view(0,2.23,2.38,1.61,.923,43.92,kind)
   if(kind==='approach')view(2,-3.52,-1.56,1.07,.877,40,kind)
   cam.userData.blur=cam.userData.run=0;cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
   qa.look.draw(g.city,hero,a,g.clock)
 }
 function reset(){
   setHUD(true);k=0;stat.clear();past=[];tracked='';mode='';cam.position.copy(orig.position)
   cam.quaternion.copy(orig.quaternion);cam.fov=orig.fov;cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
 }
 window.cameraTest={step,draw,reset,summary}
}
