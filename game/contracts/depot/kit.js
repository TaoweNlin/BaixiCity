import * as T from 'three'
import {Forge,bake as paint} from '../craft/assembly.js'
import {stations} from './layout.js'
import {cargo} from './cargo.js'
import {port} from './horizon.js'
import {hall} from './hall.js'
import {gantry} from './hoist.js'
import {consoleUnit} from './stations.js'
import {dispatch} from './dispatch.js'
import {skylight} from './daylight.js'
import {pavement} from './pavement.js'
import {travellingBeam} from './beam.js'
function lamp(anchors,x,y,z,hue,power,reach=9,fixture='canopy',yaw=0){
  const light={name:'light',fixture,x,y,z,color:hue,power,reach,width:3.2,height:.75,yaw,interior:true}
  anchors.push(light);return light
}
export function buildDepot(){
 const scene=new T.Scene(),lights=[],contacts=[],b=new Forge()
 const solid=(x,z,w,d,h,id)=>contacts.push({x,z,w,d,h,id,y:0,mask:3})
 const light=(...args)=>lamp(lights,...args)
 port(scene)
 hall(scene,b,solid,light)
 cargo(scene,b,solid)
 const hoist=gantry(scene,b,light)
 const shutter=dispatch(scene,b,solid,light)
 const panels=stations.map((s,n)=>consoleUnit(scene,b,solid,light,s,n))
 pavement(scene,b,contacts)
 skylight(scene)
 const scan=travellingBeam(scene,light)
 const body=paint(scene,b,'Freight depot / interior')
 const world={renderRoot:scene,giRoot:scene,anchors:lights,contacts,noReflection:[],waters:[],giRevision:1,localSun:[-.993,.901,.614]}
 function update(t,position,open,order,index,processing=0,impact=false,x=0){
    hoist(t)
    shutter.position.y=5.83*open
    scan(t,position,index<3,impact,x)
    for(let i=0;i<panels.length;i++){
      const q=panels[i],n=order.indexOf(stations[i]),active=n===index
      q.ring.visible=active;q.halo.visible=active
      q.rotate(t,active,n<index,processing)
      const tint=n<index?0x71f9b1:q.color
      q.state.set([active?1:0,active&&processing>0?1:0,active?processing:n<index?1:0,n<index?1:0])
      q.source.color=tint;q.source.power=active?17:n<index?7:3
    }
 }
 return {world,body,update}
}
