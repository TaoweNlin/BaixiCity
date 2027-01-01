import {createVehicle} from './index.js';
import {clamp} from './surface.js';
const mod=(x,n)=>((x%n)+n)%n;
const phase=t=>t<14?'green':t<17?'yellow':'red';
export function signalAt(clock=0,out={}){
 const z=mod(clock,40),x=mod(clock-20,40);
 out.ns=phase(z);out.ew=phase(x);out.walkNS=z<8;out.walkEW=x<8;
 return out
}
export const tramStops=Object.freeze({
 A:Object.freeze({x:20,z:-23,y:7.4,floorY:8.35,platformZ:-24.48}),
 B:Object.freeze({x:-32,z:-23,y:7.4,floorY:8.35,platformZ:-24.48})
});
const smooth01=x=>{const a=clamp(x,0,1);return a*a*(3-2*a)};
export function tramAt(clock=0,rail={}){
 const f=mod(clock,28),a=f<14,k=f%14,rest=k<6,dir=a?-1:1;
 const stop=a?'A':'B',end=a?'B':'A',elapsed=clamp(k-6,0,8);
 // Acceleration lasts 1.5s, then 5s at 8m/s, then symmetric braking.
 const v=8*Math.min(1,elapsed/1.5,(8-elapsed)/1.5);
 const dist=elapsed<1.5?8/3*elapsed*elapsed:elapsed<=6.5?8*elapsed-6:52-8/3*(8-elapsed)**2;
 rail.x=tramStops[stop].x+dist*dir;rail.y=7.4;rail.z=-23;rail.floorY=8.35;rail.vx=dir*v;rail.dir=dir;
 rail.station=rest?stop:null;rail.next=end;rail.dwell=rest?k:0;rail.eta=14-k;rail.departIn=rest?6-k:0;
 rail.doors=rest?smooth01((k-.2)/.7)*(1-smooth01((k-5.1)/.7)):0;
 rail.canBoard=rest&&k>=.9-1e-7&&k<5.1-1e-7;
 rail.doorXs??=[0,0];rail.doorXs[0]=rail.x-3.8;rail.doorXs[1]=rail.x+3.8;
 rail.doorZ=-24.40;rail.cycle=f;rail.tA=mod(.9-f,28);rail.tB=mod(14.9-f,28);
 if(rail.canBoard){if(a)rail.tA=0;else rail.tB=0}
 return rail
}
const dirs=[[0,1],[1,0],[0,-1],[-1,0]],none=[];
const ahead=(a,b)=>b.s-a.s;
function position(c){
 c.x=c.dx*c.s-c.dz*1.625;c.z=c.dz*c.s+c.dx*1.625;
 c.root.position.set(c.x,c.y,c.z);c.root.rotation.y=c.yaw
}
function occupied(s,c,object){
 const p=Number.isFinite(object?.x)?object:object?.position||object?.root?.position;
 if(!p||!Number.isFinite(p.x+p.z)||Math.abs((p.y||0)-c.y)>2.9)return s;
 const near=(p.x-c.x)*c.dx+(p.z-c.z)*c.dz;
 const side=(p.x-c.x)*c.dz-(p.z-c.z)*c.dx;
 const r=object.radius??.35;
 if(near<=-r||near>36)return s;
 const at=c.s+near,h=c.l*.5,nose=c.s+h;
 const zebra=Math.abs(Math.abs(at)-7)<1.8+r;
 const horizon=zebra?Math.min(2.25,.73+(near-h)/Math.max(3,c.speed)):.57;
 const future=side+(c.dz*(object.vx||0)-c.dx*(object.vz||0))*horizon;
 if(Math.min(Math.abs(side),Math.abs(future))>r+c.w*.5+.28&&side*future>0)return s;
 let stop=at-r-h-.79;
 if(zebra){
  // Entire pedestrian crossing stays clear whenever we can stop upstream.
  const front=at<0?-10.95:4.5;
  if(nose<=front)stop=Math.min(stop,front-h);
 }
 return Math.min(s,stop)
}
export function createTraffic(parent,config={}){
 const cars=[],lanes=[],seed=config.seed??12,N=config.perLane??3;
 const edge=config.edge??108;
 const tram=config.tram===false?null:createVehicle({kind:'tram',seed:1});
 const rail=tramAt(config.clock||0),signals=signalAt(config.clock||0),tramInput={};
 if(tram){parent.add(tram.root);tram.state=rail}
 let time=config.clock||0;
 dirs.forEach(([dx,dz],k)=>{
  const lane=[];lanes.push(lane);
  for(let i=0;i<N;i++){
   const id=i*4+k,n=seed+id;
   const kind=['hatch','van','taxi','hatch','taxi','hatch','van','hatch'][id%8];
   const v=createVehicle({kind,seed:n});
   const c={id,kind,vehicle:v,root:v.root,s:(i===0?[-25,-16,28,-37][k]:i===1?[56,62,-52,64][k]:-83+k*4-(i-2)*19),w:v.size.w,l:v.size.l,
    dx,dz,x:0,z:0,y:config.y??0,yaw:Math.atan2(dx,dz),axis:dx?'ew':'ns',speed:0,brake:false,
    peak:kind==='van'?6.2+(n%5)*.18:7.5+(n%4)*.35,entered:false};
   c.speed=c.s<-18||c.s>9?c.peak:0;
   c.entered=c.s>-10.5-c.l/2;parent.add(v.root);position(c);cars.push(c);lane.push(c);
  }
 });
 function advance(dt,lights,player,people){
  for(const lane of lanes){
   lane.sort(ahead);
   let lead=null;
   for(const c of lane){
    const nose=c.s+c.l/2,line=-10.5-c.l/2;
    const braking=c.speed*c.speed/8;
    const gap=lead?lead.s-(lead.l+c.l)/2-1.6:edge*2;
    let limit=gap;
    if(!c.entered&&nose<=-10.499){
     const slow=lights[c.axis]==='red'||(lights[c.axis]==='yellow'&&line-c.s>=braking);
     if(slow||gap<c.l*.5+10.7)limit=Math.min(limit,line-.45)
    }
    limit=occupied(limit,c,player);
    for(const p of people)limit=occupied(limit,c,p);
    if(c.s>=-21&&c.s<=-4.6)for(const other of cars){
     if(other.axis===c.axis||Math.abs(other.s)>6||!other.entered)continue;
     limit=Math.min(limit,nose<=-10.5?line-.45:-4.7-c.l*.5);
    }
    const free=Math.max(0,limit-c.s),target=Math.min(c.peak,Math.sqrt(7*free),free*2.3);
    const old=c.speed;
    c.speed=Math.max(0,Math.min(free/dt,c.speed+clamp(target-c.speed,-dt*5.7,dt*(c.kind==='van'?1.83:2.76))));
    if(free<.008&&c.speed<.027)c.speed=0;
    c.s+=c.speed*dt;c.brake=c.speed<.2||c.speed<old-.011;
    if(c.s>line)c.entered=true;
    if(c.s>edge){
     let back=c.s;for(const item of lane)back=Math.min(back,item.s);
     if(back>-edge+12){c.s=-edge;c.speed=c.peak;c.entered=false}
    }
    position(c);if(c.s>-edge+.5)lead=c
   }
  }
 }
 function update(dt,{clock,night=false,player,pedestrians=none}={}){
  time=clock??time+dt;
  signalAt(time,signals);
  let left=Math.min(.25,Math.max(0,dt));
  while(left>1e-6){
   const step=Math.min(1/60,left);
   signalAt(time-left+step,signals);advance(step,signals,player,pedestrians||none);left-=step
  }
  for(const c of cars){c.lights=night;c.clock=time;c.vehicle.update(dt,c)}
  if(tram){
   tramAt(time,rail);
   rail.y=config.railY??7.4;rail.z=config.railZ??-23;rail.floorY=rail.y+.95;rail.doorZ=rail.z-1.4;
   tram.root.position.set(rail.x,rail.y,rail.z);tram.root.rotation.y=Math.PI*.5;
   tramInput.clock=time;tramInput.lights=night;tramInput.brake=rail.station!=null||rail.eta<1.5;
   tramInput.speed=rail.vx;tramInput.doors=rail.doors;tramInput.next=rail.next;
   tram.update(dt,tramInput)
  }
  return signals
 }
 update(0,{clock:time});
 return {cars,tram,rail,update,signalAt,tramAt,dispose(){for(const c of cars)c.vehicle.dispose();tram?.dispose();cars.length=lanes.length=0}}
}

// A quarter turn whose curvature ramps in and out over the first and last
// 16% of the bend. Integrate once, then sample by metres, not by frame time.
const STEPS=96,entry=.16,halfpi=Math.PI*.5
const curveX=new Float64Array(STEPS+1),curveZ=new Float64Array(STEPS+1)
function turnPhase(u){
 if(u<entry)return u*u/(2*entry*(1-entry))
 if(u>1-entry)return 1-(1-u)**2/(2*entry*(1-entry))
 return (u-entry*.5)/(1-entry)
}
for(let j=1;j<=STEPS;j++){
 const a=halfpi*turnPhase((j-.5)/STEPS)
 curveX[j]=curveX[j-1]+Math.cos(a)/STEPS
 curveZ[j]=curveZ[j-1]+Math.sin(a)/STEPS
}
const chord=curveX[STEPS]
export function roundedLoop(points,setback){
 const legs=[]
 let length=0
 for(let i=0;i<points.length;i++){
  const [x,z]=points[(i+points.length-1)%points.length],[tx,tz]=points[i],[ex,ez]=points[(i+1)%points.length]
  const span=Math.hypot(tx-x,tz-z),exit=Math.hypot(ex-tx,ez-tz)
  const dx=(tx-x)/span,dz=(tz-z)/span,nx=(ex-tx)/exit,nz=(ez-tz)/exit
  if(span<2*setback||Math.abs(dx*nx+dz*nz)>.0001)throw Error('Traffic loop requires separated square corners')
  const turn=length+span-2*setback,end=turn+setback/chord
  legs.push({u:length,turn,end,x:x+setback*dx,z:z+setback*dz,dx,dz,nx,nz,
   bx:tx-setback*dx,bz:tz-setback*dz,sign:dz*nx-dx*nz})
  length=end
 }
 function at(u,out){
  let i=0
  while(i<legs.length-1&&u>=legs[i].end)i++
  const a=legs[i]
  out.leg=i;out.toTurn=a.turn-u;out.turnDir=a.sign
  if(u<a.turn){
   out.x=a.x+(u-a.u)*a.dx;out.z=a.z+(u-a.u)*a.dz
   out.dx=a.dx;out.dz=a.dz;out.k=0
  }else{
   const v=clamp((u-a.turn)/(a.end-a.turn),0,1),e=v*STEPS,j=Math.min(STEPS-1,Math.floor(e)),t=e-j
   const x=(curveX[j]+(curveX[j+1]-curveX[j])*t)*setback/chord
   const z=(curveZ[j]+(curveZ[j+1]-curveZ[j])*t)*setback/chord
   const theta=halfpi*turnPhase(v),c=Math.cos(theta),s=Math.sin(theta)
   out.x=a.bx+x*a.dx+z*a.nx;out.z=a.bz+x*a.dz+z*a.nz
   out.dx=c*a.dx+s*a.nx;out.dz=c*a.dz+s*a.nz
   out.k=a.sign*halfpi*Math.min(1,v/entry,(1-v)/entry)/((1-entry)*(a.end-a.turn))
  }
  out.yaw=Math.atan2(out.dx,out.dz)
  return out
 }
 function along(i,coord){
  const a=legs[i]
  return a.u+(a.dx?(coord-a.x)*a.dx:(coord-a.z)*a.dz)
 }
 return {length,legs,at,along}
}

// The contact index is built once from the exact lane paths. Projecting an
// obstacle in the local lane frame avoids false stops on curving shoulders.
const cell=7,key=(i,j)=>i*2048+j
export function laneContacts(lanes){
 const grid=new Map(),seeds=new Map(),routes=[...new Set(lanes)]
 // One double-precision copy of each station. Neighbour bins share sample
 // offsets. The order of the original scan and its strict tie break remain.
 const count=routes.reduce((n,lane)=>n+Math.ceil(lane.length/.73),0)
 const data=new Float64Array(count*7)
 let offset=0
 for(let j=0;j<routes.length;j++){
  const lane=routes[j],n=Math.ceil(lane.length/.73)
  for(let i=0;i<n;i++){
   const p={u:i*lane.length/n,lane}
   lane.sample(p.u,p)
   const token=key(Math.floor(p.x/cell),Math.floor(p.z/cell))
   let bin=seeds.get(token)
   if(!bin){bin=[];seeds.set(token,bin)}
   data[offset]=p.x;data[offset+1]=p.z;data[offset+2]=p.y
   data[offset+3]=p.dx;data[offset+4]=p.dz;data[offset+5]=p.u;data[offset+6]=j
   bin.push(offset);offset+=7
  }
 }
 // Transpose the old 3 x 3 search at build time. A fixed road sample can
 // only affect cells touching its 6 m disk. Ascending source bins preserve
 // the previous nearest-sample tie break and lane reservation order.
 for(const token of [...seeds.keys()].sort((a,b)=>a-b))for(const p of seeds.get(token)){
    const x=data[p],z=data[p+1],cx=Math.floor(x/cell),cz=Math.floor(z/cell)
    for(let i=cx-1;i<=cx+1;i++)for(let j=cz-1;j<=cz+1;j++){
       const dx=Math.max(i*cell-x,x-(i+1)*cell,0)
       const dz=Math.max(j*cell-z,z-(j+1)*cell,0)
       if(dx*dx+dz*dz>36.0000001)continue
       const k=key(i,j)
       let list=grid.get(k)
       if(!list){list=[];grid.set(k,list)}
       list.push(p)
    }
 }
 // A walker outside the active simulation ring can keep an identical
 // position for several ticks. Cache only the geometric nearest stations.
 // Yielding, speed, widths and reservations remain live on every tick.
 const cache=new WeakMap(),n=routes.length
 const stamp=new Float64Array(n),best=new Float64Array(n),match=new Uint32Array(n),order=new Uint32Array(n)
 let index=0
 return function project(ob,visit){
  if(!ob||!Number.isFinite(ob.x+ob.z))return
  const x=ob.x,z=ob.z,y=ob.y||0,cx=Math.floor(x/cell),cz=Math.floor(z/cell)
  const bin=grid.get(key(cx,cz))
  if(!bin)return
  const vx=ob.vx||0,vz=ob.vz||0
  const physical=ob.model?.size,ride=ob.status==='ride'
  const width=ride?.418:ob.radius??(physical?.w?physical.w*.5:.315)
  const half=ride?1.01:ob.halfLength??(physical?.l?physical.l*.5:width)
  const angled=half>width+.075&&Number.isFinite(ob.yaw)
  const dx=angled?Math.sin(ob.yaw):0,dz=angled?Math.cos(ob.yaw):1
  let rec=cache.get(ob)
  if(!rec){rec={x:NaN,y,z,list:[]};cache.set(ob,rec)}
  if(rec.x!==x||rec.z!==z||rec.y!==y){
    rec.x=x;rec.z=z;rec.y=y
    let size=0
    index++
    for(let k=0;k<bin.length;k++){
       const p=bin[k],d=(data[p]-x)**2+(data[p+1]-z)**2
       if(d>36||Math.abs(data[p+2]-y)>1.94)continue
       const lane=data[p+6]
       if(stamp[lane]!==index){
          stamp[lane]=index;match[lane]=p;best[lane]=d;order[size++]=lane
       }else if(d<best[lane]){best[lane]=d;match[lane]=p}
    }
    rec.list.length=size
    for(let j=0;j<size;j++)rec.list[j]=match[order[j]]
  }
  for(let j=0;j<rec.list.length;j++){
   const p=rec.list[j],lane=routes[data[p+6]],tx=data[p+3],tz=data[p+4]
   const a=(x-data[p])*tx+(z-data[p+1])*tz
   const dist=(x-data[p])*tz-(z-data[p+1])*tx,sideSpeed=vx*tz-vz*tx
   const c=Math.abs(dx*tx+dz*tz),s=Math.abs(dx*tz-dz*tx)
   const across=angled?c*width+s*half:width
   const depth=angled?c*half+s*width:half
   // A stationary kerbside pedestrian does not reserve a traffic lane.
   if(Math.abs(dist)>1.196+across&&dist*sideSpeed>=-.15)continue
   visit(lane,data[p+5]+a,dist,sideSpeed,across,depth,vx*tx+vz*tz)
  }
 }
}
