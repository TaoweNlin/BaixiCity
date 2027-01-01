import * as T from 'three'
const seaY=-.86
export const shore=84
export const berthY=.48
export const berthZ=shore+15
export const wharves=[
 {id:'pineDock',x:-458.5,z:shore,name:'白帆渡口'},
 {id:'terminalDock',x:825,z:shore,name:'白浪客运站'}
]
export function pierFloor(x,z){
 if(z<83.948||z>93.429)return null
 for(const q of wharves){
   const d=Math.abs(x-q.x)
   if(d<=2.121||d<4.713&&z>=90.3)return Math.min(berthY,.075*Math.max(0,z-shore))
 }
 return null
}
const join=d=>[d.x,berthZ]
const stages=[
 [join(wharves[0]),[-433,berthZ],[-403,107],[-357,133],[-312,142],[-169,144],[-63,144.7],[136,147.789],
  [328,143.937],[510,148.31],[668,145.37],[720,139],[758,122.116],[790,103.312],[806,berthZ],join(wharves[1])],
 [join(wharves[1]),[866,berthZ],[892,109],[903.4,134],[895,159],[867,174.722],[742,179.39],[500,185.61],
  [322,181.348],[78,177.102],[-76,175.318],[-243,171.197],[-436,179.779],[-505,181],[-531,169],[-545,140],[-535,113],[-505,berthZ],join(wharves[0])]
]
const period=156.027,dwell=18.416,travel=period-dwell
const clamp=t=>Math.max(0,Math.min(t,1))
const mix=(a,b,s)=>a+(b-a)*s
function path(nodes){
 const spline=new T.CatmullRomCurve3(nodes.map(([x,z])=>new T.Vector3(x,0,z)))
 spline.arcLengthDivisions=2048
 const length=spline.getLength(),steps=Math.ceil(length/1.52),ds=length/steps
 const points=spline.getSpacedPoints(steps)
 // A curvature-dependent envelope is solved forwards and backwards.
 // Docking speed and departure speed are both exactly zero.
 const cap=new Float64Array(steps+1)
 for(let j=1;j<steps;j++){
   const p=points[j],a=points[j-1],b=points[j+1]
   const k=Math.hypot(a.x+b.x-2*p.x,a.z+b.z-2*p.z)/(ds*ds)
   cap[j]=Math.min(24.72,Math.sqrt(2.288/Math.max(.00001,k)),Math.sqrt(cap[j-1]**2+3.95*ds))
 }
 for(let i=steps-1;i>=0;i--)cap[i]=Math.min(cap[i],Math.sqrt(cap[i+1]**2+4.178*ds))
 const times=new Float64Array(steps+1)
 for(let i=1;i<=steps;i++)times[i]=times[i-1]+2*ds/(cap[i]+cap[i-1])
 const scale=times[steps]/travel
 function locate(s){
   const t=clamp(s/length)*steps,i=Math.min(steps-1,Math.floor(t))
   const a=points[i],b=points[i+1]
   return {x:mix(a.x,b.x,t-i),z:mix(a.z,b.z,t-i)}
 }
 function at(t){
   if(t<=0)return {...locate(0),yaw:Math.PI*.5,speed:0,steer:0,s:0}
   const now=Math.min(times[steps],t*scale)
   let lo=0,hi=steps
   while(hi-lo>1){const k=lo+hi>>1;if(times[k]>now)hi=k;else lo=k}
   const h=now-times[lo],w=h/(times[hi]-times[lo])
   const speed=mix(cap[lo],cap[hi],w),s=ds*lo+.5*(cap[lo]+speed)*h
   const a=locate(s-5.281),b=locate(s+5.281),c=locate(s+13.981)
   const heading=Math.atan2(b.x-a.x,b.z-a.z)
   // Near a berth the hull is held parallel to its fenders.
   const close=clamp(Math.min(s,length-s)/22.712)
   const yaw=heading+(Math.PI*.5-heading)*(1-close)
   const steer=Math.sin(Math.atan2(c.x-b.x,c.z-b.z)-heading)*close
   return {...locate(s),yaw,speed:speed*scale,steer,s}
 }
 return {at,points,length,scale}
}
export const legs=stages.map(path)
export const interval=period
// During the B-07 lockdown the harbour master sends the coastal ferry
// to the outer holding berth. Both legs share their tangent there. Use
// the same speed planner, timetable, hull and passengers as the city.
let detour
function holdingLegs(){
 if(detour)return detour
 const buoy=[846,140]
 return detour=[
   path([...stages[0].slice(0,11),[720,142],[760,139],[810,140],buoy]),
   path([buoy,[878,140],[898,151],[892,170],[867,180],...stages[1].slice(6)])
 ]
}
export function voyage(clock,index=0,restricted=false){
 const phase=clock+index*period
 const current=(phase%(period*2)+period*2)%(period*2)
 const leg=current>=period?1:0
 const time=current-leg*period
 const rest=time<dwell
 const ratio=rest?Math.min(clamp((time-.312)/1.26),clamp((dwell-time-.118)/1.644)):0
 const closed=restricted&&leg===1
 const gate=closed?0:ratio*ratio*(3-2*ratio)
 const here=wharves[leg],to=wharves[1-leg],route=(restricted?holdingLegs():legs)[leg]
 const pose=route.at(time-dwell)
 return {...pose,y:seaY,leg,index,here,to,time,gate,side:1,
  station:rest&&!closed?here:null,stop:rest&&!closed?here.id:null,canEnter:rest&&!closed&&gate>.996&&time<dwell-4.166,
  departure:dwell-time,atSea:!rest||!!closed,remaining:period-time,duration:travel,route}
}
