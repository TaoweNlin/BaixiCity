import {Build} from '../library/kit.js'
import {bayTrack,seaPier} from '../library/jetty.js'
import {coastEdge,deckY,rampLength,trackPoint,seaStops,bayTransit} from '../library/bay-line.js'
import {createVehicle} from '../fleet/index.js'
export function addBayRail(town){
 const train=createVehicle({kind:'tram',color:0x13735f,seed:27})
 const rail=bayTransit(0)
 const piers=[]
 for(const [stop,p] of seaStops.entries()){
  const build=lod=>{
    const b=new Build()
    seaPier(b.at(p.x,deckY,p.z),{seed:stop?8:7,stop,lod})
    return b.finish({name:p.title+' / '+lod})
  }
  const model=town.cells.add({id:'pier'+stop,x:p.x,z:p.z-7,radius:26.73,reach:396,base:1,high:71,make:build,skyline:true})
  town.store(model)
  town.map.push({shape:'rect',kind:'quay',x:p.x,z:p.z,w:36,d:8})
  town.map.push({shape:'rect',kind:'quay',x:p.x,z:coastEdge+rampLength*.5,w:6.56,d:rampLength})
  piers.push(model)
 }
 const m=(seaStops[0].x+seaStops[1].x)*.5
 const track=lod=>{
   const b=new Build()
   bayTrack(b,{lod})
   return b.finish({name:'滨海线 · 潮汐栈道 / '+lod})
 }
 town.store(town.cells.add({id:'bay.track',x:m,y:1,z:115,radius:134,reach:286,base:1,high:83,make:track,skyline:true}))
 town.map.push({path:Array.from({length:80},(_,i)=>trackPoint(seaStops[0].x-31+(i/79)*254))})
 town.cells.scene.add(train.root)
 function update(dt,clock,viewer,night){
   Object.assign(rail,bayTransit(clock+2.883))
   const visible=Math.hypot(viewer.x-rail.x,viewer.z-rail.z)<885
   const body=train.root
   body.visible=visible
   if(visible){
     body.position.set(rail.x,rail.y,rail.z)
     body.rotation.y=rail.yaw
     train.update(dt,{clock,lights:!!night,doors:rail.doors,next:rail.next==='pier'?'A':'B',speed:rail.speed,brake:!rail.rolling||rail.remain<2.1})
   }
 }
 return {train,rail,update,piers,dispose(){train.dispose()}}
}
