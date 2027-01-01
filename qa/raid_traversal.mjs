// Real cover graph, collision space, Q07 cloth, locomotion motor, weapon
// sockets and combat hit volumes. No renderer, graphics substitutions or DOM.
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {Ground,actor,walkStep} from '../game/client/ground.js'
import {makeTraversal,travelEdge} from '../game/client/traversal.js'
import {makeArena} from '../game/raid/core/arena.js'
import {makeCover} from '../game/raid/core/cover.js'
import {makeSolids,point,FLOOR,X0,Z0,LENGTH,WIDTH} from '../game/raid/quay/plan.js'
import {createCityHero} from '../game/actors/city-hero.js'
import {createInteraction} from '../assets/character/residents/interaction.js'
import {makePose} from '../game/tps/pose.js'
import {makeProps} from '../game/tps/props.js'
import {playerVolumes} from '../game/raid/core/body.js'

const V=(...xyz)=>new Vector3(...xyz),args=process.argv.slice(2),detail=args.includes('--detail')
const full=args.includes('--full'),violations=[]
const campaign='vault,post,postMirror,tight,wide,rush,crate,fence,bench,slide,slideMirror,slideTall,slideJog,slideDraw,slideShort,evade,evadeL,evadeF,evadeCover,evadeSprint'
const value=(name,fallback)=>args.find(x=>x.startsWith(name+'='))?.substring(name.length+1)??fallback
const dt=1/60,still={side:0,fwd:0,sprint:false},run={side:0,fwd:1,sprint:true}
const near=X0+7.24-.52,far=near+1.04,top=FLOOR+1.063
const close=(v,w,delta=.001,label='position')=>assert.ok(Math.abs(v-w)<delta,label+' '+v+' vs '+w)
const shot=(n,t)=>+n.toFixed(t??3)
function dock({start=point(6,0),people=[],solids=makeSolids(),extra=[]}={}){
 const world=new Ground([],1800)
 const bounds={west:X0,east:X0+LENGTH,north:Z0-WIDTH/2,south:Z0+WIDTH/2,y:FLOOR}
 const arena=makeArena(world,solids.concat(extra),bounds)
 arena.enter()
 const a=Object.assign(actor(),start),view={yaw:a.yaw,pitch:0}
 const s={active:true,forming:1,draw:1,grounded:true,clock:0,dt,fire:0,kick:0,aim:0,yaw:0,pitch:0,
   speed:0,forward:0,side:0,turn:0,sprint:0,reload:-1,swap:-1,down:0,hurt:0,shoulder:1}
 const cover=makeCover({arena,a,view,s,people})
 const traversal=makeTraversal({arena,a,world,view,s,people,cover})
 return {world,view,s,a,arena,people,cover,traversal}
}
function advance(c,input,h=dt){
 const {a,world,view,cover,traversal}=c
 const active=traversal.update(h,input)
 if(!active&&!cover.update(h,input,input))walkStep(a,{...input,tps:!input.sprint,strafeSpeed:3.91},h,world,view.yaw)
 return active
}
function motion(c,kind,input,h,inspect=()=>{}){
 const {traversal,a,cover}=c
 if(kind==='slide')cover.toggle()
 else assert.equal(traversal.request(kind),true)
 let i=0
 do{
   const prev={x:a.x,y:a.y,z:a.z,yaw:a.yaw}
   assert.ok(advance(c,input,h),kind+' declined at '+i)
   assert.ok(Math.hypot(a.x-prev.x,a.z-prev.z)<8.56*h,kind+' horizontal speed')
   assert.ok(Math.abs(a.y-prev.y)<5.48*h,kind+' vertical speed')
   assert.ok(Math.abs(a.turn)<6.8,kind+' turn')
   inspect(c,i++)
   assert.ok(i*h<2.3,kind+' stalled')
 }while(traversal.active)
 assert.equal(c.s.traversal,null)
 assert.equal(a.grounded,true)
}
function geometry(){
 const records=[]
 for(const hz of [30,60,90,120]){
   const h=1/hz,v=dock()
   assert.equal(v.traversal.available,true)
   motion(v,'vault',still,h)
   assert.ok(v.a.x>far+.85)
   close(v.a.y,FLOOR)
   const slide=dock({start:point(3,0)})
   Object.assign(slide.a,{vx:6.56,speed:6.56})
   motion(slide,'slide',run,h)
   advance(slide,run,h)
   assert.equal(slide.cover.held.mode,'post')
   close(slide.a.x,near-.553)
   motion(slide,'vault',still,h)
   assert.equal(slide.cover.held,null)
   for(const side of [-1,0,1])for(const fwd of [-1,0,1]){
     const e=dock({start:point(3,5)})
     motion(e,'evade',{side,fwd},h)
     const d=Math.hypot(e.a.x-(X0+3),e.a.z-(Z0+5))
     assert.ok(d>1.45&&d<2.3,'evasion displacement '+d)
     assert.ok(e.traversal.cooldown>0)
     e.traversal.request('evade')
     assert.equal(e.traversal.update(h,still),false)
   }
   records.push([hz,shot(v.a.x),shot(slide.a.x)])
 }
 console.log('root trajectory at 30/60/90/120 Hz',records)
}
function obstacle(x,h,w=.22,y=FLOOR,z=Z0){
 return {x,y,z,w,h,d:2.4,id:'test',kind:'wall',active:true,cover:false}
}
function refusals(){
 for(const options of [
    {people:[{x:far+.89,y:FLOOR,z:Z0,alive:true}]},
    {extra:[obstacle(near+.3,.11,1.03,FLOOR+2.04)]},
    {extra:[obstacle(far+.42,1.58)]},
    {extra:[obstacle(near+.28,.31,.26,top)]},
    {start:point(6,-1.72)},
    {start:point(3,0)}]){
   const c=dock(options)
   assert.equal(c.traversal.available,false,JSON.stringify(options))
   c.traversal.request('vault')
   assert.equal(c.traversal.update(dt,still),false)
 }
 for(const kind of ['person','wall']){
   const x=X0+4.93
   const c=dock({start:point(3,0),people:kind==='person'?[{x,z:Z0,y:FLOOR,alive:true}]:[],
       extra:kind==='wall'?[obstacle(x,1.95)]:[]})
   motion(c,'evade',{side:0,fwd:1},dt)
   assert.ok(c.a.x<x-(kind==='wall'?.423:.626),kind+' clipped')
 }
 const c=dock({start:point(3,0)})
 motion(c,'evade',{side:0,fwd:1},dt,({people},i)=>{
    if(i===6)people.push({x:X0+4.36,y:FLOOR,z:Z0,alive:true})
 })
 assert.ok(c.a.x<X0+3.733)
}
function city(){
 // Real street floor, neighbourhood index and resident checks. A street
 // jump uses the vault only if the entire rotated crossing is feasible.
 for(const yaw of [0,.643,-.831,Math.PI*.5]){
   const sn=Math.sin(yaw),cs=Math.cos(yaw),x=35,z=9
   const fence={id:'fence',x:x+.887*sn,z:z+.887*cs,w:3.72,d:.226,h:.854,yaw}
   const world=new Ground([fence],1800),view={yaw,pitch:0}
   const a=actor({x,z,yaw}),s={active:false}
   a.y=world.walkFloor(x,z,0)
   const ctrl=makeTraversal({world,s,a,view})
   assert.ok(ctrl.available)
   assert.equal(ctrl.update(dt,{...still,jump:true}),false,'standing jump preserved')
   world.pedestrians=[{x:x+1.83*sn,y:a.y,z:z+1.83*cs,route:[1]}]
   assert.equal(ctrl.update(dt,{...run,jump:true}),false,'occupied exit')
   world.pedestrians.length=0
   assert.ok(ctrl.update(dt,{...run,jump:true}))
   assert.equal(s.traversal.kind,'vault')
   let n=0
   while(ctrl.active){
      assert.ok(ctrl.update(dt,run))
      assert.ok(n++<96)
   }
   assert.ok((a.x-x)*sn+(a.z-z)*cs>2.35)
   assert.ok(a.speed>4.6,'held sprint continues after landing')
   assert.ok(a.grounded&&!s.traversal)
   const from={x:a.x,z:a.z}
   ctrl.request('evade')
   assert.ok(ctrl.update(dt,{...still,side:1}))
   assert.ok(a.vx*sn+a.vz*cs>3.3,'incoming velocity survives a side cut')
   while(ctrl.active)assert.ok(ctrl.update(dt,{...still,side:1}))
   assert.ok((a.z-from.z)*sn-(a.x-from.x)*cs>1.78)
 }
}
function survey(){
 const c=dock(),counts=[0,0,0]
 for(const b of c.arena.solids){
    if(b.kind!=='low'&&b.kind!=='crate')continue
    for(const yaw of [0,Math.PI*.5,Math.PI,-Math.PI*.5]){
       const x=Math.sin(yaw),z=Math.cos(yaw),depth=Math.abs(x)>.5?b.w:b.d
       if(depth>1.329)continue
       const {a,view,arena,traversal}=c
       traversal.reset();view.yaw=yaw
       Object.assign(a,actor(),{x:b.x-x*(.553+.5*depth),y:FLOOR,z:b.z-z*(.553+.5*depth),yaw})
       if(!arena.clear(a.x,a.z,.317)||!traversal.available)continue
       motion(c,'vault',still,dt)
       assert.ok((a.x-b.x)*x+(a.z-b.z)*z>.5*depth+.3,b.id+' near side')
       assert.ok(arena.clear(a.x,a.z,.31),b.id+' blocked landing')
       counts[b.zone]++
    }
 }
 assert.ok(counts.every(n=>n>0))
 console.log('validated and crossed, by zone',counts)
}
function disruptions(){
 for(const kind of ['slide','vault']){
   const c=dock({start:point(kind==='slide'?3:6,0)})
   if(kind==='slide')Object.assign(c.a,{vx:6.56,speed:6.56})
   motion(c,kind,kind==='slide'?run:still,dt,({arena},i)=>{
      if(i===5){arena.solids[0].active=false;arena.sync()}
   })
   assert.ok(c.a.x<near)
   assert.ok(!c.cover.held||c.cover.held.mode==='release')
   close(c.a.y,FLOOR)
 }
 for(const remove of [false,true]){
    const c=dock()
    motion(c,'vault',still,dt,({arena,people,s,a})=>{
       const t=s.traversal
       if(t?.u>.38&&!people.length)people.push({x:far+.54,y:FLOOR,z:Z0,alive:true})
       if(t?.cancel>.17&&remove&&arena.solids[0].active){
          arena.solids[0].active=false;arena.sync()
       }
       assert.ok(a.x<far-.09,'moving body blocks late landing')
    })
    close(c.a.y,remove?FLOOR:top)
 }
 for(const u of [.093,.493,.872]){
    const c=dock()
    c.traversal.request('vault')
    let i=0
    while((c.s.traversal?.u??-1)<u){assert.ok(advance(c,still)&&i++<90)}
    c.s.downed=true;c.traversal.reset()
    for(let j=0;j<44;j++)c.traversal.settle(dt)
    assert.ok(c.a.grounded&&!c.s.traversal)
    close(c.a.y,u===.493?top:FLOOR)
 }
 const block=dock({start:point(3,0)})
 block.traversal.request('evade')
 for(let i=0;i<8;i++)assert.ok(advance(block,run))
 const barrier=obstacle(X0+4.32,2.1)
 block.arena.space.addBox(barrier)
 while(block.traversal.active)assert.ok(advance(block,run))
 assert.ok(block.a.x<=barrier.x-barrier.w*.5-.31)
 for(const key of ['loading','reload','swap','downed']){
    const c=dock()
    c.s[key]=key==='reload'||key==='swap'?0:true
    c.traversal.request('vault')
    assert.ok(!c.traversal.update(dt,still))
 }
}
function makeReader(c,hero,pose,props){
 const {s,a,world}=c
 const gestures=createInteraction(hero),volumes=playerVolumes(hero)
 const beforeGrip=(p,t,h)=>pose.before(p,t,h,s),afterGrip=(p,h)=>pose.after(p,h,s)
 function tick(){
    hero.root.position.set(a.x,a.y,a.z);hero.root.rotation.set(0,a.yaw,0,'YXZ')
    const sn=Math.sin(a.yaw),cs=Math.cos(a.yaw)
    Object.assign(s,{clock:s.clock+dt,grounded:a.grounded,actorX:a.x,actorZ:a.z,heading:a.yaw,
       turn:a.turn,speed:a.speed,side:a.vx*cs-a.vz*sn,forward:a.vx*sn+a.vz*cs})
    const field={active:true,present:true,tool:s.active,load:s.active?1:0,traversal:s.traversal}
    const physics={enabled:true,x:a.x,y:a.y,z:a.z,yaw:a.yaw,vx:a.vx,vy:a.vy,vz:a.vz,ground:a.grounded,
       turn:a.turn,altitude:a.y-FLOOR,near:world.near(a.x,a.z,1.2,a.y+1.83).boxes}
    field.edge=travelEdge(physics,field.traversal)
    gestures.update(dt,{field,physics,beforeGrip:s.active?beforeGrip:undefined,afterGrip:s.active?afterGrip:undefined,
       mode:a.mode,turn:a.turn,speed:a.speed,side:s.side,forward:s.forward,vy:a.vy,land:a.land,
       phase:a.phase,clock:s.clock,floorAt:()=>FLOOR})
    if(s.active)props.tick(s)
    const center=volumes.body()
    assert.ok(volumes.ray(center.clone().add(V(0,0,-1.4)),V(0,0,1),3),'hurt volumes must follow')
    assert.equal(hero.pose.strideFit,1)
    assert.equal(hero.stride.active,true)
    assert.ok(hero.stride.cloth,'live garment was detached')
    return hero.pose
 }
 return {tick,dispose:()=>gestures.dispose()}
}
function panelDepth(v,low,high,r=0,surface=top){
 const x=Math.max(low-v.x,v.x-high,0),y=Math.max(v.y-surface,0)
 const side=Math.min(v.x-low,high-v.x,surface-v.y)
 return side>0?r+side:r-Math.hypot(x,y)
}
function inspect(c,hero,reader,kind,id){
 const {a,s,cover}=c,report={},tag=kind+'/'+id
 const panel=c.arena.solids[0],top=panel.y+panel.h,far=near+panel.w
 const world=p=>p.clone().applyMatrix4(hero.root.matrixWorld)
 let prior=null,frame=-1,n=0,slid=0,air=0
 function peak(key,x){
   assert.ok(Number.isFinite(x),key+' invalid')
   if(!report[key]||report[key][0]<x)report[key]=[x,frame]
 }
 function sample(){
   if(kind==='slideDraw')s.draw=Math.min(1,Math.max(0,(frame+1+18-34.8)/37.2))
   const p=reader.tick(),t=s.traversal
   const bones=hero.stride.motion.motor.rig.profile
   frame++
   const feet=[p.right,p.left]
   let ground=Infinity,tip=-Infinity,shin=-Infinity,weapon=-Infinity
   const base=world(p.base),head=world(p.head)
   const hand=p.contacts[1]
   const left=world(V(0,-.0495,.026).applyQuaternion(hand.palm).add(hand.wrist))
   const right=p.contacts[0]
   const atPin=V(near+Math.min(.108,.5*panel.w),top+.003,a.z-.271)
   if(t?.kind==='vault'&&p.travelShape.press>.92){
      n++
      peak('palmMm',left.distanceTo(atPin)*1000)
      peak('topMm',Math.abs(left.y-top)*1000)
   }
   const obs=t?.kind==='vault'||kind.startsWith('slide')||kind==='evadeCover'
   for(const [i,f] of feet.entries()){
      for(const [z,y] of hero.profile.soleMM){
         const v=world(V(0,-y*.001,z*.001).applyQuaternion(f.q).add(f.ankle))
         ground=Math.min(ground,v.y-FLOOR)
         if(obs)tip=Math.max(tip,panelDepth(v,near,far,.002,top))
      }
      const knee=world(f.knee)
      if(obs)for(let j=0;j<=6;j++){
         const u=j/6
         const pos=knee.clone().lerp(world(f.ankle),u)
         shin=Math.max(shin,panelDepth(pos,near,far,.065-.021*u,top))
      }
      peak('boneMm',Math.max(Math.abs(f.knee.distanceTo(f.ankle)-bones.shin),
         Math.abs(f.hip.distanceTo(f.knee)-bones.thigh))*1000)
   }
   if(s.active){
     const obj=s.prop.root
     if(s.draw>.999)peak('triggerMm',right.centre.distanceTo(obj.position)*1000)
     const shell=s.prop.shell
     const localUp=V(0,1,0).applyQuaternion(obj.quaternion.clone().invert())
     if(obs)for(let j=0;j<shell.length;j+=6){
       const pos=world(V(shell[j],shell[j+1],shell[j+2]).applyQuaternion(obj.quaternion).add(obj.position))
       weapon=Math.max(weapon,panelDepth(pos,near,far,Math.max(shell[j+3],shell[j+4],shell[j+5]),top))
       const dy=Math.abs(localUp.x)*shell[j+3]+Math.abs(localUp.y)*shell[j+4]+Math.abs(localUp.z)*shell[j+5]
       peak('gunFloorMm',1000*(FLOOR-pos.y+dy))
     }
   }
   peak(t?'deckMm':'settleMm',-ground*1000)
   if(tip>-Infinity)peak('soleMm',tip*1000)
   if(shin>-Infinity)peak('shinMm',shin*1000)
   if(weapon>-Infinity)peak('gunMm',weapon*1000)
   if(prior){
     peak('hipSpeed',base.distanceTo(prior.base)/dt)
     peak('headSpeed',head.distanceTo(prior.head)/dt)
     peak('palmSpeed',left.distanceTo(prior.left)/dt)
     peak('beltRate',p.hipsQ.angleTo(prior.hips)/dt)
     if(s.active){
        peak('gunRate',s.prop.root.quaternion.angleTo(prior.gun)/dt)
        peak('gripSpeed',s.prop.root.position.distanceTo(prior.grip)/dt)
     }
   }
   prior={base,left,head,hips:p.hipsQ.clone(),gun:s.prop?.root.quaternion.clone(),grip:s.prop?.root.position.clone()}
   if(t?.kind==='slide'&&p.travelShape.skid>.63&&a.speed>1.54&&ground<.015){
      slid++
      const knee=Math.min(p.right.knee.y,p.left.knee.y)
      peak('kneeLoad',Math.max(0,1-knee))
      if(p.travelShape.pressure>.92)peak('kneeMm',1000*knee)
   }
   if(!a.grounded)air++
   if(detail&&t&&frame%Number(value('every','3'))===0){
      const fmt=v=>v.toArray().map(x=>shot(x)).join(',')
      const origin=V(near,FLOOR,a.z)
      console.log(tag,frame,shot(t.u),'hip',fmt(base.clone().sub(origin)),'L',fmt(left.clone().sub(origin)),
          'gap',shot(ground),'shoe',shot(tip),'shin',shot(shin),'gun',shot(weapon),'knees',
          ...feet.map(f=>fmt(world(f.knee).sub(origin))),s.active?fmt(world(s.prop.root.position).sub(origin)):'')
   }
 }
 const d=kind.startsWith('slide')?'slide':kind==='post'?'vault':kind.startsWith('evade')?'evade':'vault'
 const input=kind==='slideJog'?{...run,sprint:false}:d==='slide'||kind==='rush'?run:
    d==='evade'?{side:kind.endsWith('L')?-1:kind.endsWith('F')?0:1,fwd:kind.endsWith('F')?1:0}:still
 motion(c,d,input,dt,sample)
 for(let i=0;i<23;i++){advance(c,still);sample()}
 if(d==='slide')assert.equal(cover.held.mode,'post')
 const out=Object.fromEntries(Object.entries(report).map(([k,[v,f]])=>[k,shot(v,2)+'@'+f]))
 console.log(tag,{n,air,slid},JSON.stringify(out))
 for(const [k,limit] of Object.entries({boneMm:.001,deckMm:4,triggerMm:.001,soleMm:2,shinMm:3,gunMm:2,
     gunFloorMm:2,palmMm:15,topMm:14,hipSpeed:9.5,headSpeed:12,beltRate:20})){
   if(report[k]&&report[k][0]>limit)violations.push([tag,k,out[k],limit])
 }
 if(d==='vault')assert.ok(n>4&&air>18)
 if(d==='slide'){
    assert.ok(slid>=6)
    assert.ok(report.kneeLoad[0]>.938,'missing kneeling contact')
 }
}
async function live(){
 const hero=createCityHero(),props=makeProps(hero),pose=makePose(hero)
 try{
   for(const id of value('weapons',full?'02,08,09,36,41,none':'02,none').split(',')){
      const prop=id==='none'?null:await props.show(id)
      props.root.visible=!!prop
      const cases=id==='none'?(full?'vault,tight,wide,rush,bench,fence,evade,evadeL,evadeF,evadeSprint':'vault,evade'):
         full?campaign:'vault,slide,post,evade,evadeL,evadeF'
      for(const kind of value('cases',cases).split(',')){
         const runIn=kind.startsWith('slide')||kind==='evadeSprint'||kind==='rush'
         const posted=kind.startsWith('post')||kind==='evadeCover'
         const start=point(kind==='rush'?3.887:kind==='slideShort'?3.232:kind==='slideJog'?2:runIn?1:posted?6:kind.startsWith('evade')?3:
            kind==='tight'?6.41:kind==='wide'?5.5:6,0)
         const solids=makeSolids()
         if(kind==='slideTall')Object.assign(solids[0],{kind:'high',h:2.566})
         if(kind==='fence')Object.assign(solids[0],{h:.854,w:.226,x:near+.113})
         if(kind==='bench')Object.assign(solids[0],{h:.662,w:.714,x:near+.357})
         if(kind==='crate')Object.assign(solids[0],{h:1.063,w:1.26,x:near+.63,kind:'crate'})
         const c=dock({start,solids})
         const {s,a,cover}=c
         Object.assign(s,{prop,id,active:!!prop,shoulder:kind.endsWith('Mirror')?-1:1})
         if(kind==='slideDraw')s.draw=0
         hero.resetDynamics();pose.reset()
         const reader=makeReader(c,hero,pose,props)
         try{
            for(let i=0;i<24;i++)reader.tick()
            if(runIn){
               const input=kind==='slideJog'?{...run,sprint:false}:run
               for(let i=0;i<27;i++){advance(c,input);s.sprint=+input.sprint;reader.tick()}
               if(kind!=='rush')s.sprint=0
            }
            if(posted){
               cover.toggle()
               for(let i=0;i<58;i++){advance(c,still);reader.tick()}
               assert.equal(cover.held.mode,'post')
            }
            inspect(c,hero,reader,kind,id)
         }finally{reader.dispose()}
      }
   }
 }finally{props.dispose();hero.dispose()}
}
geometry()
refusals()
city()
survey()
disruptions()
if(!args.includes('--geometry'))await live()
assert.deepEqual(violations,[])
console.log('Traversal checks passed')
