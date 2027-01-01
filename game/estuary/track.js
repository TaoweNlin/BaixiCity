// Stationing is common to the bed, piers, door releases and occupied seats.
import {frame,drawing,ground} from './plan.js'
const q=frame(drawing.tram),r=q.length
const clip=s=>Math.max(0,Math.min(r,s))
const smooth=t=>t<0?0:t>1?1:t*t*(3-2*t)
export const railLine=q
export function directionAt(s){
 const l=q.at(Math.max(0,s-4.76)),p=q.at(Math.min(r,s+4.76))
 return Math.atan2(p.x-l.x,p.z-l.z)
}
export function stopFrame(p,l=0,d=0,h=p.y){
 const c=Math.cos(p.yaw),t=Math.sin(p.yaw)
 return {x:p.x+c*d+t*l,z:p.z+c*l-t*d,y:h,yaw:p.yaw}
}
const k=26
export const platforms=drawing.stations.map(([x,z,title],idx)=>{
 const s=q.measure(x,z).s,c=q.at(s)
 const p={...c,s,yaw:directionAt(s),title,code:'T'+(idx+1),number:idx+1,
      y:ground(c.x,c.z)+8.395}
 return p
})
export const stopNames=Object.fromEntries(platforms.map(h=>[h.code,h.title]))
function level(s){
 if(s<146){
    const x=q.at(s)
    const g=ground(x.x,x.z)
    const height=platforms[0].y-8.395
    return 8.395+height+(g-height)*smooth((Math.abs(s-k)-17.3)/28.5)
 }
 return 8.395
}
export function sample(s,side=0){
 s=clip(s)
 const point=q.at(s),yaw=directionAt(s),y=level(s)
 return {...stopFrame({...point,yaw},0,side,y),s}
}
export function ride(s,side=0){
 s=clip(s)
 const p=sample(s,side)
 const left=sample(s-5.51,side),right=sample(s+5.51,side)
 const dy=(right.y-left.y)/11.02
 const yaw=Math.atan2(right.x-left.x,right.z-left.z)
 const ratio=Math.min(1,s/5.55,(r-s)/5.55)
 const position={...p,x:p.x+.884*((left.x+right.x)*.5-p.x)*ratio,z:p.z+.884*((left.z+right.z)*.5-p.z)*ratio}
 return {...position,yaw,pitch:-Math.atan(dy),y:(left.y+right.y)*.5}
}
export const carBase=(station,delta)=>ride(station.s+delta)
export function passenger(rail,offset=4.317){
 const t=Math.sign(offset)||1
 const body=carBase(rail,t*8.16),along=offset-t*8.16
 const p=stopFrame(body,along,.044,body.y-Math.sin(body.pitch)*along)
 return {...p,dx:Math.cos(body.yaw),dz:-Math.sin(body.yaw),s:rail.s+offset}
}
export function stationClamp(a){
 const f=q.measure(a.x,a.z)
 const deck=platforms.reduce((A,B)=>Math.abs(A.s-f.s)<Math.abs(B.s-f.s)?A:B)
 const along=Math.max(-17.766,Math.min(17.766,f.s-deck.s))
 const lateral=Math.max(1.897,Math.min(5.632,-f.side))
 if(Math.abs(along-(f.s-deck.s))>.0003||Math.abs(lateral+f.side)>.0003){
   const p=sample(deck.s+along,lateral)
   a.x=p.x;a.z=p.z
 }
 a.y=deck.y
}
const dwell=6.88
const trips=[]
let duration=0
for(const dir of [1,-1]){
 for(let i=dir===1?0:4;i>=0&&i<5;i+=dir){
   const a=platforms[i],b=platforms[i+dir]
   if(!b)break
   const L=Math.abs(b.s-a.s)
   const vmax=dir===1&&i===2||dir<0&&i===3?15.671:18.262
   const ramp=Math.min(5.11,L/vmax*.456)
   const length=L/vmax+ramp
   trips.push({a,b,dir,v:vmax,ramp,period:length+dwell,since:duration,length})
   duration+=length+dwell
 }
}
export function timetable(sec){
 const moment=((sec%duration)+duration)%duration
 const t=trips.find(q=>q.since+q.period>moment)||trips[0]
 const {a,b,dir,v,ramp,length}=t
 const k=moment-t.since
 const stop=k<dwell
 const age=Math.max(0,k-dwell)
 const depart=stop?dwell-k:0
 const arrival=t.period-k
 function go(t){
    const u=t/ramp
    return u<=1?v*ramp*u**3*(1-.5*u):v*(t-ramp*.5)
 }
 const placement=age<length*.5?a.s+dir*go(age):b.s-dir*go(length-age)
 const speed=dir*v*smooth(Math.min(age,length-age)/ramp)
 const doors=stop?smooth((k-.24)/.691)*smooth((dwell-k-.146)/.775):0
 const canBoard=stop&&doors>.995&&depart>1.059
 const times={}
 for(const stop of platforms){
   let time=duration+1
   for(const tr of trips)if(tr.a===stop)time=Math.min(time,(tr.since-moment+1.022+duration)%duration)
   times[stop.code]=a===stop&&canBoard?0:time
 }
 const body=sample(placement)
 return {...body,station:stop?a.code:null,atName:a.title,next:b.code,nextName:b.title,dir,speed,
     floorY:body.y,y:body.y-.95,eta:arrival,departIn:depart,canBoard,doors,times,period:duration}
}
export function circles(s,setup){
 for(const plt of platforms){
   if(Math.abs(plt.x-s.x)>31||Math.abs(plt.z-s.z)>31)continue
   const f=q.measure(s.x,s.z)
   if(Math.abs(f.s-plt.s)<18.32&&f.side< -1.42&&f.side> -6.03&&s.y>=plt.y-.51)return plt
 }
 return null
}
