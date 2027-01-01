// Exercise the same source rig with and without retarget-only work folding.
// No browser, GPU, generated cast meshes or prerecorded pose data are needed.
import assert from 'node:assert/strict'
import {Group} from 'three'
import {ActorDriver} from '../assets/character/gait.js'
import {ActorDriver as GameDriver} from '../game/actors/gait.js'
import {ResidentDriver} from '../assets/character/residents/rig.js'
import {ResidentDriver as GameResident} from '../game/actors/residents/rig.js'
import {buildRig} from '../game/actors/cast/rig.js'
import {createMotion,loadSole} from '../game/actors/cast/motion.js'
import {identity} from '../game/actors/cast/variety/identity.js'
import {grade,scaleSole} from '../game/actors/cast/variety/grade.js'
import {belongings} from '../game/actors/cast/variety/belongings.js'

assert.equal(GameDriver,ActorDriver)
assert.equal(GameResident,ResidentDriver)
const carried=new Set()
let ticks=0,joints=0,ground=0,blends=0

function walker(fit,options,drawn,watch=false){
 const root=new Group(),rig=buildRig(fit.source,fit)
 root.position.set(442,0,-58)
 root.add(rig.top)
 const motion=createMotion(rig,root,options)
 const props=belongings(root,rig,motion,fit,options.role)
 const {source,driver}=motion
 assert.equal(rig.list.length,67)
 const watched=watch?['thigh1','knee-1','lock','bag'].map(key=>source.bones[key].matrix):[]
 let knees=0,guides=0
 const {set,child}=source
 source.set=(name,...args)=>{if(name==='knee1')knees++;return set(name,...args)}
 source.child=(name,...args)=>{if(name==='bag')guides++;return child(name,...args)}
 function sample(dt,state,lod){
   root.rotation.y+=state.turn*dt
   root.position.x+=dt*state.speed*Math.sin(root.rotation.y)
   root.position.z+=dt*state.speed*Math.cos(root.rotation.y)
   props.before(dt,state,lod)
   knees=guides=0
   rig.useLocalOnly(drawn)
   const blink=motion.frame(dt,{...state,drawn})
   rig.useLocalOnly(false)
   assert.equal(source.retarget,drawn)
   if(!drawn||watch){
      assert.ok(knees&&guides)
   }else{
      assert.equal(guides,0)
      if(driver.w.sit||driver.w.jump||driver.w.ride){
         assert.ok(knees>0)
         blends++
      }else{
         assert.equal(knees,0)
         ground++
      }
   }
   if(!state.poseLater)props.after(state,lod,true)
   rig.ensureLinks()
   root.updateMatrixWorld(true)
   const attachments=[]
   for(const o of root.children)if(o!==rig.top)o.traverse(m=>{
     attachments.push([m.name,m.visible,m.matrixWorld.elements])
     if(m.visible&&m.isMesh)carried.add(m.name)
   })
   return {blink,attachments,watched:watched.map(m=>m.elements),soft:driver.soft,tail:driver.tail,
      soles:driver.feet.map(f=>[f.contact,f.pitch,f.yaw,f.lift,f.toe,...f.ankle.toArray(),...f.floor.toArray()])}
 }
 return {rig,sample,dispose(){props.dispose();motion.dispose();rig.skeleton.dispose()}}
}

const track=[
 ['idle',8],['walk',31],['jog',23],['walk',7,{poseLater:true}],['walk',11],
 ['walk',19,{umbrella:.82}],['walk',16,{bouquet:2}],['talk',14],['phone',31],
 ['wait',28],['sip',34,{prop:'cup',holdCup:true}],['greet',28,{prop:'cup',holdCup:true}],
 ['wipe',23],['beckon',15,{baseMode:'wipe'}],['wave',18],['reach',17],
 ['sit',38,{seatHeight:.431,seatDepth:.485,prop:'cup'}],
 ['reply',19,{baseMode:'sit',seatHeight:.431,prop:'cup'}],
 ['walk',23],['jump',14],['walk',20],['ride',27,{steer:.37}],['idle',19]
]
for(const [number,role,style] of [[1,'commuter','day'],[8,'passenger','carry'],[11,'clerk','stroll'],[24,'courier','rush']]){
 const person=identity(number),fit=grade(person)
 const options={role,style,seed:person.seed,sole:scaleSole(loadSole(fit.source),fit.t)}
 const full=walker(fit,options,false),live=walker(fit,options,true)
 let clock=0
 try{
   for(const [mode,n,extras] of track){
     let phase=0
     for(let i=0;i<n;i++){
       const dt=[1/60,1/30,1/20,1/10][(ticks+number)%4]
       const speed=mode==='walk'?1.43:mode==='jog'?2.81:0
       const state={mode,phase,clock,speed,forward:speed,precise:dt<=1/30,turn:1.1*Math.sin(clock*2.3),...extras}
       const lod=state.poseLater?2:i%2
       const label=role+' '+mode+' '+i
       assert.deepEqual(live.sample(dt,state,lod),full.sample(dt,state,lod),label)
       for(let j=0;j<live.rig.list.length;j++){
          const a=live.rig.list[j],b=full.rig.list[j]
          assert.ok(a.matrix.equals(b.matrix)&&a.b.matrixWorld.equals(b.b.matrixWorld),label+' '+a.key)
          joints++
       }
       ticks++;clock+=dt;phase+=dt
     }
   }
 }finally{live.dispose();full.dispose()}
}
// Keep the exact matrix references acquired at rest, as a rig inspector does.
{
 const fit=grade(identity(6)),options={role:'commuter',style:'day',seed:2}
 const full=walker(fit,options,false,true),live=walker(fit,options,true,true)
 try{
   for(let i=0;i<24;i++){
     const state={mode:'walk',speed:1.4,forward:1.4,turn:.35,clock:i/30,phase:i/30}
     assert.deepEqual(live.sample(1/30,state,0),full.sample(1/30,state,0))
   }
 }finally{live.dispose();full.dispose()}
}
assert.ok(ground>0&&blends>0)
for(const item of ['随身 · 手机','Resident / cup','Resident / ticket','Resident / mug','Resident / rag','Flower studio / 2']){
 assert.ok(carried.has(item),'Untested attachment '+item)
}
assert.ok([...carried].some(s=>s.startsWith('Rain / ')))
console.log('Pose parity passed for',ticks,'samples,',joints,'fitted joints,',ground,'grounded and',blends,'blended samples, including hands, feet and props.')
