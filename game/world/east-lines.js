import * as T from 'three'
import {roads} from './routes.js'
import {worldPoint} from './atlas.js'
const PI=Math.PI
export const cycle=(s,n)=>s-n*Math.floor(s/n)
function eased(x){const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t)}
function reach(name,x,z,side){
 const line=roads.get(name)
 const a=line.t
 let best=Infinity,d=0
 for(let i=0;i<a.length;i++){
   const p=a[i],dist=(p.x-x)**2+(p.z-z)**2
   if(dist<best){best=dist;d=p.s+(x-p.x)*p.tx+(z-p.z)*p.tz}
 }
 return line.at(d,side)
}
export class ServiceLoop{
 constructor(points,limit=12){
   const keyframes=points.map(p=>new T.Vector3(p.x,0,p.z))
   const curve=new T.CatmullRomCurve3(keyframes,true,'centripetal')
   const samples=curve.getPoints(points.length*10),times=[0]
   for(let i=1;i<samples.length;i++)times.push(times[i-1]+samples[i-1].distanceTo(samples[i]))
   const length=times.at(-1),count=Math.ceil(length/.488)
   this.size=count;this.length=length;this.step=length/count;this.limit=limit;this.gradeSamples=null
   this.x=new Float64Array(count);this.z=this.x.slice()
   this.heading=this.x.slice();this.curvature=this.x.slice();this.safe=this.x.slice()
   for(let i=0,j=1;i<count;i++){
     const s=length*i/count
     while(times[j]<s&&j<times.length-1)j++
     const p=samples[j-1],q=samples[j],ratio=(s-times[j-1])/Math.max(1e-9,times[j]-times[j-1])
     this.x[i]=p.x+(q.x-p.x)*ratio
     this.z[i]=p.z+(q.z-p.z)*ratio
   }
   for(let i=0;i<count;i++){
     const u=cycle(i+3,count),v=cycle(i-3,count)
     this.heading[i]=Math.atan2(this.x[u]-this.x[v],this.z[u]-this.z[v])
   }
   for(let i=0;i<count;i++){
     const delta=this.heading[cycle(i+3,count)]-this.heading[cycle(i-3,count)]
     this.curvature[i]=Math.atan2(Math.sin(delta),Math.cos(delta))/(this.step*6)
     this.safe[i]=Math.min(limit,Math.sqrt(2.671/Math.max(.0007,Math.abs(this.curvature[i]))))
   }
   for(let j=2*count-1;j>=0;j--){
     const k=j%count,v=this.safe[(k+1)%count]
     this.safe[k]=Math.min(this.safe[k],Math.sqrt(v*v+4.6*this.step))
   }
 }
 at(s,out={}){
   const f=cycle(s,this.length)/this.step,n=this.size
   const i=Math.min(n-1,Math.floor(f)),j=(i+1)%n,t=f-i
   out.x=this.x[i]+(this.x[j]-this.x[i])*t
   out.z=this.z[i]+(this.z[j]-this.z[i])*t
   let angle=this.heading[j]-this.heading[i]
   if(angle>PI)angle-=2*PI
   if(angle< -PI)angle+=2*PI
   out.yaw=this.heading[i]+angle*t
   out.k=this.curvature[i]+(this.curvature[j]-this.curvature[i])*t
   out.cap=this.safe[i]+(this.safe[j]-this.safe[i])*t
   const surface=this.gradeSamples
   if(surface){
     const {rise,pitch,roll}=surface
     out.y=rise[i]+(rise[j]-rise[i])*t
     out.pitch=pitch[i]+(pitch[j]-pitch[i])*t
     out.roll=roll[i]+(roll[j]-roll[i])*t
   }
   return out
 }
 near(point){
   let best=Infinity,index=0,hold=0
   for(let i=0;i<this.size;i++){
    const x=point.x-this.x[i],z=point.z-this.z[i],dd=x*x+z*z
    if(dd<best){best=dd;index=i;hold=x*Math.sin(this.heading[i])+z*Math.cos(this.heading[i])}
   }
   return cycle(index*this.step+hold,this.length)
 }
}
export function shoreService(reverse=false){
 const nodes=[],push=p=>nodes.push(p)
 const side=reverse?-1:1
 const school=(s)=>worldPoint(s,-2.021*side-(reverse?0:.641*eased(1-Math.abs(s+17.49)/13.8)))
 const east=z=>reach('钟楼路',505,z,side*2.39)
 const star=z=>reach('星环大道',319,z,-side*3.02)
 const bay=x=>reach('灯台步道',x,45,side*(1.812+(reverse?0:.343*eased(1-Math.abs(x-394)/17.8))))
 for(let s=77;s>=-80;s-=4.1)push(school(s))
 push(school(-83))
 const ne=reverse?322.175:315.99
 push({x:ne+9.19,z:-52.041-side*2.14})
 push({x:ne+4.383,z:-50.841-side*2.14})
 push({x:ne+1.28,z:-47.675-side*2.14})
 for(let z=-42.163;z<=34.51;z+=5.9)push(star(z))
 const w=star(44.47),a=bay(321.56)
 push({x:w.x+.094,z:a.z-7.756})
 push({x:w.x+1.469,z:a.z-3.713})
 push({x:w.x+4.974,z:a.z-.685})
 for(let x=w.x+10.493;x<=492;x+=5.997)push(bay(x))
 const r=east(44.395),q=bay(505.71)
 push(bay(r.x-8.627))
 push({x:r.x-4.373,z:q.z-1.021})
 push({x:r.x-1.43,z:q.z-4.311})
 for(let z=q.z-9.436;z>=-32.228;z-=5.873)push(east(z))
 const g=east(-44.31),u=school(84)
 push({x:g.x+.071,z:u.z+8.471})
 push({x:g.x-1.427,z:u.z+4.181})
 push({x:g.x-4.693,z:u.z+.969})
 push(u)
 const route=new ServiceLoop(reverse?nodes.reverse():nodes,12.462)
 if(!reverse){
   const add=(id,title,lead)=>{
    const s=route.near(lead)
    const p=route.at(s)
    return {...p,id,title,s}
   }
   route.stops=[add('blossom','杏花里',school(-14.337)),add('beach','白汐湾',bay(389.736))]
 }
 return route
}
export function stopPoint(p,lateral=-1.912,front=3.766){
 const v=Math.sin(p.yaw),c=Math.cos(p.yaw)
 return {x:p.x+lateral*c+front*v,z:p.z+front*c-lateral*v,yaw:p.yaw+Math.PI/2}
}
