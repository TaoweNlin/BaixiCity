import * as T from 'three';
import {Batch,materials,K,clamp,tau,pi} from './surface.js';
import {fleetSizes,riderAnchors,driverAnchors} from './anchors.js';
import {rail} from './coach.js';
import {sharedCycle,cycleWheel} from './urban/cycle.js';
import {courier} from './urban/courier.js';
import {attachCommuter} from './urban/rig.js';
import {cityBus} from './urban/bus.js';
import {car} from './motors.js';
import {coupe} from './coupe.js';
import {compact} from './compact.js';
import {scooter} from './scooter.js';
import {wheel} from './axles.js';
import {brakeCarrier} from './rims.js';
import {rideUpdate} from './vehicle-lod.js';
import {groundShadow} from './shadow.js';
import {casterParts,bindCaster} from './caster.js';
import {bindCockpit} from './cockpit/view.js';
export {riderAnchors,driverAnchors,fleetSizes};
const bank=new Map();
// Unit-scale wheel instances use the same quaternion products and
// arithmetic order as Matrix4.compose. Write directly into the shared
// near/middle record without a temporary Object3D rotation or matrix.
function wheelPose(dst,k,p,x,y,z,w){
 const a=x+x,b=y+y,c=z+z
 const xx=x*a,xy=x*b,xz=x*c,yy=y*b,yz=y*c,zz=z*c
 const wx=w*a,wy=w*b,wz=w*c
 dst[k]=1-(yy+zz);dst[k+1]=xy+wz;dst[k+2]=xz-wy;dst[k+3]=0
 dst[k+4]=xy-wz;dst[k+5]=1-(xx+zz);dst[k+6]=yz+wx;dst[k+7]=0
 dst[k+8]=xz+wy;dst[k+9]=yz-wx;dst[k+10]=1-(xx+yy);dst[k+11]=0
 dst[k+12]=p.x;dst[k+13]=p.y;dst[k+14]=p.z;dst[k+15]=1
}
// Quaternion.copy triggers a full quaternion-to-Euler conversion. Door,
// caliper and frame mirrors often remain exactly at their previous pose.
function mirrorPose(src,dst){
 dst.position.copy(src.position)
 const a=src.quaternion,b=dst.quaternion
 if(!Object.is(a.x,b.x)||!Object.is(a.y,b.y)||!Object.is(a.z,b.z)||!Object.is(a.w,b.w))b.copy(a)
}
const steeringAxis=new T.Vector3(0,.544,-.231).normalize();
const sides=['left','right'];
const wheelNormal=new T.Vector3(...driverAnchors.wheel.axis).normalize();
const coupeHinge=new T.Vector3(...driverAnchors.door.hinge);
const paints=[0xfd5424,0x2bb2ad,0xf5efe0,0x7395c7,0xde5468,0xa3c76a,0x333f59,0xdb9864];
function finish(b){return b.p.length?b.geometry():null}
function lampLayout(shell,kind){
 const size=fleetSizes[kind],bike=kind==='scooter',target={};
 for(const [name,sign] of [['left',1],['right',-1]]){
  if(shell.optics?.[name]){target[name]=shell.optics[name];continue}
  let x=0,y=0,z=-Infinity,n=0;
  for(let j=0;j<shell.k.length;j++){
   if(shell.k[j]!==3&&shell.k[j]!==26)continue;
   const i=j*3,X=shell.p[i],Y=shell.p[i+1],Z=shell.p[i+2];
   if(X*sign<(bike?.001:.168*size.w)||Z<size.l*.214||Y<.364)continue;
   x+=X;y+=Y;z=Math.max(z,Z);n++
  }
  target[name]=n?[x/n,y/n,z+.014]:[sign*size.w*(bike?.071:.319),bike?.754:size.h*.391,size.l*.492]
 }
 // Optical centre follows the actual red diffuser geometry, including
 // hatchbacks, thin fastback bars and high-mounted bus clusters.
 let back=Infinity,y=0,span=0,n=0
 for(let j=0;j<shell.k.length;j++){
   if(shell.k[j]!==4&&shell.k[j]!==29)continue
   const i=3*j
   if(shell.p[i+2]>-size.l*.278||shell.p[i+1]<.32)continue
   back=Math.min(back,shell.p[i+2]);span=Math.max(span,Math.abs(shell.p[i]))
   y+=shell.p[i+1];n++
 }
 if(n)target.tail=[0,y/n,back-.043,Math.min(size.w*.946,span*1.9)]
 return target
}
function emitterPair(chassis,layout){
 const lights={enabled:false};
 for(const name of sides){
  const node=new T.Object3D(),s=name==='left'?1:-1;
  node.name='BX headlamp '+name;
  node.position.fromArray(layout[name]);
  node.rotation.set(.034,s*.022,0,'YXZ');
  chassis.add(node);lights[name]=node
 }
 if(layout.tail){
   const tail=new T.Object3D()
   tail.name='BX rear diffuser';tail.position.fromArray(layout.tail)
   chassis.add(tail);lights.tail=tail;lights.width=layout.tail[3]
 }
 return lights
}
function build(kind,variant,far,detail=far?0:2){
 const shell=new Batch(far,false,detail),pane=new Batch(far,true,detail),bar=new Batch(far,false,detail);
 let spec
 switch(kind){
  case 'bus':spec=cityBus(shell,pane,variant);break
  case 'ebike':spec=sharedCycle(shell,pane,bar,variant);break
  case 'trike':spec=courier(shell,pane,bar,variant);break
  case 'scooter':spec=scooter(shell,pane,bar,variant);break
  case 'tram':spec=rail(shell,pane,variant);break
  case 'coupe':spec=coupe(shell,pane,variant);break
  case 'mini':case 'suv':spec=compact(shell,pane,kind,variant);break
  default:spec=car(shell,pane,kind,variant)
 }
 const parts=[];
 const add=(geo,type='base',x=0,y=0,z=0,extra={})=>{if(geo)parts.push({geo,type,x,y,z,...extra})};
 if(spec.rider&&!far)parts.rider=spec.rider;
 if(spec.doors)spec.doors.forEach((dr,i)=>add(dr.geometry(),'door',0,0,0,{sign:i*2-1}));
 if(spec.doorGlass)spec.doorGlass.forEach((dr,i)=>add(dr.geometry(),'doorGlass',0,0,0,{sign:i*2-1}));
 if(spec.driver){
  const h=driverAnchors.door.hinge;
  add(spec.driver.leaf.geometry().translate(-h[0],-h[1],-h[2]),'driverDoor',...h);
  add(spec.driver.glass.geometry().translate(-h[0],-h[1],-h[2]),'driverGlass',...h);
  add(spec.driver.wheel.geometry(),'steering',...driverAnchors.wheel.center)
 }
 parts.axles=spec.axles;
 const sharedWheels=new Map();
 if(detail===2&&!spec.rider&&kind!=='scooter'&&kind!=='tram'&&spec.axles[0]){
  const {r,w}=spec.axles[0];add(brakeCarrier(r,w,kind),'caliper')
 }
 for(const axle of spec.axles){
  const {x=0,z,r,w}=axle;
  const single=kind==='scooter'||!!axle.bike;
  const id=r+':'+w+':'+single+':'+(kind==='ebike'&&axle.front);
  let wheelGeo=sharedWheels.get(id);
  if(!wheelGeo){wheelGeo=kind==='ebike'?cycleWheel(r,w,detail,axle.front):wheel(r,w,single,far,kind,detail);sharedWheels.set(id,wheelGeo)}
  for(const s of x?[-1,1]:[0]){
   if(far)shell.geo(wheelGeo,s*x,r,z,null);
   else add(wheelGeo,'tire',s*x,r,z,{r,turned:axle.front});
  }
 }
 const hub=spec.rider?.axis.hub??[0,.294,.692],pivot=spec.rider?.axis.bar??[0,.838,.461];
 if(spec.steering)add(spec.steering.translate(-hub[0],-hub[1],-hub[2]),'fork',...hub);
 if(far&&bar.p.length)shell.geo(bar.geometry(),0,0,0,null);
 else if(bar.p.length)add(bar.geometry().translate(-pivot[0],-pivot[1],-pivot[2]),'bar',...pivot);
 parts.headlights=lampLayout(shell,kind);
 add(finish(shell));add(finish(pane),'glass');
 return parts
}
function lease(kind,variant){
 const key=kind+'.'+variant;
 let shared=bank.get(key);
 if(!shared){
  shared={refs:0,parts:build(kind,variant,false),medium:build(kind,variant,false,1),low:build(kind,variant,true)};
  shared.caster=casterParts(shared,fleetSizes[kind]);
  bank.set(key,shared)
 }
 shared.refs++;
 return {shared,drop(){
  if(--shared.refs>0)return;
  const seen=new Set();
  for(const part of [...shared.parts,...shared.medium,...shared.low])if(!seen.has(part.geo)){part.geo.dispose();seen.add(part.geo)}
  for(const list of [shared.parts,shared.medium])if(list.rider)for(const geo of Object.values(list.rider.moving))geo.dispose();
  shared.caster?.body.dispose();shared.caster?.door?.dispose();bank.delete(key)
 }}
}
export function createVehicle({kind='hatch',seed=1,color}={}){
 if(!Object.hasOwn(fleetSizes,kind))throw Error('Unknown vehicle kind: '+kind);
 const bike=kind==='scooter',tram=kind==='tram',bus=kind==='bus',trike=kind==='trike',cycle=kind==='ebike',sport=kind==='coupe',n=Math.abs(Math.floor(seed)),variant=n%2;
 const paint=color??(trike?(variant?0x128473:0xca542e):cycle?(variant?0x00b686:0xffb128):bus?[0x1457a3,0x1165ad,0x185385,0x2074ae][n%4]:kind==='suv'?[0xc5ae86,0x5d866e,0x637083,0xd3d7c9][n%4]:kind==='mini'?[0xffbd45,0xdf5e72,0x36acb9,0xa6be59][n%4]:sport?(variant?0xf54828:0x1b9d96):bike?0x148e90:tram?0x117f78:kind==='taxi'?0xffb124:kind==='van'?(n%3===0?0xa0c1ca:0xf5ecda):paints[n%paints.length]);
 const finish=materials(paint,trike?(variant?0xff7838:0x43e4bf):cycle?(variant?0xffbd2c:0x27b4ad):bus?(variant?0xff9227:0x56e3d1):sport?0xffb548:kind==='suv'?0xf46924:tram?0xffc152:bike?0xff6425:kind==='van'?0xf46525:0x19d4c7);
 const root=new T.Group(),frame=new T.Group(),chassis=new T.Group(),lod=new T.LOD();
 root.name='BX · '+kind+' #'+n;frame.name='Ride / sprung frame';root.add(frame);frame.add(lod);
 const parts=lease(kind,variant),wheels=[],panels=[],mirrorTransforms=[],nearNodes=[];
 let instanced=null,midWheels=null,calipers=null,wheelIndex=0;
 if(!bike&&!cycle&&!trike&&!tram){
  // Identical wheels share an instance buffer. Keep the four independent
  // hubs so front steering and suspension can use separate transforms.
  const tires=parts.shared.parts.filter(p=>p.type==='tire');
  if(tires.length&&tires.every(p=>p.geo===tires[0].geo)){
   instanced=new T.InstancedMesh(tires[0].geo,finish.shell,tires.length);
   instanced.instanceMatrix.setUsage(T.DynamicDrawUsage);
   instanced.name='BX cast wheels';instanced.castShadow=true;instanced.receiveShadow=true;
  }
 }
 let handle,fork,steering,driverDoor,driverGlass,alive=true,travel=0,time=0,spring=0,dive=0,prevSpeed=0;
 for(const low of [false,true]){
  const group=new T.Group();
  if(!low){group.add(chassis);if(instanced)group.add(instanced)}
  for(const item of low?parts.shared.low:parts.shared.parts){
   if(instanced&&item.type==='caliper'){
    calipers=new T.InstancedMesh(item.geo,finish.shell,instanced.count);calipers.name='BX fixed brake calipers';
    calipers.instanceMatrix.setUsage(T.DynamicDrawUsage);calipers.receiveShadow=true;group.add(calipers);continue
   }
   if(instanced&&item.type==='tire'){
    const o=new T.Object3D();o.position.set(item.x,item.y,item.z);
    wheels.push({o,r:item.r,front:item.turned,y:item.y,index:wheelIndex++});continue
   }
   const window=item.type==='glass'||item.type==='doorGlass'||item.type==='driverGlass';
   const o=new T.Mesh(item.geo,window?finish.glass:finish.shell);
   o.position.set(item.x,item.y,item.z);o.castShadow=!low&&!window;o.receiveShadow=!window;
   o.name='BX '+item.type;
   if(!low)nearNodes.push({type:item.type,o});
   if(item.type==='driverDoor')driverDoor=o;
   if(item.type==='driverGlass')driverGlass=o;
   if(item.type==='steering')steering=o;
   if(item.type==='tire'){group.add(o);wheels.push({o,r:item.r,front:item.turned,y:item.y})}
   else{(low?group:chassis).add(o);if(item.type==='bar')handle=o;if(item.type==='fork')fork=o;if(item.type==='door'||item.type==='doorGlass')panels.push({obj:o,sign:item.sign})}
  }
  group.visible=!low;
  lod.addLevel(group,low?(tram?64:bus?54:bike||cycle?22:trike?25:31):0,.075)
 }
 // A second, independently tessellated level shares each animated joint
 // and the wheel instance stream with the hero. No extra draw is visible.
 const mid=new T.Group(),carrier=new T.Group(),seen=new Map()
 mid.visible=false;mid.add(carrier);mirrorTransforms.push([chassis,carrier])
 for(const item of parts.shared.medium){
  if(instanced&&item.type==='tire'){
   if(!midWheels){
    midWheels=new T.InstancedMesh(item.geo,finish.shell,instanced.count)
    midWheels.name='BX cast wheels';midWheels.instanceMatrix=instanced.instanceMatrix
    midWheels.castShadow=midWheels.receiveShadow=true;mid.add(midWheels)
   }
   continue
  }
  const window=item.type==='glass'||item.type==='doorGlass'||item.type==='driverGlass';
  const child=new T.Mesh(item.geo,window?finish.glass:finish.shell)
  child.position.set(item.x,item.y,item.z)
  child.name='BX '+item.type;child.castShadow=child.receiveShadow=!window
  ;(item.type==='tire'?mid:carrier).add(child)
  if(item.type==='base'||item.type==='glass')continue
  const count=seen.get(item.type)||0
  const same=nearNodes.filter(q=>q.type===item.type)[count]
  if(same)mirrorTransforms.push([same.o,child])
  seen.set(item.type,count+1)
 }
 lod.update=rideUpdate;
 lod.addLevel(mid,tram?25:bus?21:bike||cycle?9:trike?10:12,.095)
 const guest=parts.shared.parts.rider
 const steerAxis=guest?.axis.axis??steeringAxis
 const commuter=guest?attachCommuter(chassis,carrier,guest,parts.shared.medium.rider,finish.shell):null
 const sockets=new T.Group();sockets.name='BX optical mounts';frame.add(sockets);
 const headlights=emitterPair(sockets,parts.shared.parts.headlights);
 root.userData.headlights=headlights;
 const doorCaster=bindCaster(frame,lod,parts.shared,chassis,driverDoor,mirrorTransforms);
 const dimensions=fleetSizes[kind];
 const contact=tram?null:groundShadow(kind,dimensions,parts.shared.parts.axles);if(contact)root.add(contact.obj);
 const anchors=bike?riderAnchors:sport?driverAnchors:null;
 const contacts=anchors?{left:new T.Vector3(...anchors.grips.left),right:new T.Vector3(...anchors.grips.right)}:null;
 const doorGrip=sport?new T.Vector3():null,innerGrip=sport?new T.Vector3():null;
 let roll=0,rollV=0,diveV=0,springV=0;
 const ackermann=bus?5.138:sport?2.718:kind==='suv'?2.855:kind==='mini'?2.3:kind==='van'?3.186:kind==='taxi'?2.836:2.478;
 const cockpit=bindCockpit(kind,chassis,handle,finish.data)
 // Only wheel artwork, commuter mesh instances and duplicate LOD joints
 // can be staged. Live chassis, handles, lights and contacts stay current
 // on every physics tick, even when two or more ticks share a draw.
 let pending=false,wheelSteer=0
 function flush(){
   if(!alive||!pending)return
   pending=false
   if(commuter)commuter.publish(handle)
   const turn=handle?0:Math.tan(wheelSteer)
   for(const {o,r,front,y,index} of wheels){
    const tangent=front?turn:0;
    const yaw=tangent?Math.atan(ackermann*tangent/(ackermann-o.position.x*tangent)):0;
    const opposite=o.position.x<0
    const bearing=opposite?yaw+pi:yaw
    const spin=(opposite?-1:1)*(travel/r%tau)
    o.position.y=y-spring
    if(instanced){
      const s=Math.sin(spin*.5),c=Math.cos(spin*.5),u=Math.sin(bearing*.5),v=Math.cos(bearing*.5)
      // YXZ with a zero third angle. Keep the signed zero terms at rest.
      const a=s*v,b=c*u,d=s*u,e=c*v,k=index*16
      wheelPose(instanced.instanceMatrix.array,k,o.position,a+b*0,b-a*0,e*0-d,e+d*0)
      if(calipers)wheelPose(calipers.instanceMatrix.array,k,o.position,0*u,u,0*u,v)
    }else{
      o.rotation.set(spin,bearing,0,'YXZ')
      if(front&&handle)o.quaternion.premultiply(handle.quaternion)
    }
   }
   if(instanced)instanced.instanceMatrix.needsUpdate=true;
   if(calipers)calipers.instanceMatrix.needsUpdate=true;
   for(const [src,dst] of mirrorTransforms)mirrorPose(src,dst)
 }
 const api={kind,root,cockpit,frame,chassis,lod,handle,headlights,size:dimensions,halfWidth:dimensions.w*.5,halfLength:dimensions.l*.5,
  grips:contacts,anchors,doorGrip,innerGrip,driverDoor,steering,flush,
  update(dt,state={},present=true){
   if(!alive)return;
   dt=clamp(dt||0,0,.12);
   const speed=state.speed||0,steer=clamp(state.steer||0,-.67,.67),lean=bike||cycle?clamp(state.lean||0,-.7,.7):0;
   time=state.clock??(time+dt);
   const brake=state.brake?1:0,l=state.lights?1:0,blink=time%1<.5?1:0;
   const next=state.signal??(steer>.114?'left':steer<-.114?'right':null);
   headlights.enabled=!!l;headlights.brake=brake;
   finish.data.lamps.value.set(l,brake,blink*(next==='left'||next==='both'?1:0),blink*(next==='right'||next==='both'?1:0));
   finish.data.glow.value=l?1.13:.42;
   finish.data.fleetKph.value=Math.min(999,Math.round(Math.abs(speed)*3.6));
   const a=dt>0?clamp((speed-prevSpeed)/dt,-7,5):0;prevSpeed=speed;
   cockpit?.update(dt,state,speed,a);
   travel+=dt*speed;
   const blend=1-Math.exp(-dt*11);
   const road=(.004*Math.sin(travel*2.13)+.0021*Math.sin(travel*5.11))*Math.min(1,Math.abs(speed)*.2);
   if(sport){
    // Separate, underdamped load-transfer modes. Limit total travel to
    // protect tyre-to-arch clearance under trail braking in a tight turn.
    const turn=clamp(speed*speed*Math.tan(steer)/ackermann,-10,10);
    const targetPitch=-a*.00308,targetRoll=clamp(turn*.0034,-.024,.024);
    const count=Math.max(1,Math.ceil(dt*120)),h=dt/count;
    for(let j=0;j<count;j++){
     rollV+=h*(206*(targetRoll-roll)-20.8*rollV);roll+=h*rollV;
     diveV+=h*(288*(targetPitch-dive)-21.4*diveV);dive+=h*diveV;
     springV+=h*(241*(road-spring)-22.3*springV);spring+=h*springV
    }
    const room=Math.max(.008,.046-Math.abs(dive)*1.36-Math.abs(spring));
    roll=clamp(roll,-room/.81,room/.81)
   }else if(bus){
    // Long wheelbase and air suspension damp nose dive. The chassis
    // kneels toward the kerb only when the doors are actually open.
    const q=clamp((Number(state.doors)||0)*1.9,0,1)
    spring+=blend*(road*.38-spring)
    dive+=blend*(-.00117*a-dive)
    roll+=blend*(clamp(speed*speed*Math.tan(steer)*.00056,-.024,.024)+q*.018-roll)
    chassis.position.y=-.031*q
    chassis.rotation.z=roll
   }else{
    spring+=blend*(road-spring);dive+=blend*((-.0032*a)-dive)
   }
   if(!Object.is(frame.rotation.z,lean))frame.rotation.z=lean;
   frame.position.y=spring+((bike||cycle)?.028*Math.abs(Math.sin(lean)):0);
   if(!tram)chassis.rotation.x=dive;
   else{
    frame.position.y=0;finish.data.fleetGoingB.value=state.next==='B'?1:0;
    const f=clamp(Number(state.doors)||0,0,1);
    for(const panel of panels){panel.obj.position.z=.794*f*panel.sign;panel.obj.position.x=.02*Math.sin(pi*f)}
   }
   if(bus){
    finish.data.fleetRoute.value=Number(state.routeDirection)===1?1:0
    const f=clamp(Number(state.doors)||0,0,1),x=clamp(f/.197,0,1),z=clamp((f-.131)/.869,0,1)
    const sideways=-.105*x*x*(3-2*x),travel=.588*z*z*(3-2*z)
    for(const panel of panels){panel.obj.position.x=sideways;panel.obj.position.z=panel.sign*travel}
   }
   if(sport){
    const p=driverAnchors.door,w=driverAnchors.wheel;
    const t=clamp(Number(state.door)||0,0,1);
    driverDoor.rotation.y=driverGlass.rotation.y=p.angle*t;
    if(doorCaster)doorCaster.visible=Math.abs(driverDoor.rotation.y)>.028;
    doorGrip.fromArray(p.outer).sub(coupeHinge).applyQuaternion(driverDoor.quaternion).add(coupeHinge);
    innerGrip.fromArray(p.inner).sub(coupeHinge).applyQuaternion(driverDoor.quaternion).add(coupeHinge);
    steering.quaternion.setFromAxisAngle(wheelNormal,clamp(steer*w.ratio,-w.limit,w.limit));
    for(const side of sides)contacts[side].fromArray(driverAnchors.grips[side]).sub(steering.position).applyQuaternion(steering.quaternion).add(steering.position);
    chassis.rotation.z=roll;
   }
   if(contact)contact.obj.visible=state.shadow!==false;
   if(handle){
    handle.quaternion.setFromAxisAngle(steerAxis,steer);
    if(fork)fork.quaternion.copy(handle.quaternion);
    if(commuter)commuter.update(dt,handle,speed,brake,false)
    else for(const side of sides)contacts[side].fromArray(riderAnchors.grips[side]).sub(handle.position).applyQuaternion(handle.quaternion).add(handle.position).applyQuaternion(chassis.quaternion);
   }
   mirrorPose(chassis,sockets)
   wheelSteer=steer;pending=true
   if(present)flush()
  },
  dispose(){if(!alive)return;alive=false;root.removeFromParent();instanced?.dispose();midWheels?.dispose();calipers?.dispose();commuter?.dispose();parts.drop();finish.release();contact?.release()}
 };
 api.update(0,{});return api
}
