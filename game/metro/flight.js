import {tideFrame,duration as circuitSeconds} from '../estuary/circuit.js'
import {views,seascapes} from './vistas.js'
import * as T from 'three'
import {crown,step} from './region.js'
import {clamp,wrap,damp,lerp} from '@arcforge2/core'
// A continuous survey route with independent eye, aim and focal length
// splines. The shot speed is parameterised by metres, not vertex density.
// Columns are eye XYZ, point of interest XYZ, lens angle and ground speed.
export const frames=[
 [2930,143,-499,1746,221,-932,41,51],
 [2597,151,-442,1678,264,-916,45,46],
 [2215,162,-362,1634,274,-923,53,51],
 [1763,191,-268,1690,272,-948,57,55],
 [1228,262,-344,1786,284,-1007,51,65],
 [934,354,-829,1827,286,-1035,50,72],
 [1118,427,-1481,1844,287,-1008,49,70],
 [1695,462,-1971,1794,263,-931,44,65],
 [2407,408,-1706,1729,258,-893,44,65],
 [2807,384,-1352,1850,239,-787,43,86],
 [2967,350,-807,1892,193,-460,51,96],
 [2807,315,-197,1755,113,18,48,101],
 [2637,299,555,1559,128,26,48,87],
 [2104,283,1120,1182,105,-293,46,94],
 [1222,285,995,289,74,-177,46,117],
 [247,255,639,-849,76,-428,45,121],
 [-695,222,257,-1614,94,-703,48,109],
 [-1348,186,103,-1705,114,-788,48,74],
 [-2104,223,64,-1721,129,-780,53,81],
 [-2534,287,-619,-1505,116,-891,48,121],
 [-2356,436,-1471,-1122,146,-927,52,129],
 [-1331,535,-2022,212,56,-711,41,160],
 [-154,533,-2319,1538,106,-1091,42,134],
 [931,468,-2399,1824,184,-908,39,116],
 [1961,434,-2329,1861,177,-941,44,107],
 [2861,426,-2118,1908,174,-946,41,109],
 [3461,375,-1518,1847,133,-836,39,93],
 [3196,307,-824,1855,159,-783,44,81]
]
const curve=i=>new T.CatmullRomCurve3(frames.map(k=>new T.Vector3(...k.slice(i,i+3))),true,'catmullrom',.461)
const eyes=curve(0),aim=curve(3),lens=new T.CatmullRomCurve3(frames.map(row=>new T.Vector3(row[6],row[7],0)),true,'catmullrom',.35)
eyes.arcLengthDivisions=4096
export const distance=eyes.getLength()
export function sampleFlight(travel){
 const t=travel/distance
 const f=eyes.getUtoTmapping(t-Math.floor(t))
 const pos=eyes.getPoint(f),focus=aim.getPoint(f),settings=lens.getPoint(f)
 const dir=focus.sub(pos)
 const yaw=Math.atan2(dir.x,dir.z)
 let pitch=Math.atan2(-dir.y,Math.hypot(dir.z,dir.x))
 // Keep space above the architectural crown even between control frames.
 // The correction eases out as the tower leaves the horizontal field.
 const x=crown.x-pos.x,z=crown.z-pos.z,c=Math.cos(yaw),s=Math.sin(yaw)
 const range=x*s+z*c
 if(range>1){
    const lateral=Math.abs(x*c-z*s)/range
    const elevation=Math.atan2(crown.y+3-pos.y,range)
    const excess=pitch+elevation-settings.x*Math.PI/180*.397
    pitch-=.5*(excess+Math.sqrt(excess*excess+.00013))*step(1.055,.618,lateral)
 }
 return {x:pos.x,y:pos.y,z:pos.z,yaw,pitch,fov:settings.x,speed:settings.y}
}
// A held photo stop over the bay. Returning to the rail closes the
// offset in world space while allowing the original track to keep moving.
const locations=[...views,...seascapes]
const viewpoint=views[0],connection=sampleFlight(viewpoint.rail)
export class Flight{
 constructor(){this.active=false;this.travel=0;this.length=distance;this.take=0;this.cut=0;this.loop=false}
 enter(a,view,cam){
   this.active=true;this.loop=false;this.length=distance;this.held=false;this.bayWeight=0;this.take=0
   this.home={a:{...a},view:{...view},cam,fov:cam?.fov}
   this.rate=1;this.travel=0
   this.yaw=this.pitch=this.zoom=0;this.idle=5
   this.step(a,0,{})
 }
 inlet(a){
   if(!this.active)return
   this.loop=true;this.held=false;this.take=0;this.bayWeight=0;this.length=circuitSeconds
   this.cut++;this.travel=0;this.rate=1;this.trackZoom=0;this.narrow=false
   this.yaw=this.pitch=this.zoom=0;this.idle=0
   this.step(a,0,{})
 }
 get title(){
   if(this.loop)return '七区巡游 · '+this.pose.title
   return this.bayWeight===1?locations[this.take].title:'全城航拍'
 }
 nextView(a){
   if(this.loop){this.narrow=!this.narrow;return this.narrow?'沿途特写':'全景视角'}
   const sea=this.take>=views.length
   const first=sea?views.length:0,count=sea?seascapes.length:views.length
   const next=(this.take-first+1)%count
   this.frameBay(a,first+next)
   return this.title+'　'+(next+1)+' / '+count
 }
 frameSea(a){this.frameBay(a,views.length)}
 frameBay(a,index=0){
   if(!this.active)return
   this.loop=false;this.length=distance;this.take=index
   this.cut++
   this.travel=locations[index].rail;this.held=true;this.rate=0;this.bayWeight=1
   this.yaw=this.pitch=this.zoom=0;this.idle=0
   this.step(a,0,{})
 }
 leave(a,view){
   Object.assign(a,this.home.a)
   Object.assign(view,this.home.view);view.profile=null
   if(this.home.cam){this.home.cam.fov=this.home.fov;this.home.cam.updateProjectionMatrix()}
   this.home=null;this.loop=false;this.length=distance;this.active=false;this.held=false;this.bayWeight=0;this.pose=null;this.take=0
 }
 read(dt,d){
   this.yaw=wrap(this.yaw-d.dx)
   this.pitch=clamp(this.pitch+d.dy,-.951,1.133)
   this.zoom=clamp(this.zoom+d.dz*5.68,-26,22)
   this.idle=d.manual?0:this.idle+dt
   if(this.idle>3.11&&!this.held){
     this.yaw=lerp(this.yaw,0,damp(1.77,dt))
     this.pitch=lerp(this.pitch,0,damp(1.77,dt))
   }
 }
 step(a,dt,input){
   if(this.loop){
      const target=input.fwd<-.01?-1.118:input.fwd>.01?1.89:1
      this.rate=lerp(this.rate,this.held?0:target*(input.sprint?1.536:1),damp(4.15,dt))
      this.trackZoom=lerp(this.trackZoom,this.narrow?13.81:0,damp(3.714,dt))
      if(!this.held)this.travel=(this.travel+this.rate*dt+circuitSeconds)%circuitSeconds
      const p=this.pose=tideFrame(this.travel)
      p.fov-=this.trackZoom
      Object.assign(a,{x:p.x,y:p.y,z:p.z,yaw:p.yaw+this.yaw,status:'flight',speed:0,vx:0,vz:0,vy:0,grounded:true,mode:'idle'})
      return
   }
   if(this.take&&!this.held){
      // A hard cut to a safe rail sample prevents a kilometre-long
      // interpolation through occupied buildings.
      this.take=0;this.bayWeight=0;this.cut++
      this.yaw=this.pitch=this.zoom=0;this.idle=0
   }
   const speed=input.fwd<-.01?-1.117:input.fwd>.01?2.42:1
   this.rate=lerp(this.rate,this.held?0:speed*(input.sprint?2.563:1),damp(6,dt))
   if(!this.held)this.travel+=dt*(this.pose?.speed??51)*this.rate
   const p=this.pose=sampleFlight(this.travel)
   if(this.take){
      const {x,y,z,yaw,pitch,fov}=locations[this.take]
      Object.assign(p,{x,y,z,yaw,pitch,fov})
   }else if(this.bayWeight>0){
      if(!this.held)this.bayWeight=Math.max(0,this.bayWeight-dt/3.62)
      const f=step(0,1,this.bayWeight)
      p.x+=(viewpoint.x-connection.x)*f
      p.y+=(viewpoint.y-connection.y)*f
      p.z+=(viewpoint.z-connection.z)*f
      p.yaw+=wrap(viewpoint.yaw-connection.yaw)*f
      p.pitch+=(viewpoint.pitch-connection.pitch)*f
      p.fov+=(viewpoint.fov-connection.fov)*f
   }
   Object.assign(a,{x:p.x,y:p.y,z:p.z,yaw:p.yaw+this.yaw,status:'flight',speed:0,vx:0,vz:0,vy:0,grounded:true,mode:'idle'})
 }
 aim(cam,view,body){
   const p=this.pose,yaw=p.yaw+this.yaw,pitch=clamp(p.pitch+this.pitch,-1.261,1.351)
   cam.position.set(p.x,p.y,p.z)
   cam.fov=clamp(p.fov+this.zoom+(cam.aspect<1?14:0),17,83)
   cam.lookAt(p.x+Math.sin(yaw),p.y-Math.tan(pitch),p.z+Math.cos(yaw))
   cam.updateProjectionMatrix()
   view.yaw=yaw;view.pitch=pitch;view.profile='flight'
   body.visible=false
 }
}
