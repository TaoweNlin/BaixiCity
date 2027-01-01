import {writeText} from '../../client/locale/index.js'
import {cornerLimits} from '../../client/sidewalk.js'
import {streetPlan} from '../../client/paths.js'
// A repeatable photo stop in the standalone city. These two people use
// the city's real scene, interaction and LOD paths, even during the photo.
const x=-458.8,z=70.81
export function insertCast(add,world){
 for(const [castId,dx,turn,seed] of [['xiaotang',-.765,.087,7],['yuchuan',.786,-.113,0]]){
   const n=add([[x+dx,z-.038,0,turn]],'commuter','day',seed,0,true)
   const s=Math.sign(dx),first=n.route[0]
   const stations=[first,[x+dx,z+2.64],[x+3.52*s,z+3.62],[x+7.22*s,z+3.67],
      [x+9.6*s,z+2.33],[x+9.4*s,z-.16],[x+3.8*s,z-1.32],[x+1.39*s,z-.88]]
   const {route}=streetPlan(stations,world)
   const bends=cornerLimits(route,n.cap,n.seed)
   n.arrive=()=>{
      Object.assign(n,{castId,layer:0,fixed:true,route:[first],bends:[],x:first[0],z:first[1],y:0,yaw:turn,
         vx:0,vz:0,speed:0,turn:0,wave:0,phase:0,corner:0,rest:0,debt:0,lock:0,neighbour:null,mode:'idle',nextDraw:0})
      if(n.model)n.model.driver.start=false
   }
   n.depart=()=>{
      let road=route,limits=bends
      if(Math.hypot(n.x-first[0],n.z-first[1])>.25){
          road=streetPlan([[n.x,n.z,0,0],[x+2.4*s,n.z-.3],...stations.slice(2)],world).route
          limits=cornerLimits(road,n.cap,n.seed)
      }
      Object.assign(n,{fixed:false,route:road,bends:limits,corner:0,rest:s<0?.19:.062})
   }
   n.arrive()
 }
}
export function meeting(game,look,state,keys,ui,audit,auto=true){
 const {cam}=look,guests=game.people.all.filter(n=>n.castId)
 const el=document.createElement('div')
 el.id='cast-meeting'
 el.innerHTML=`<span>晓棠 · 青岚 · 屿川</span><button id="walk-together">一起走走</button><button id="enter-town">进入街区<b>↗</b></button>`
 document.body.append(el)
 const base=game.camera.aim
 let active=false,walk=-1
 const start=el.querySelector('#walk-together')
 const baseStep=game.step,initial=guests.map(n=>({dx:n.x-x,yaw:n.yaw}))
 const ease=t=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u)}
 const tour=()=>{
    if(!active)return
    if(walk>=0){
       game.jumpTo(x,z,0)
       for(const n of guests)n.arrive()
       look.native?.frame.reset()
       walk=-1;writeText(start,'一起走走')
    }else{
       walk=0;writeText(start,'回到原位')
    }
    start.blur()
 }
 start.addEventListener('click',tour)
 // A render can contain several fixed ticks. Preserve the presentation
 // marker through both the ordinary and companion-controlled input paths.
 game.step=(dt,input,present=true)=>{
    if(!active||walk<0)return baseStep(dt,input,present)
    // The lead uses the normal player controller. Companions keep their
    // lateral spacing and follow its measured motion on the promenade.
    const t=walk
    walk+=dt
    const target=1.445*(ease(t/.5)-ease((t-5.38)/.56))+1.48*(ease((t-2.42)/.66)-ease((t-4.43)/.54))
    game.camera.view.yaw=0
    const turn=guests.map(n=>n.yaw)
    baseStep(dt,{side:0,fwd:target/4.15},present)
    const a=game.a
    for(let i=0;i<guests.length;i++){
       const n=guests[i],slot=initial[i]
       const yaw=slot.yaw*(1-ease(t/.26))
       n.turn=(yaw-turn[i])/dt;n.yaw=yaw
       n.x=a.x+slot.dx;n.z=a.z-.038
       n.speed=a.speed;n.vx=a.vx;n.vz=a.vz
       n.mode=a.speed>.046?(a.speed>2.31?'jog':'walk'):'idle'
       n.phase=walk
    }
 }
 game.camera.aim=(...args)=>{
   base(...args)
   if(!active)return
   const pos=game.hero.root.position
   const reach=Math.max(guests.some(n=>n.guest)?5.44:5.07,6.36/cam.aspect)
   cam.position.set(pos.x+.062,pos.y+1.185,pos.z+reach)
   cam.lookAt(pos.x,pos.y+.921,pos.z)
   cam.fov=24;cam.updateProjectionMatrix()
   game.hero.root.visible=true
 }
 function show(){
    if(game.raid?.active||state.panel||state.photo||active||access.mayEnter?.()===false)return
    walk=-1;writeText(start,'一起走走')
    game.jumpTo(x,z,0)
    for(const n of guests)n.arrive()
    game.camera.view.yaw=Math.PI
    active=true;cam.userData.groupPhoto=true;state.hidden=true;el.hidden=false
    keys.clear()
    look.native?.frame.reset()
 }
 function leave(){
    if(!active)return
    for(const n of guests)n.depart()
    active=false;cam.userData.groupPhoto=false;state.hidden=false;el.hidden=true
    game.camera.reset(game.a.yaw)
    game.camera.view.pitch=.121
    keys.clear();look.native?.frame.reset()
    ui.note('三人同行 · 按 F8 或从菜单返回')
 }
 el.querySelector('#enter-town').addEventListener('click',leave)
 window.addEventListener('keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||e.isComposing)return
   if(game.raid?.active||e.code==='F8'&&state.panel)return
   if(e.code==='F8'){
      e.preventDefault();e.stopImmediatePropagation()
      if(active)leave();else show()
   }else if(active&&/^(Key|Space|Enter|Escape|Arrow|Digit|Tab)/.test(e.code)){
      leave()
      if(e.code==='Enter'||e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation()}
   }
 },true)
 const access={show,leave,el,guests,tour,get active(){return active},get t(){return walk}}
 if(auto)show()
 else{
    el.hidden=true
    for(const n of guests)n.depart()
 }
 return access
}
