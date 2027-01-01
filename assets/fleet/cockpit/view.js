import * as T from 'three'
import {rearViewMount} from './windshield.js'
import {clamp} from '../surface.js'

const gears={P:0,R:1,N:2,D:3}
const tags=['P','R','N','D','1','2','3','4','5','6','7','8']
const automatic=[0,29,51,78,112,147,189,235,310]
const anchor=(parent,name,x,y,z)=>{
 const point=new T.Object3D()
 point.name='BX cockpit '+name;point.position.set(x,y,z)
 parent.add(point);return point
}

// Local +Z points in the direction of travel. Neither anchor owns a camera.
// Read eye and target after the vehicle update to include pitch, roll and lean.
export function bindCockpit(kind,chassis,handle,data){
 const bike=kind==='scooter'
 if(!bike&&kind!=='coupe')return null
 const x=bike?0:.407,y=bike?1.535:1.123,z=bike?-.061:-.116
 const pitch=bike?.244:.183
 const eye=anchor(chassis,'eye',x,y,z)
 eye.rotation.x=pitch
 const target=anchor(chassis,'target',x,y-7*Math.tan(pitch),z+7)
 const rearView=bike?null:anchor(chassis,'rear view',...rearViewMount)
 if(rearView)rearView.rotation.y=Math.PI
 const display={speed:0,rpm:0,gear:bike?'D':'P',throttle:0}
 let active=false,smoothed=0
 const api={
  eye,target,rearView,display,fov:bike?76:72,near:bike?.027:.029,
  get active(){return active},
  setActive(value=true){active=!!value},
  update(dt,state,speed,accel){
   if(state.cockpit!==undefined)active=!!state.cockpit
   const magnitude=Math.abs(speed),kph=3.6*magnitude
   let gear=state.gear
   if(Number.isInteger(gear)&&gear>=1&&gear<=8)gear+=3
   else if(typeof gear==='string'&&Object.hasOwn(gears,gear))gear=gears[gear]
   else gear=speed<-.12?1:kph<.36&&!bike?0:3
   const gas=clamp(Number.isFinite(state.throttle)?state.throttle:state.brake?0:accel*.144+Math.min(.49,magnitude*.021),0,1)
   let ratio=gear>3?gear-3:1
   if(gear===3)while(ratio<8&&kph>automatic[ratio])ratio++
   const relative=kph/automatic[ratio]
   const targetRPM=bike?Math.min(9000,kph*122):Math.min(8650,823+4684*relative+gas*1464)
   const specified=Number.isFinite(state.rpm)
   smoothed=dt>0&&smoothed>0&&!specified?smoothed+(targetRPM-smoothed)*(1-Math.exp(-dt*10.7)):specified?clamp(state.rpm,0,9000):targetRPM
   display.speed=Math.round(kph)
   display.rpm=Math.round(smoothed)
   display.throttle=gas
   display.gear=tags[gear]
   // One exactly representable packed f32. Both shader paths use the
   // existing vehicle uniform and atlas. No canvas uploads on the road.
   data.fleetCluster.value=Math.round(smoothed/9000*1023)+gear*1024+Math.round(63*gas)*16384+
      (active?1048576:0)+(state.door>.026?2097152:0)
  }
 }
 return api
}
