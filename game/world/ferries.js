import * as T from 'three'
import {createCoastalAir} from '../fleet/coastal/air/index.js'
import {createPerson} from '../actors/index.js'
import {createTourBoat,createTourDock,tourSpec} from '../fleet/coastal/index.js'
import {wharves,interval,voyage,legs,berthY,shore} from '../library/tour-line.js'
import {Build,PI,TAU,drawOnce,decalText} from '../library/kit.js'
import {glowTube} from '../library/letters.js'
import {finish} from '../pipeline/finish.js'
const brass=0xe9a44c,ink=0x152e47,steel=0x546573,ice=0xf0f0d9,blue=0x245476
function guide(q,index){
 const here=wharves[index],there=wharves[1-index]
 const sign=drawOnce('白汐航运 / '+here.id,912,271,(g,w,h)=>{
   g.fillStyle='#183b51';g.fillRect(0,0,w,h)
   g.fillStyle='#68dec7';g.fillRect(0,0,w,12);g.fillRect(0,h-14,w,14)
   g.fillStyle='#ffe4a0';g.beginPath();g.roundRect(31,52,118,148,14);g.fill()
   decalText(g,'F'+(index+1),92,127,71,'#17415a',104,900,'Arial')
   decalText(g,here.name,514,96,97,'#fff5db',623)
   decalText(g,'逐 浪 号    →   '+there.name,524,201,48,'#8ce9e9',603)
 },{bright:1.068})
 for(const s of [-1,1]){
   const a=q.at(s*2.252,0,-.75)
   a.rod(0,1.965,0,.097,3.882,ink,'coat',0,0,true)
   a.rod(0,.193,0,.225,.359,steel,'metal')
   a.rod(0,3.282,0,.122,.414,brass,'brass')
   a.solid(0,0,.378,.387,3.874,0,'pier.sign')
 }
 q.box(0,3.35,-.75,4.716,1.362,.223,ink,'metal')
 q.plane(0,3.35,-.866,4.447,1.288,0xffffff,sign,PI)
 q.plane(0,3.35,-.634,4.447,1.288,0xffffff,sign)
 q.box(0,4.031,-.75,4.838,.081,.414,steel,'metal')
 q.anchor('light',0,2.621,-.621,0,{power:11.656,reach:6,color:0xffdb9a,fixture:'canopy'})
 q.box(0,.001,-3.05,.36,.014,6.1,0xffe5ad,finish('guide'))
 q.box(0,.003,-.341,3.442,.02,.582,0xffdd8d,finish('alert'))
}
function landing(town,p,number){
 const dock=createTourDock({seed:number+2})
 dock.root.position.set(p.x,0,p.z)
 town.cells.static(dock,{x:p.x,z:p.z+4,radius:12.33,reach:374,skyline:true})
 const spec=tourSpec.dock
 const g=new Build(),b=g.at(p.x,0,p.z)
 guide(b,number)
 for(const k of [-1,1]){
   b.solid(k*1.769,3.18,.157,6.655,1.9,-.15,'pier.guard')
   b.solid(k*3.269,6.456,2.923,.184,1.833,-.065,'pier.guard')
   b.solid(k*4.621,7.816,.208,2.747,2.676,-.438,'pier.guard')
   for(const x of [2.713,4.134])b.solid(k*x,8.271,.465,.463,1.013,-.14,'bollard')
   b.anchor('light',k*1.492,2.412,3.383,0,{power:6.441,reach:5,color:0xffdfb3,fixture:'canopy'})
 }
 b.solid(0,9.117,9.286,.231,3.519,-.331,'pier.safety')
 b.solid(0,3.231,4.032,6.471,3,-.3,'pier.vehicle')
 b.boxes.at(-1).mask=4
 b.anchor('pier',0,berthY,spec.anchors.wait[2],0,{action:'sail',title:'逐浪号 · '+p.name,stop:p.id})
 town.fixed(p.x,p.z+3.8,10.13,g.finish({name:p.name+' · 码头'}),Infinity)
 town.map.push({shape:'rect',kind:'quay',x:p.x,z:p.z+7.92,w:9.39,d:2.86})
 town.map.push({shape:'rect',kind:'quay',x:p.x,z:p.z+3.44,w:4.013,d:7.1})
 return {...p,dock,position:{x:p.x,y:berthY,z:p.z+spec.anchors.wait[2],yaw:0}}
}
function travellers(model,offset){
 const L=tourSpec.lower,H=tourSpec.upper,list=[]
 for(const [seed,x,y,z,yaw,cup] of [
   [13,-2.261,L,4.619,.021,true],[25,2.261,L,1.892,-.045,false],
   [7,-1.667,L,-3.282,0,false],[32,2.261,L,-6.272,0,true],
   [6,-2.771,H,-4.147,.013,false],[5,2.771,H,-1.579,-.035,false],
   [27,2.166,H,-4.147,-.041,true]
 ]){
   const person=createPerson({role:seed%2?'commuter':'passenger',seed:seed+offset,style:'day',low:true})
   person.root.position.set(x,y,z);person.root.rotation.y=yaw
   model.frame.add(person.root)
   list.push({person,seed,cup,elapsed:0})
 }
 function animate(dt,t,d,night){
   for(const q of list){
     const {person,cup,seed}=q
     person.root.visible=d<59
     if(d>=59)continue
     q.elapsed+=dt
     if(q.elapsed<(d>16?.111:.026))continue
     person.mesh.castShadow=d<29
     person.update(Math.min(.11,q.elapsed),{mode:'sit',phase:t+seed,clock:t+seed,night,distance:d+6,
       low:d>6.894,prop:cup?'cup':undefined,seatHeight:.444,seatDepth:.462})
     q.elapsed=0
   }
 }
 return {list,animate,dispose(){for(const e of list)e.person.dispose()}}
}
export function createFerries(town){
 const piers=wharves.map((q,j)=>landing(town,q,j)),boats=wharves.map((_,i)=>{
  const model=createTourBoat({seed:9+i})
  const boat={model,root:model.root,index:i,cabin:travellers(model,i*39)}
  town.cells.scene.add(boat.root);return boat
 })
 const flight=createCoastalAir({wharves,seaY:-.86,seed:73,quality:'medium'})
 town.cells.scene.add(flight.root)
 let offset=-5.926,last=0
 function update(dt,clock,viewer,night){
   last=clock
   flight.root.visible=viewer.z> -299
   if(flight.root.visible)flight.update(dt,{clock,night,player:viewer})
   for(const q of boats){
     const r=voyage(clock+offset,q.index,!!viewer.raidActive)
     Object.assign(q,r)
     const distance=Math.hypot(q.x-viewer.x,q.z-viewer.z)
     q.root.visible=distance<435||viewer.ferryId===q.index
     q.root.position.set(q.x,q.y,q.z)
     q.root.rotation.y=q.yaw
     if(q.root.visible){
       q.model.update(dt,{clock,speed:q.speed,steer:q.steer,gate:q.gate,night,side:q.side})
       q.cabin.animate(dt,clock,distance,night)
     }
   }
   for(const p of piers){
    const boat=boats.find(q=>q.stop===p.id)
    if(Math.abs(p.x-viewer.x)<416)p.dock.update(dt,{clock,night,gate:boat?.gate??0})
   }
 }
 function service(id){
   const index=wharves.findIndex(p=>p.id===id)
   const current=boats.find(b=>b.leg===index)
   const eta=current.canEnter?0:current.station&&current.time<1.74?1.74-current.time:current.remaining+1.81
   return {boat:current,open:current.canEnter,eta,here:piers[index],next:piers[1-index]}
 }
 function waitFor(id){
   const s=service(id)
   if(!s.open)offset+=Math.max(.68,s.eta+.318)
 }
 function fastForward(q){
    if(!q)return
    offset+=Math.max(0,q.remaining-4.178)
 }
 return {flight,boats,piers,legs,service,waitFor,fastForward,update,
  dispose(){flight.dispose();for(const q of boats){q.cabin.dispose();q.model.dispose()}}}
}
